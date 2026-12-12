import { useState, useEffect } from 'react'
import * as SplashScreen from 'expo-splash-screen'

// Custom hook to manage splash screen state
export function useSplashScreen() {
  const [isAppReady, setIsAppReady] = useState(false)
  const [showCustomSplash, setShowCustomSplash] = useState(true)

  // Prepare app and hide native splash when ready
  useEffect(() => {
    async function prepare() {
      try {
        // Keep the native splash screen visible while we prepare resources
        await SplashScreen.preventAutoHideAsync()

        // Any initialization tasks can go here
        // For example, loading data or assets
        await new Promise(resolve => setTimeout(resolve, 800)) // Increased delay for smoother transition
      } catch (e) {
        console.warn(e)
      } finally {
        // Mark app as ready
        setIsAppReady(true)
      }
    }

    prepare()
  }, [])

  // Hide the native splash screen when app is ready
  useEffect(() => {
    if (isAppReady) {
      // Hide the native splash screen
      SplashScreen.hideAsync().catch(() => {
        // Ignore errors
      })
    }
  }, [isAppReady])

  // Function to hide the custom splash screen
  const hideCustomSplash = () => {
    setShowCustomSplash(false)
  }

  return {
    isAppReady,
    showCustomSplash,
    hideCustomSplash,
  }
}

// Add default export to satisfy Expo Router
export default function Page() {
  return null
}
