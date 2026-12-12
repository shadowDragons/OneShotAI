import * as FileSystem from 'expo-file-system/legacy'
import { manipulateAsync } from 'expo-image-manipulator'
import { confirmPhoto, generatedImageURL, readPhotoDataURL, selectPhoto, selectedPhoto } from '../../app/utils/imageUtils'

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///sandbox/cache/',
  EncodingType: { Base64: 'base64' },
  getInfoAsync: jest.fn(),
  makeDirectoryAsync: jest.fn(),
  moveAsync: jest.fn(),
  deleteAsync: jest.fn(),
  readAsStringAsync: jest.fn(),
}))
jest.mock('expo-crypto', () => ({
  randomUUID: () => '12345678-1234-4123-8123-123456789abc',
}))
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  manipulateAsync: jest.fn(),
}))

const cameraPhoto = 'file:///sandbox/cache/Camera/12345678-1234-4123-8123-123456789abc.jpg'
const fileInfo = jest.mocked(FileSystem.getInfoAsync)

beforeEach(() => {
  jest.clearAllMocks()
  fileInfo.mockResolvedValue({ exists: true, isDirectory: false, size: 512, uri: cameraPhoto, modificationTime: 0 })
})

test('only exposes an internally selected photo after confirmation', async () => {
  jest.mocked(manipulateAsync).mockResolvedValue({ uri: 'file:///sandbox/cache/prepared.jpg', width: 2048, height: 1024 })

  const id = await selectPhoto(cameraPhoto, 4096, 2048)

  expect(manipulateAsync).toHaveBeenCalledWith(cameraPhoto, [{ resize: { width: 2048 } }], { compress: 0.85, format: 'jpeg' })
  expect(selectedPhoto(id, false)).toContain('/OneShotPhotos/')
  expect(selectedPhoto(id)).toBeUndefined()
  expect(confirmPhoto('unrelated-id')).toBe(false)
  expect(confirmPhoto(id)).toBe(true)
  expect(selectedPhoto(id)).toContain('/OneShotPhotos/')
})

test('rejects files outside the camera cache before reading', async () => {
  await expect(readPhotoDataURL('file:///sandbox/cache/Camera/../other.jpg')).rejects.toThrow()
  await expect(readPhotoDataURL('file:///sandbox/documents/photo.jpg')).rejects.toThrow()
  expect(fileInfo).not.toHaveBeenCalled()
})

test('rejects oversized photos and files with an invalid signature', async () => {
  fileInfo.mockResolvedValueOnce({ exists: true, isDirectory: false, size: 6 * 1024 * 1024, uri: cameraPhoto, modificationTime: 0 })
  await expect(readPhotoDataURL(cameraPhoto)).rejects.toThrow()
  expect(FileSystem.readAsStringAsync).not.toHaveBeenCalled()
  jest.mocked(FileSystem.readAsStringAsync).mockResolvedValueOnce('invalid')
  await expect(readPhotoDataURL(cameraPhoto)).rejects.toThrow()
  jest.mocked(FileSystem.readAsStringAsync).mockResolvedValueOnce('/9j/example')
  await expect(readPhotoDataURL(cameraPhoto)).resolves.toBe('data:image/jpeg;base64,/9j/example')
})

test('only renders generated image links from allowed HTTPS hosts', () => {
  const oldGateway = process.env.EXPO_PUBLIC_AI_PROXY_URL
  process.env.EXPO_PUBLIC_AI_PROXY_URL = 'https://gateway.example.com/v1/chat/completions'
  try {
    expect(generatedImageURL('![result](https://gateway.example.com/photo.png?sig=1)')).toBe('https://gateway.example.com/photo.png?sig=1')
    expect(generatedImageURL('![result](https://gateway.example.com.other.example/photo.png)')).toBeUndefined()
    expect(generatedImageURL('![result](file:///sandbox/photo.jpg)')).toBeUndefined()
  } finally {
    if (oldGateway === undefined) delete process.env.EXPO_PUBLIC_AI_PROXY_URL
    else process.env.EXPO_PUBLIC_AI_PROXY_URL = oldGateway
  }
})
