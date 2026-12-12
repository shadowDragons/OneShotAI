import React from 'react'
import { StyleSheet, View, Text, TouchableOpacity, StatusBar, SafeAreaView, Platform } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, router, Stack } from 'expo-router'

export default function PreviewScreen() {
  const { uri, functionType } = useLocalSearchParams<{ uri: string; functionType: string }>()

  // 处理取消并返回拍照页面
  const handleCancel = () => {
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
    router.push({
      pathname: '/loading' as any,
      params: {
        uri,
        functionType,
      },
    })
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

        <TouchableOpacity style={[styles.controlButton, styles.confirmButton]} onPress={handleConfirm}>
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
