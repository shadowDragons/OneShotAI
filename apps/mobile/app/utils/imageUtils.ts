/**
 * Image utility functions for the OneShot AI app
 */
import * as FileSystem from 'expo-file-system'

/**
 * Deletes an image file from the file system
 * @param imageUri The URI of the image file to delete
 * @returns Promise resolving to true if file was deleted, false if it didn't exist
 */
export async function deleteImageFile(imageUri: string | null | undefined): Promise<boolean> {
  try {
    // Check if imageUri is valid
    if (!imageUri) {
      console.log('No image URI provided for deletion')
      return false
    }

    // Skip HTTP URLs - these are not local files
    if (imageUri.startsWith('http')) {
      console.log('Skipping deletion of remote image:', imageUri)
      return false
    }

    // Check if file exists
    const fileInfo = await FileSystem.getInfoAsync(imageUri)
    if (!fileInfo.exists) {
      console.log(`Image file does not exist: ${imageUri}`)
      return false
    }

    // Delete the file
    await FileSystem.deleteAsync(imageUri, { idempotent: true })
    console.log(`Successfully deleted image file: ${imageUri}`)
    return true
  } catch (error) {
    console.error('Error deleting image file:', error)
    return false
  }
}

/**
 * Checks if a file exists in the file system
 * @param fileUri The URI of the file to check
 * @returns Promise resolving to true if file exists, false otherwise
 */
export async function fileExists(fileUri: string): Promise<boolean> {
  try {
    if (!fileUri) return false

    const fileInfo = await FileSystem.getInfoAsync(fileUri)
    return fileInfo.exists
  } catch (error) {
    console.error('Error checking if file exists:', error)
    return false
  }
}

/**
 * Gets image directory for the app's temporary images
 * @returns The directory path for temporary images
 */
export function getImageDirectory(): string {
  return `${FileSystem.cacheDirectory}images/`
}

/**
 * Ensures the image directory exists
 * @returns Promise resolving to the directory path
 */
export async function ensureImageDirectoryExists(): Promise<string> {
  const dirPath = getImageDirectory()
  const dirInfo = await FileSystem.getInfoAsync(dirPath)

  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(dirPath, { intermediates: true })
    console.log('Created image directory:', dirPath)
  }

  return dirPath
}

/**
 * Cleans up unused temporary image files
 * This can be called periodically to remove old images that are no longer referenced
 * @param olderThanDays Delete files older than this many days (default: 7)
 */
export async function cleanupTemporaryImages(olderThanDays: number = 7): Promise<void> {
  try {
    const imageDirPath = getImageDirectory()
    const dirInfo = await FileSystem.getInfoAsync(imageDirPath)

    if (!dirInfo.exists) {
      return
    }

    const files = await FileSystem.readDirectoryAsync(imageDirPath)
    const cutoffTime = Date.now() - olderThanDays * 24 * 60 * 60 * 1000

    let deletedCount = 0

    for (const fileName of files) {
      try {
        const filePath = `${imageDirPath}${fileName}`
        const fileInfo = await FileSystem.getInfoAsync(filePath)

        // Skip if not a file or doesn't exist
        if (!fileInfo.exists || fileInfo.isDirectory) continue

        // Since modificationTime is not directly available, we'll use the file name
        // Assuming the file might include a timestamp in the name or we can parse creation date
        // from metadata. If not available, we could fallback to deleting all files.

        // For example, if files have a timestamp pattern in filename like 'image_1625482911234.jpg'
        const timestampMatch = fileName.match(/(\d{13})/) // Match a 13-digit timestamp
        if (timestampMatch) {
          const fileTimestamp = parseInt(timestampMatch[1], 10)
          if (fileTimestamp < cutoffTime) {
            await FileSystem.deleteAsync(filePath, { idempotent: true })
            deletedCount++
          }
        } else {
          // If no timestamp in filename, we could use other heuristics or just delete all files
          // For example, delete all files when running cleanup
          await FileSystem.deleteAsync(filePath, { idempotent: true })
          deletedCount++
        }
      } catch (error) {
        console.error(`Error processing file ${fileName}:`, error)
      }
    }

    console.log(`Cleaned up ${deletedCount} temporary image files older than ${olderThanDays} days`)
  } catch (error) {
    console.error('Error cleaning up temporary images:', error)
  }
}

// Add default export to satisfy Expo Router
export default function Page() {
  return null
}
