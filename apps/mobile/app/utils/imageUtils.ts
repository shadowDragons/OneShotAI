import { randomUUID } from 'expo-crypto'
import * as FileSystem from 'expo-file-system/legacy'
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator'

const maxSourceBytes = 25 * 1024 * 1024
const maxUploadBytes = 5 * 1024 * 1024

type Selection = { id: string; uri: string; confirmed: boolean }
let selection: Selection | undefined

function isAppPhoto(uri: string | null | undefined): uri is string {
  const cache = FileSystem.cacheDirectory
  if (!cache || !uri?.startsWith(cache)) return false

  // The single filename segment also supports photos saved by earlier versions.
  return /^(?:(?:OneShotPhotos|Camera|ImagePicker)\/)?[a-f0-9-]{32,36}\.(?:jpg|jpeg|png|heic|heif|webp)$/i.test(uri.slice(cache.length))
}

export async function selectPhoto(source: string, width: number, height: number): Promise<string> {
  if (!isAppPhoto(source) || !Number.isFinite(width) || !Number.isFinite(height) ||
      width < 1 || height < 1 || width * height > 50_000_000) {
    throw new Error('Unsupported photo source')
  }

  const info = await FileSystem.getInfoAsync(source)
  if (!info.exists || info.isDirectory || info.size < 1 || info.size > maxSourceBytes) {
    throw new Error('Invalid photo size')
  }

  const directory = FileSystem.cacheDirectory + 'OneShotPhotos/'
  const directoryInfo = await FileSystem.getInfoAsync(directory)
  if (!directoryInfo.exists) await FileSystem.makeDirectoryAsync(directory, { intermediates: true })

  const id = randomUUID()
  const uri = directory + id + '.jpg'
  const resize = Math.max(width, height) <= 2048 ? [] : [
    { resize: width >= height ? { width: 2048 } : { height: 2048 } },
  ]
  const image = await manipulateAsync(source, resize, { compress: 0.85, format: SaveFormat.JPEG })
  try {
    const file = await FileSystem.getInfoAsync(image.uri)
    if (!file.exists || file.isDirectory || file.size < 1 || file.size > maxUploadBytes) {
      throw new Error('Invalid prepared photo')
    }
    await FileSystem.moveAsync({ from: image.uri, to: uri })
  } finally {
    await FileSystem.deleteAsync(image.uri, { idempotent: true })
  }

  const previous = selection
  selection = { id, uri, confirmed: false }
  if (previous && !previous.confirmed) await deleteImageFile(previous.uri).catch(() => {})

  return id
}

export function selectedPhoto(id: string | undefined, requireConfirmation = true): string | undefined {
  if (selection && selection.id === id && (!requireConfirmation || selection.confirmed)) return selection.uri
}

export function confirmPhoto(id: string | undefined): boolean {
  if (!selection || selection.id !== id) return false
  selection.confirmed = true
  return true
}

export async function discardPhoto(id: string | undefined): Promise<void> {
  if (!selection || selection.id !== id || selection.confirmed) return
  const { uri } = selection
  selection = undefined
  await deleteImageFile(uri)
}

export function savedPhoto(uri: string | null | undefined): string | undefined {
  return isAppPhoto(uri) ? uri : undefined
}

export async function readPhotoDataURL(uri: string): Promise<string> {
  if (!isAppPhoto(uri)) throw new Error('Unsupported photo source')
  const info = await FileSystem.getInfoAsync(uri)
  if (!info.exists || info.isDirectory || info.size < 1 || info.size > maxUploadBytes) {
    throw new Error('Invalid photo size')
  }

  const data = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 })
  if (data.startsWith('/9j/')) return 'data:image/jpeg;base64,' + data
  if (data.startsWith('iVBORw0KGgo')) return 'data:image/png;base64,' + data
  throw new Error('Unsupported photo format')
}

export async function deleteImageFile(uri: string | null | undefined): Promise<void> {
  if (isAppPhoto(uri)) await FileSystem.deleteAsync(uri, { idempotent: true })
}

// AI output can contain links supplied by users or the model.
export function generatedImageURL(content: string): string | undefined {
  const link = content.match(/!\[[^\]]*\]\((https:\/\/[^\s)]+)\)/i)?.[1]
    ?? content.match(/https:\/\/[^\s<>"()]+?\.(?:webp|jpe?g|png|gif)(?:\?[^\s<>"()]*)?/i)?.[0]
  const host = link?.match(/^https:\/\/([a-z0-9.-]+)(?::443)?\//i)?.[1].toLowerCase()
  const gateway = process.env.EXPO_PUBLIC_AI_PROXY_URL?.match(/^https:\/\/([a-z0-9.-]+)(?::443)?\//i)?.[1]
  const configured = process.env.EXPO_PUBLIC_AI_IMAGE_HOSTS?.split(',') ?? []
  const allowed = [gateway, ...configured].map(value => value?.trim().toLowerCase())
  if (host && link && allowed.includes(host) && !/[\s\\]/.test(link)) return link
}

export default function Page() {
  return null
}
