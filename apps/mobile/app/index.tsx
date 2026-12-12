import { Redirect } from 'expo-router'

// This file redirects immediately to the camera screen when the root URL is accessed
export default function Index() {
  // Use the Redirect component to automatically navigate to the camera screen with default function type
  return <Redirect href='/(tabs)/camera?functionType=英语翻译' />
}
