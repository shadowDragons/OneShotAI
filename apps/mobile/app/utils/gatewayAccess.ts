import * as SecureStore from 'expo-secure-store'

const storageKey = 'oneshot-ai-gateway-access'
const tokenPattern = /^[A-Za-z0-9_-]{43}$/

export function getGatewayURL(): string | undefined {
  const address = process.env.EXPO_PUBLIC_AI_PROXY_URL?.trim()
  if (address && /^https:\/\/[a-z0-9.-]+(?::[0-9]+)?\/[^\s?#\\]*$/i.test(address)) return address
}

export async function getGatewayToken(address: string): Promise<string | undefined> {
  if (!await SecureStore.isAvailableAsync()) return undefined
  const saved = await SecureStore.getItemAsync(storageKey)
  if (!saved) return undefined

  try {
    const { url, token } = JSON.parse(saved)
    if (url === address && typeof token === 'string' && tokenPattern.test(token)) return token
  } catch {
    return undefined
  }
}

export async function saveGatewayToken(address: string, token: string) {
  if (!tokenPattern.test(token)) throw new Error('Invalid gateway token')
  await SecureStore.setItemAsync(storageKey, JSON.stringify({ url: address, token }), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  })
}

export async function clearGatewayToken() {
  await SecureStore.deleteItemAsync(storageKey)
}

export default function Page() {
  return null
}
