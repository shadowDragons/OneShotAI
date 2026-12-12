import React, { useRef, useState, useEffect, useMemo } from 'react'
import { StyleSheet, View, Text, TouchableOpacity, StatusBar, SafeAreaView, Pressable, Platform, Modal, FlatList, Alert } from 'react-native'
import { CameraView, CameraType, useCameraPermissions, Camera } from 'expo-camera'
import * as ImagePicker from 'expo-image-picker'
import { Ionicons } from '@expo/vector-icons'
import { Link, router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Category, FUNCTION_TYPES, isProFeature, Theme } from '../constants/FunctionTypes'
import { useSubscription } from '../context/SubscriptionContext'
import { selectPhoto } from '../utils/imageUtils'

// 获取所有唯一的主题
const ALL_THEMES: Theme[] = Array.from(new Set(FUNCTION_TYPES.map(item => item.theme))) as Theme[]

export default function CameraScreen() {
  const params = useLocalSearchParams<{ functionType: string }>()
  const { isSubscriber, purchasesReady } = useSubscription()
  const requiresSubscription = purchasesReady && !isSubscriber
  const insets = useSafeAreaInsets()

  const [permission, requestPermission] = useCameraPermissions()
  const [facing, setFacing] = useState<CameraType>('back')
  const [flashMode, setFlashMode] = useState<'off' | 'on'>('off')
  const DEFAULT_FUNCTION_TYPE = '英语翻译'
  const [functionType, setFunctionType] = useState(params.functionType || DEFAULT_FUNCTION_TYPE)
  const [showTypeMenu, setShowTypeMenu] = useState(false)
  const [selectedTheme, setSelectedTheme] = useState<Theme | null>(null)
  const cameraRef = useRef<CameraView>(null)
  const isSelectingPhoto = useRef(false)

  // 当params变化时更新功能类型，并尝试设置初始主题
  useEffect(() => {
    const initialType = params.functionType || DEFAULT_FUNCTION_TYPE
    setFunctionType(initialType)
    const initialConfig = FUNCTION_TYPES.find(item => item.type === initialType)
    setSelectedTheme(initialConfig ? (initialConfig.theme as Theme) : null)
  }, [params.functionType])

  // 根据选定主题过滤功能列表
  const filteredFunctionTypes = useMemo(() => {
    if (!selectedTheme) {
      return FUNCTION_TYPES
    }
    return FUNCTION_TYPES.filter(item => item.theme === selectedTheme)
  }, [selectedTheme])

  // 自动请求相机权限
  useEffect(() => {
    if (permission && !permission.granted) {
      requestPermission()
    }
  }, [permission, requestPermission])

  // 拍照方法
  const takePicture = async () => {
    // 检查当前功能是否需要会员权限
    if (isProFeature(functionType) && requiresSubscription) {
      Alert.alert('会员功能', `"${functionType}"功能仅对会员开放，请订阅后使用。`, [
        { text: '取消', style: 'cancel' },
        { text: '去订阅', onPress: () => router.push('/subscription' as any) },
      ])
      return
    }

    if (cameraRef.current && !isSelectingPhoto.current) {
      isSelectingPhoto.current = true
      try {
        const photo = await cameraRef.current.takePictureAsync()
        if (photo) {
          const photoId = await selectPhoto(photo.uri, photo.width, photo.height)
          // 使用replace替代push，确保完全替换当前页面
          router.replace({
            pathname: '/preview' as any,
            params: {
              photoId,
              functionType: functionType,
            },
          })
        }
      } catch {
        Alert.alert('无法使用照片', '请重新拍照或选择较小的图片。')
      } finally {
        isSelectingPhoto.current = false
      }
    }
  }

  // 从相册选择照片
  const pickImage = async () => {
    // 检查当前功能是否需要会员权限
    if (isProFeature(functionType) && requiresSubscription) {
      Alert.alert('会员功能', `"${functionType}"功能仅对会员开放，请订阅后使用。`, [
        { text: '取消', style: 'cancel' },
        { text: '去订阅', onPress: () => router.push('/subscription' as any) },
      ])
      return
    }

    if (isSelectingPhoto.current) return
    isSelectingPhoto.current = true
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 1,
      })
      if (!result.canceled) {
        const { uri, width, height } = result.assets[0]
        const photoId = await selectPhoto(uri, width, height)
        router.replace({
          pathname: '/preview',
          params: { photoId, functionType },
        })
      }
    } catch {
      Alert.alert('无法使用照片', '请选择较小的图片。')
    } finally {
      isSelectingPhoto.current = false
    }
  }

  // 切换前后摄像头
  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'))
  }

  // 切换闪光灯
  const toggleFlash = () => {
    setFlashMode(current => (current === 'off' ? 'on' : 'off'))
  }

  // 获取当前功能类型图标
  const getCurrentTypeIcon = () => {
    const typeConfig = FUNCTION_TYPES.find(item => item.type === functionType)
    return typeConfig ? typeConfig.icon : 'help-circle'
  }

  // 获取当前功能类型颜色
  const getCurrentTypeColor = () => {
    const typeConfig = FUNCTION_TYPES.find(item => item.type === functionType)
    return typeConfig ? typeConfig.color : '#0080ff'
  }

  // 选择功能类型
  const handleSelectFunctionType = (type: Category) => {
    // 检查是否是会员功能
    if (isProFeature(type) && requiresSubscription) {
      Alert.alert('会员功能', `"${type}"功能仅对会员开放，请订阅后使用。要现在订阅吗？`, [
        {
          text: '稍后再说',
          style: 'cancel',
          onPress: () => setShowTypeMenu(false),
        },
        {
          text: '去订阅',
          onPress: () => {
            setShowTypeMenu(false)
            router.push('/subscription' as any)
          },
        },
      ])
      return
    }

    setFunctionType(type)
    // 当选择具体功能时，也更新主题状态，以便下次打开菜单时保持一致
    const config = FUNCTION_TYPES.find(item => item.type === type)
    if (config) {
      setSelectedTheme(config.theme as Theme)
    }
    setShowTypeMenu(false)
  }

  // 渲染功能类型菜单项
  const renderTypeMenuItem = ({ item }: { item: (typeof FUNCTION_TYPES)[0] }) => (
    <TouchableOpacity
      style={[styles.typeMenuItem, item.type === functionType && styles.typeMenuItemSelected]}
      onPress={() => handleSelectFunctionType(item.type)}
    >
      <Ionicons name={item.icon as any} size={24} color={item.color} style={styles.typeMenuItemIcon} />
      <View style={styles.typeMenuItemContent}>
        <View style={styles.typeMenuTitleRow}>
          <Text style={[styles.typeMenuItemText, item.type === functionType && styles.typeMenuItemTextSelected]}>{item.type}</Text>
          {item.isPro && (
            <View style={styles.proTag}>
              <Text style={styles.proTagText}>会员</Text>
            </View>
          )}
        </View>
        <Text style={styles.typeMenuItemDescription}>{item.description}</Text>
      </View>
      {item.isPro && requiresSubscription && <Ionicons name='lock-closed' size={18} color='#0080ff' style={styles.lockIcon} />}
    </TouchableOpacity>
  )

  // 如果权限状态还未确定，显示加载界面
  if (!permission) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>正在加载相机...</Text>
      </View>
    )
  }

  // 如果权限被拒绝，显示提示
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>需要相机权限才能使用此功能</Text>
        <Text style={styles.subText}>请在设置中允许访问相机</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* 状态栏 */}
      <StatusBar barStyle='light-content' backgroundColor='#000000' />

      {/* 相机视图 */}
      <CameraView ref={cameraRef} style={styles.camera} facing={facing} flash={flashMode} />

      {/* 功能类型选择器 */}
      <TouchableOpacity style={styles.functionType} onPress={() => setShowTypeMenu(true)}>
        <Ionicons name={getCurrentTypeIcon() as any} size={20} color={getCurrentTypeColor()} style={styles.functionTypeIcon} />
        <Text style={styles.functionTypeText}>{functionType}</Text>
        {isProFeature(functionType) && (
          <View style={styles.miniProTag}>
            <Text style={styles.miniProTagText}>会员</Text>
          </View>
        )}
        <Ionicons name='chevron-down' size={16} color='white' style={styles.functionTypeIconDown} />
      </TouchableOpacity>

      {/* 功能类型选择菜单 */}
      <Modal visible={showTypeMenu} transparent={true} animationType='fade' onRequestClose={() => setShowTypeMenu(false)}>
        <TouchableOpacity style={styles.typeMenuOverlay} activeOpacity={1} onPress={() => setShowTypeMenu(false)}>
          <View style={styles.typeMenuContainer}>
            <View style={styles.typeMenuHeader}>
              <Text style={styles.typeMenuTitle}>选择功能</Text>
              <TouchableOpacity onPress={() => setShowTypeMenu(false)}>
                <Ionicons name='close' size={24} color='#666' />
              </TouchableOpacity>
            </View>

            {/* 主题选择区域 */}
            <View style={styles.themeSelectorContainer}>
              <TouchableOpacity style={[styles.themeButton, !selectedTheme && styles.themeButtonSelected]} onPress={() => setSelectedTheme(null)}>
                <Text style={[styles.themeButtonText, !selectedTheme && styles.themeButtonTextSelected]}>全部</Text>
              </TouchableOpacity>
              {ALL_THEMES.map(theme => (
                <TouchableOpacity
                  key={theme}
                  style={[styles.themeButton, selectedTheme === theme && styles.themeButtonSelected]}
                  onPress={() => setSelectedTheme(theme)}
                >
                  <Text style={[styles.themeButtonText, selectedTheme === theme && styles.themeButtonTextSelected]}>{theme}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* 功能列表 (根据主题过滤) */}
            <FlatList data={filteredFunctionTypes} renderItem={renderTypeMenuItem} keyExtractor={item => item.type} style={styles.typeMenuList} />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 关闭按钮 */}
      <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
        <Ionicons name='close' size={24} color='white' />
      </TouchableOpacity>

      {/* 相机切换按钮 */}
      <TouchableOpacity style={styles.switchCameraButton} onPress={toggleCameraFacing}>
        <Ionicons name='sync' size={22} color='white' />
      </TouchableOpacity>

      {/* 相机控制区 - 再次尝试调整 bottom */}
      <View style={[styles.cameraControls, { bottom: insets.bottom + 50 }]}>
        {/* 闪光灯按钮 */}
        <TouchableOpacity style={styles.controlButton} onPress={toggleFlash}>
          <Ionicons name={flashMode === 'on' ? 'flash' : 'flash-off'} size={24} color='white' />
        </TouchableOpacity>

        {/* 拍照按钮 */}
        <TouchableOpacity style={styles.captureButtonContainer} onPress={takePicture}>
          <View style={styles.captureButton} />
        </TouchableOpacity>

        {/* 相册按钮 */}
        <TouchableOpacity style={styles.controlButton} onPress={pickImage}>
          <Ionicons name='images' size={24} color='white' />
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  text: {
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
    marginTop: 100,
  },
  subText: {
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
  },
  permissionButton: {
    backgroundColor: '#0080ff',
    padding: 12,
    borderRadius: 8,
    marginTop: 20,
    alignSelf: 'center',
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
  },
  camera: {
    flex: 1,
    width: '100%',
  },
  functionType: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    alignSelf: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
  },
  functionTypeText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  functionTypeIcon: {
    marginRight: 6,
  },
  functionTypeIconDown: {
    marginLeft: 8,
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 15,
    zIndex: 10,
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
  },
  switchCameraButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    right: 15,
    zIndex: 10,
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
  },
  typeMenuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  typeMenuContainer: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '75%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
    paddingBottom: 10,
  },
  typeMenuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#eaeaea',
    marginBottom: 10,
  },
  typeMenuTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
  },
  themeSelectorContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 18,
    marginBottom: 15,
  },
  themeButton: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  themeButtonSelected: {
    backgroundColor: '#007bff',
    borderColor: '#007bff',
  },
  themeButtonText: {
    fontSize: 14,
    color: '#495057',
  },
  themeButtonTextSelected: {
    color: '#ffffff',
    fontWeight: '500',
  },
  typeMenuList: {
    width: '100%',
  },
  typeMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
    position: 'relative',
  },
  typeMenuItemSelected: {
    // 移除背景色，选中效果由文字和可能的图标颜色体现
    // backgroundColor: '#f0f8ff',
  },
  typeMenuItemIcon: {
    marginRight: 15,
  },
  typeMenuItemContent: {
    flex: 1,
    paddingRight: 24,
  },
  typeMenuItemText: {
    fontSize: 16,
    color: '#343a40',
    marginBottom: 2,
  },
  typeMenuItemTextSelected: {
    fontWeight: '600',
    color: '#007bff',
  },
  typeMenuItemDescription: {
    fontSize: 12,
    color: '#6c757d',
  },
  proTag: {
    backgroundColor: '#007bff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  proTagText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  miniProTag: {
    backgroundColor: '#007bff',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 6,
    marginRight: 4,
    alignSelf: 'center',
  },
  miniProTagText: {
    color: 'white',
    fontSize: 9,
    fontWeight: 'bold',
  },
  typeMenuTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lockIcon: {
    position: 'absolute',
    right: 18,
    top: '50%',
    transform: [{ translateY: -9 }],
    color: '#6c757d',
  },
  cameraControls: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' ? 90 : 80,
    backgroundColor: 'rgba(0,0,0,0.5)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 30,
    paddingBottom: Platform.OS === 'ios' ? 15 : 10,
  },
  controlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    width: 60,
  },
  captureButtonContainer: {
    // alignSelf: 'center',
  },
  captureButton: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
})
