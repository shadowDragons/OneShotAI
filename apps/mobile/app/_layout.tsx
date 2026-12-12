import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import React, { useEffect, useState } from 'react'
import 'react-native-reanimated'
import { AIProvider } from './context/AIContext'
import { SQLiteProvider } from 'expo-sqlite'
import { migrateDatabase } from './utils/db'
import { Platform } from 'react-native'
// 使用真实的RevenueCat
import Purchases from 'react-native-purchases'
// 导入订阅状态提供者
import { SubscriptionProvider } from './context/SubscriptionContext'

import { useColorScheme } from '@/hooks/useColorScheme'
import { useSplashScreen } from './hooks/useSplashScreen'
import CustomSplashScreen from './components/SplashScreen'

export default function RootLayout() {
  const colorScheme = useColorScheme()
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  })
  const { isAppReady, showCustomSplash, hideCustomSplash } = useSplashScreen()
  // 添加RevenueCat初始化状态
  const [purchasesReady, setPurchasesReady] = useState(false)

  // 初始化RevenueCat
  useEffect(() => {
    const apiKey = Platform.select({
      ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_SDK_KEY,
      android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_SDK_KEY,
    })
    if (!apiKey) return

    const setupPurchases = () => {
      try {
        Purchases.configure({
          apiKey,
          appUserID: null, // 如果为null，RevenueCat会生成一个随机ID
        })
        console.log('RevenueCat初始化成功')
        setPurchasesReady(true)
      } catch (error) {
        console.error('RevenueCat初始化错误:', error)
      }
    }

    setupPurchases()
  }, [])

  // Wait for fonts to load
  if (!loaded || !isAppReady) {
    return null
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SQLiteProvider databaseName='oneShotAI.db' onInit={migrateDatabase}>
        <AIProvider>
          <SubscriptionProvider purchasesReady={purchasesReady}>
            {showCustomSplash ? (
              <CustomSplashScreen onFinish={hideCustomSplash} />
            ) : (
              <>
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name='(tabs)' options={{ headerShown: false }} />
                  <Stack.Screen
                    name='preview'
                    options={{
                      headerShown: false,
                      presentation: 'card',
                      animation: 'fade',
                      animationDuration: 200,
                      gestureEnabled: false,
                      fullScreenGestureEnabled: false,
                    }}
                  />
                  <Stack.Screen name='loading' options={{ headerShown: false, gestureEnabled: false }} />
                  <Stack.Screen name='chat' options={{ headerShown: false }} />
                  <Stack.Screen name='subscription' options={{ headerShown: false }} />
                  <Stack.Screen name='+not-found' />
                </Stack>
                <StatusBar style='auto' />
              </>
            )}
          </SubscriptionProvider>
        </AIProvider>
      </SQLiteProvider>
    </ThemeProvider>
  )
}
