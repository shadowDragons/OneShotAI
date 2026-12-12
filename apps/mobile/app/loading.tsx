import React, { useEffect, useState, useRef } from 'react'
import { StyleSheet, View, Text, Image, StatusBar, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, Stack, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { getFunctionTypeConfig } from './constants/FunctionTypes'

// 日志函数
const logInfo = (message: string, data?: any) => {
  console.log(`📗 [Loading] ${message}`, data ? data : '')
}

export default function LoadingScreen() {
  const { uri, functionType } = useLocalSearchParams<{ uri: string; functionType: string }>()
  const [error, setError] = useState<string | null>(null)

  // 处理图片
  useEffect(() => {
    logInfo('加载页面初始化', { uri: uri?.substring(0, 30) + '...', functionType })

    if (!uri || !functionType) {
      logInfo('缺少必要参数', { uri, functionType })
      setError('缺少必要参数')
      return
    }

    logInfo('准备导航到目标页面')
    const config = getFunctionTypeConfig(functionType)
    const generationType = config?.generationType || 'text' // 默认为 text

    const navigationTimeout = setTimeout(() => {
      if (generationType === 'image') {
        logInfo('导航到图片结果页', { originalUri: uri?.substring(0, 30) + '...' })
        router.replace({
          pathname: '/imageResult' as any,
          params: {
            uri,
            functionType,
          },
        })
      } else {
        logInfo('导航到聊天页', { uri: uri?.substring(0, 30) + '...', functionType })
        router.replace({
          pathname: '/chat' as any,
          params: {
            uri,
            functionType,
          },
        })
      }
    }, 1500)

    return () => clearTimeout(navigationTimeout)
  }, [uri, functionType])

  return (
    <>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <View style={styles.container}>
        {/* 状态栏 */}
        <StatusBar barStyle='light-content' backgroundColor='#000000' />

        {/* 内容区域 */}
        <View style={styles.content}>
          {/* 照片预览 */}
          <View style={styles.photoPreviewContainer}>
            {uri ? <Image source={{ uri }} style={styles.photoPreview} /> : <View style={styles.photoPlaceholder} />}
          </View>

          <Text style={styles.loadingTitle}>准备中</Text>
          <Text style={styles.loadingDesc}>正在准备您的图像，请稍候...</Text>

          {error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : (
            <>
              <View style={styles.loadingContainer}>
                <ActivityIndicator size='large' color='#007aff' />
              </View>
            </>
          )}
        </View>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f7',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  photoPreviewContainer: {
    position: 'relative',
    marginBottom: 30,
  },
  photoPreview: {
    width: 120,
    height: 120,
    borderRadius: 12,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: '#d1d1d6',
  },
  loadingTitle: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  loadingDesc: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
    maxWidth: 300,
  },
  loadingContainer: {
    marginBottom: 30,
  },
  errorContainer: {
    padding: 16,
    backgroundColor: '#ffebee',
    borderRadius: 8,
    marginTop: 20,
    width: '100%',
  },
  errorText: {
    color: '#d32f2f',
    textAlign: 'center',
    fontSize: 16,
  },
})
