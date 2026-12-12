import React, { useEffect, useState } from 'react'
import { StyleSheet, View, Text, Image, StatusBar, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, Stack, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { getFunctionTypeConfig } from './constants/FunctionTypes'

import { selectedPhoto } from './utils/imageUtils'

export default function LoadingScreen() {
  const { photoId, functionType } = useLocalSearchParams<{ photoId: string; functionType: string }>()
  const uri = selectedPhoto(photoId)
  const [error, setError] = useState<string | null>(null)

  // 处理图片
  useEffect(() => {

    if (!uri || !functionType) {
      setError('缺少必要参数')
      return
    }

    const config = getFunctionTypeConfig(functionType)
    const generationType = config?.generationType || 'text' // 默认为 text

    const navigationTimeout = setTimeout(() => {
      if (generationType === 'image') {
        router.replace({
          pathname: '/imageResult' as any,
          params: {
            photoId,
            functionType,
          },
        })
      } else {
        router.replace({
          pathname: '/chat' as any,
          params: {
            photoId,
            functionType,
          },
        })
      }
    }, 1500)

    return () => clearTimeout(navigationTimeout)
  }, [uri, photoId, functionType])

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
