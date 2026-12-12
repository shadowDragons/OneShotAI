import { createHash } from 'node:crypto'
import { createServerClient } from '@/lib/supabase/server-client'

export const runtime = 'nodejs'

const maxRequestBytes = 7 * 1024 * 1024
const maxImageBytes = 5 * 1024 * 1024
const maxResponseBytes = 256 * 1024
const maxTextLength = 16_000

type TextPart = { type: 'text'; text: string }
type ImagePart = { type: 'image_url'; image_url: { url: string; detail: 'low' } }
type Message = { role: 'system' | 'user' | 'assistant'; content: string | (TextPart | ImagePart)[] }

class InvalidRequest extends Error {
  constructor(readonly status: number) {
    super('Invalid AI request')
  }
}

function json(data: object, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

function failure(status: number, message: string) {
  return json({ error: { message } }, status)
}

function record(value: unknown): Record<string, unknown> | undefined {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>
}

async function readJSON(body: ReadableStream<Uint8Array> | null, maxBytes: number): Promise<unknown> {
  if (!body) throw new InvalidRequest(400)
  const reader = body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBytes) throw new InvalidRequest(413)
      chunks.push(value)
    }
  } catch (error) {
    void reader.cancel().catch(() => {})
    throw error
  } finally {
    reader.releaseLock()
  }

  try {
    return JSON.parse(Buffer.concat(chunks, size).toString('utf8'))
  } catch {
    throw new InvalidRequest(400)
  }
}

function validImageURL(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > Math.ceil(maxImageBytes / 3) * 4 + 32) return false
  const match = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value)
  if (!match || match[0] !== value || match[2].length % 4 !== 0) return false

  const decoded = Buffer.from(match[2], 'base64')
  if (decoded.length > maxImageBytes) return false

  const signature = match[1] === 'jpeg' ? 'ffd8ff' : '89504e470d0a1a0a'
  return decoded.subarray(0, signature.length / 2).toString('hex') === signature
}

function parseMessages(input: unknown): Message[] {
  if (!Array.isArray(input) || input.length < 1 || input.length > 23) throw new InvalidRequest(400)
  let images = 0
  const messages = input.map((value): Message => {
    const message = record(value)
    const role = message?.role
    const content = message?.content
    if (role !== 'system' && role !== 'user' && role !== 'assistant') throw new InvalidRequest(400)

    if (typeof content === 'string' && content.length <= maxTextLength) return { role, content }

    if (role !== 'user' || !Array.isArray(content) || content.length < 1 || content.length > 2) {
      throw new InvalidRequest(400)
    }

    return {
      role,
      content: content.map((value): TextPart | ImagePart => {
        const part = record(value)
        if (part?.type === 'text' && typeof part.text === 'string' && part.text.length <= maxTextLength) {
          return { type: 'text', text: part.text }
        }
        if (part?.type === 'image_url' && images === 0) {
          const url = record(part.image_url)?.url
          if (validImageURL(url)) {
            images += 1
            return { type: 'image_url', image_url: { url, detail: 'low' } }
          }
        }
        throw new InvalidRequest(400)
      }),
    }
  })
  if (messages.at(-1)?.role !== 'user') throw new InvalidRequest(400)
  return messages
}

function upstreamURL() {
  try {
    const url = new URL(process.env.AI_UPSTREAM_URL || '')
    if (url.protocol === 'https:' && !url.username && !url.password && !url.hash && !url.search) return url
  } catch {
    return undefined
  }
}

export async function POST(request: Request) {
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!token) return failure(401, 'A valid access token is required')

  const endpoint = upstreamURL()
  const apiKey = process.env.AI_UPSTREAM_KEY?.trim()
  if (!endpoint || !apiKey) return failure(503, 'The AI gateway is not configured')

  let useImages: boolean
  let model: string
  let messages: Message[]
  try {
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return failure(415, 'JSON request required')
    }
    if (Number(request.headers.get('content-length')) > maxRequestBytes) throw new InvalidRequest(413)

    const payload = record(await readJSON(request.body, maxRequestBytes))
    if (payload?.model !== 'gpt-4.1' && payload?.model !== 'gpt-4o-image') throw new InvalidRequest(400)

    useImages = payload.model === 'gpt-4o-image'
    model = (useImages ? process.env.AI_UPSTREAM_IMAGE_MODEL : process.env.AI_UPSTREAM_TEXT_MODEL)?.trim() ?? ''
    if (!model) return failure(503, 'The requested AI model is not configured')

    messages = parseMessages(payload.messages)
  } catch (error) {
    if (error instanceof InvalidRequest && error.status === 413) return failure(413, 'Request body exceeds the size limit')
    return failure(400, 'Invalid AI request')
  }

  try {
    const { data, error } = await createServerClient().rpc('claim_ai_gateway_request', {
      p_token_hash: createHash('sha256').update(token).digest('hex'),
      p_use_images: useImages,
    })

    if (error) return failure(503, 'The AI gateway is unavailable')
    if (data === 401) return failure(401, 'A valid access token is required')
    if (data === 403) return failure(403, 'This token does not allow image generation')
    if (data === 429) return failure(429, 'AI request quota exceeded')
    if (data !== 200) return failure(503, 'The AI gateway is unavailable')
  } catch {
    return failure(503, 'The AI gateway is unavailable')
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, max_tokens: 1000, stream: false }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(35_000)]),
    })
    if (!response.ok) {
      await response.body?.cancel()
      return failure(502, 'The model service returned an error')
    }

    const data = record(await readJSON(response.body, maxResponseBytes))
    const choices = data?.choices
    const content = Array.isArray(choices) ? record(record(choices[0])?.message)?.content : undefined
    if (typeof content !== 'string' || !content.trim()) return failure(502, 'The model service returned an invalid response')

    return json({ choices: [{ message: { content } }] })
  } catch {
    return failure(502, 'The model service is unavailable')
  }
}
