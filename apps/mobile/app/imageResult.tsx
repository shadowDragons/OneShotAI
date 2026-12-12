import React, { useState, useEffect } from 'react'
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, Alert, Modal, ActivityIndicator, Platform, Dimensions, ScrollView } from 'react-native'
import { useLocalSearchParams, Stack, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { ThemedView } from '@/components/ThemedView'
import { StatusBar } from 'expo-status-bar'
import { standardizeCategory } from './constants/FunctionTypes'
import { Image } from 'expo-image'
import * as FileSystem from 'expo-file-system'
import * as MediaLibrary from 'expo-media-library'
import { useAI } from './context/AIContext'

const { width, height } = Dimensions.get('window')

// Function to extract image URL from markdown string
const extractImageUrl = (markdownString: string): string | null => {
  if (!markdownString) return null

  try {
    // 尝试解析为 JSON 对象（如果是 JSON 字符串）
    let content = markdownString
    try {
      const parsed = JSON.parse(markdownString)
      if (parsed && typeof parsed === 'object') {
        // 如果成功解析为对象，使用整个字符串以防对象中包含 URL
        content = markdownString
      }
    } catch (e) {
      // 不是 JSON，继续使用原始字符串
    }

    // 搜索 Markdown 图片链接
    const regex = /!\[.*?\]\((.*?)\)/
    const match = content.match(regex)

    // 如果找到 Markdown 链接，返回它
    if (match && match[1]) {
      return match[1]
    }

    // 如果没有找到 Markdown 链接，尝试查找直接 URL
    const urlRegex = /(https?:\/\/[^\s"]+\.(?:webp|jpg|jpeg|png|gif))/i
    const urlMatch = content.match(urlRegex)
    return urlMatch ? urlMatch[1] : null
  } catch (error) {
    return null
  }
}

export default function ImageResultScreen() {
  const { uri: originalUri, functionType } = useLocalSearchParams<{
    uri: string
    functionType: string
  }>()

  const { processImage } = useAI()

  const [isProcessingImage, setIsProcessingImage] = useState(false)
  const [processingError, setProcessingError] = useState<string | null>(null)
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null)

  const [permissionStatus, requestPermission] = MediaLibrary.usePermissions()
  const [downloading, setDownloading] = useState(false)
  const [previewUri, setPreviewUri] = useState<string | null>(null)
  const [previewVisible, setPreviewVisible] = useState(false)

  useEffect(() => {
    if (originalUri && functionType) {
      setIsProcessingImage(true)
      setProcessingError(null)
      setGeneratedImageUrl(null)

      processImage(originalUri, functionType)
        .then(result => {
          if (typeof result === 'string') {
            const imageUrl = extractImageUrl(result)
            if (imageUrl) {
              setGeneratedImageUrl(imageUrl)
            } else {
              setProcessingError('无法从AI结果中提取图片URL')
            }
          } else {
            setProcessingError('AI返回了无效的结果格式')
          }
        })
        .catch(err => {
          console.error('处理图片时出错:', err)
          setProcessingError('生成图片失败，请稍后重试')
        })
        .finally(() => {
          setIsProcessingImage(false)
        })
    }
  }, [originalUri, functionType])

  if (!originalUri || !functionType) {
    return (
      <ThemedView style={styles.container}>
        <Stack.Screen options={{ title: '结果对比', headerBackTitle: '返回' }} />
        <Text style={styles.errorText}>缺少必要信息，无法加载结果。</Text>
      </ThemedView>
    )
  }

  const handleDone = () => {
    router.replace('/')
  }

  const downloadImage = async (imageUrl: string) => {
    try {
      if (!permissionStatus?.granted) {
        const { granted } = await requestPermission()
        if (!granted) {
          Alert.alert('需要权限', '保存图片到相册需要存储权限')
          return
        }
      }

      setDownloading(true)

      const fileUri = FileSystem.cacheDirectory + `${Date.now()}.jpg`
      const downloadResumable = FileSystem.createDownloadResumable(imageUrl, fileUri, {}, downloadProgress => {
        const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite
      })

      const downloadResult = await downloadResumable.downloadAsync()

      if (downloadResult && downloadResult.uri) {
        const asset = await MediaLibrary.createAssetAsync(downloadResult.uri)

        const album = await MediaLibrary.getAlbumAsync('AI一拍通')
        if (album) {
          await MediaLibrary.addAssetsToAlbumAsync([asset], album, false)
        } else {
          await MediaLibrary.createAlbumAsync('AI一拍通', asset, false)
        }

        Platform.OS === 'android' ? Alert.alert('保存成功', '图片已保存到相册') : Alert.alert('保存成功', '图片已保存到"AI一拍通"相册')
      } else {
        throw new Error('下载失败')
      }
    } catch (error) {
      Alert.alert('保存失败', '无法下载或保存图片')
    } finally {
      setDownloading(false)
    }
  }

  const openPreview = (uri: string) => {
    setPreviewUri(uri)
    setPreviewVisible(true)
  }

  const renderHeader = () => {
    const displayTitle = standardizeCategory(functionType || '')

    return (
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name='chevron-back' size={24} color='#007aff' />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>{displayTitle}</Text>
        </View>
        <View style={styles.headerRight} />
      </View>
    )
  }

  return (
    <ThemedView style={styles.container}>
      <StatusBar style='dark' />
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <SafeAreaView style={styles.safeArea}>
        {renderHeader()}

        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.imageContainer}>
            <Text style={styles.imageLabel}>原图</Text>
            <TouchableOpacity activeOpacity={0.9} onPress={() => openPreview(originalUri)}>
              <Image source={{ uri: originalUri }} style={styles.image} contentFit='contain' transition={300} />
              <View style={styles.imageOverlay}>
                <Ionicons name='expand-outline' size={24} color='white' />
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.separator} />

          <View style={styles.imageContainer}>
            <Text style={styles.imageLabel}>AI 生成结果</Text>
            {isProcessingImage ? (
              <View style={[styles.image, styles.placeholderContainer]}>
                <ActivityIndicator size='large' color='#007aff' />
                <Text style={styles.loadingText}>正在生成图片...</Text>
              </View>
            ) : processingError ? (
              <View style={[styles.image, styles.placeholderContainer, styles.errorBackground]}>
                <Ionicons name='warning-outline' size={40} color='#d32f2f' />
                <Text style={[styles.errorText, { marginTop: 10 }]}>{processingError}</Text>
              </View>
            ) : generatedImageUrl ? (
              <View>
                <TouchableOpacity activeOpacity={0.9} onPress={() => openPreview(generatedImageUrl)}>
                  <Image source={{ uri: generatedImageUrl }} style={styles.image} contentFit='contain' transition={300} />
                  <View style={styles.imageOverlay}>
                    <Ionicons name='expand-outline' size={24} color='white' />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity style={styles.downloadButton} onPress={() => downloadImage(generatedImageUrl)} disabled={downloading}>
                  {downloading ? (
                    <ActivityIndicator color='white' size='small' />
                  ) : (
                    <>
                      <Ionicons name='download-outline' size={18} color='white' />
                      <Text style={styles.downloadButtonText}>保存到相册</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={[styles.image, styles.placeholderContainer]}>
                <Text style={styles.errorText}>未能获取生成图片</Text>
              </View>
            )}
          </View>

          <TouchableOpacity style={styles.doneButton} onPress={handleDone}>
            <Text style={styles.doneButtonText}>完成</Text>
          </TouchableOpacity>
        </ScrollView>

        <Modal visible={previewVisible} transparent={true} animationType='fade' onRequestClose={() => setPreviewVisible(false)}>
          <View style={styles.previewContainer}>
            <TouchableOpacity style={styles.previewCloseButton} onPress={() => setPreviewVisible(false)}>
              <Ionicons name='close-circle' size={32} color='white' />
            </TouchableOpacity>

            {previewUri && <Image source={{ uri: previewUri }} style={styles.previewImage} contentFit='contain' />}
          </View>
        </Modal>
      </SafeAreaView>
    </ThemedView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  safeArea: {
    flex: 1,
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 44,
    backgroundColor: 'white',
    borderBottomColor: '#ebebeb',
    borderBottomWidth: 1,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
  },
  headerRight: {
    width: 44,
    height: 44,
  },
  scrollContainer: {
    padding: 20,
    paddingTop: 10,
    alignItems: 'center',
  },
  imageContainer: {
    marginBottom: 20,
    alignItems: 'center',
    width: '100%',
  },
  imageLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  image: {
    width: width - 60,
    height: (width - 60) * 1.2,
    borderRadius: 12,
    backgroundColor: '#e0e0e0',
  },
  imageOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  separator: {
    height: 1,
    width: '90%',
    backgroundColor: '#d1d1d6',
    marginVertical: 20,
  },
  doneButton: {
    marginTop: 30,
    backgroundColor: '#007aff',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
  },
  doneButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 16,
    color: '#d32f2f',
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  placeholderContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
  },
  errorBackground: {
    backgroundColor: '#ffebee',
  },
  downloadButton: {
    flexDirection: 'row',
    backgroundColor: '#007aff',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    alignSelf: 'center',
  },
  downloadButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 5,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: width,
    height: height - 100,
  },
  previewCloseButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
  },
})
