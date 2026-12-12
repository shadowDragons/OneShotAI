import React, { useRef } from 'react'
import { StyleSheet, View, Text, TouchableOpacity, StatusBar, SafeAreaView, Platform, Alert } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, router, Stack } from 'expo-router'
import { confirmPhoto, discardPhoto, selectedPhoto } from './utils/imageUtils'

export default function PreviewScreen() {
  const { photoId, functionType } = useLocalSearchParams<{ photoId: string; functionType: string }>()
  const uri = selectedPhoto(photoId, false)
  const advanced = useRef(false)

  // 处理取消并返回拍照页面
  const handleCancel = () => {
    discardPhoto(photoId).catch(() => {})
    // 返回拍照页面而不是首页，传递functionType
    router.replace({
      pathname: '/(tabs)/camera' as any,
      params: {
        functionType: functionType,
      },
    })
  }

  // 处理确认使用照片，导航到加载页面
  const handleConfirm = () => {
    if (!uri || advanced.current) return
    Alert.alert('发送图片进行 AI 分析？', '照片及后续对话会发送到配置的 AI 服务。请勿上传包含敏感信息的内容。', [
      { text: '取消', style: 'cancel' },
      {
        text: '发送',
        onPress: () => {
          if (advanced.current || !confirmPhoto(photoId)) return
          advanced.current = true
          router.replace({ pathname: '/loading', params: { photoId, functionType } })
        },
      },
    ])
  }

  return (
    <View style={styles.outerContainer}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <StatusBar barStyle='light-content' backgroundColor='#000000' />

      {/* 照片预览 - 使用绝对定位确保覆盖整个屏幕，但zIndex保持较低 */}
      {uri ? (
        <Image source={{ uri }} style={styles.photoPreview} contentFit='cover' />
      ) : (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>无法加载图片</Text>
        </View>
      )}

      {/* 顶部导航栏 */}
      <View style={styles.navbar}>
        <TouchableOpacity onPress={handleCancel} style={styles.navButton}>
          <Ionicons name='close' size={24} color='white' />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navButton}>
          <Ionicons name='crop' size={24} color='white' />
        </TouchableOpacity>
      </View>

      {/* 功能类型提示 */}
      <View style={styles.functionType}>
        <Text style={styles.functionTypeText}>{functionType}</Text>
      </View>

      {/* 底部控制栏 */}
      <View style={styles.bottomControls}>
        <TouchableOpacity style={styles.controlButton} onPress={handleCancel}>
          <Ionicons name='refresh' size={20} color='white' style={styles.buttonIcon} />
          <Text style={styles.buttonText}>重拍</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.controlButton, styles.confirmButton]} onPress={handleConfirm} disabled={!uri}>
          <Ionicons name='checkmark' size={20} color='white' style={styles.buttonIcon} />
          <Text style={styles.buttonText}>使用照片</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  photoPreview: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 1, // 确保图片在底层
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  errorText: {
    color: 'white',
    fontSize: 16,
  },
  navbar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 30,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10, // 确保导航栏在顶层
  },
  navButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  functionType: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 55 : 35,
    left: '50%',
    transform: [{ translateX: -70 }],
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    zIndex: 10, // 确保功能类型在顶层
    width: 140,
    alignItems: 'center',
  },
  functionTypeText: {
    color: 'white',
    fontSize: 14,
    textAlign: 'center',
  },
  bottomControls: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 50 : 30,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10, // 确保底部控制栏在顶层
  },
  controlButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(50, 50, 50, 0.8)', // 增加不透明度，使按钮更明显
  },
  confirmButton: {
    backgroundColor: '#007aff',
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
})
