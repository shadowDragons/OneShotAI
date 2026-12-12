import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, ScrollView, StatusBar, Switch, TextInput, Alert, ActivityIndicator, Linking } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Stack, router } from 'expo-router'
import { useState, useEffect } from 'react'
// 使用订阅上下文
import { useSubscription } from '../context/SubscriptionContext'
import { clearGatewayToken, getGatewayToken, getGatewayURL, saveGatewayToken } from '../utils/gatewayAccess'

export default function SettingsScreen() {
  const { isSubscriber, expirationDate, isLoading, restorePurchases } = useSubscription()

  const gatewayURL = getGatewayURL()
  const [gatewayToken, setGatewayToken] = useState('')
  const [gatewayConfigured, setGatewayConfigured] = useState(false)
  const [updatingGateway, setUpdatingGateway] = useState(false)

  useEffect(() => {
    if (!gatewayURL) return
    getGatewayToken(gatewayURL).then(token => setGatewayConfigured(!!token)).catch(() => {})
  }, [gatewayURL])

  const updateGatewayAccess = async (remove = false) => {
    if (!gatewayURL || updatingGateway) return

    const token = gatewayToken.trim()
    if (!remove && !/^[A-Za-z0-9_-]{43}$/.test(token)) {
      Alert.alert('令牌格式有误', '请输入管理员发放的 43 字符令牌。')
      return
    }

    setUpdatingGateway(true)
    try {
      if (remove) await clearGatewayToken()
      else await saveGatewayToken(gatewayURL, token)
      setGatewayToken('')
      setGatewayConfigured(!remove)
    } catch {
      Alert.alert('无法更新令牌', '请在 iOS 或 Android 应用中重试。')
    } finally {
      setUpdatingGateway(false)
    }
  }

  // 处理订阅点击
  const handleSubscribePress = () => {
    router.push('/subscription' as any)
  }

  // 处理恢复购买
  const handleRestorePurchases = async () => {
    try {
      const hasSubscription = await restorePurchases()

      if (hasSubscription) {
        Alert.alert('成功', '您的订阅已恢复')
      } else {
        Alert.alert('提示', '未找到可恢复的订阅')
      }
    } catch (error) {
      console.error('恢复购买失败:', error)
      Alert.alert('错误', '恢复购买失败')
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle='dark-content' backgroundColor='#f5f5f7' />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>设置</Text>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size='large' color='#2196F3' />
            <Text style={styles.loadingText}>加载中...</Text>
          </View>
        ) : (
          <ScrollView style={styles.scrollView}>
            {/* 账户区域 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>账户</Text>

              {/* 订阅项 */}
              <TouchableOpacity style={styles.settingItem} onPress={handleSubscribePress}>
                <View style={styles.settingLeft}>
                  <View style={[styles.iconContainer, { backgroundColor: '#e3f2fd' }]}>
                    <Ionicons name='star' size={20} color='#2196F3' />
                  </View>
                  <View>
                    <Text style={styles.itemTitle}>会员订阅</Text>
                    <Text style={styles.itemDesc}>{isSubscriber ? `有效期至: ${expirationDate || '未知'}` : '解锁高级功能，享受无限使用'}</Text>
                  </View>
                </View>
                <View style={styles.settingRight}>
                  {isSubscriber ? (
                    <View style={styles.subscriptionBadge}>
                      <Text style={styles.subscriptionBadgeText}>已订阅</Text>
                    </View>
                  ) : (
                    <Ionicons name='chevron-forward' size={20} color='#999' />
                  )}
                </View>
              </TouchableOpacity>

              {/* 恢复购买选项 */}
              <TouchableOpacity style={styles.settingItem} onPress={handleRestorePurchases}>
                <View style={styles.settingLeft}>
                  <View style={[styles.iconContainer, { backgroundColor: '#e8f5e9' }]}>
                    <Ionicons name='refresh' size={20} color='#4CAF50' />
                  </View>
                  <Text style={styles.itemTitle}>恢复购买</Text>
                </View>
                <View style={styles.settingRight}>
                  <Ionicons name='chevron-forward' size={20} color='#999' />
                </View>
              </TouchableOpacity>
            </View>

            {gatewayURL && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>AI 网关</Text>
                <Text style={styles.itemDesc}>{gatewayConfigured ? '已保存令牌' : '请输入管理员发放的访问令牌'}</Text>
                <TextInput
                  style={styles.tokenInput}
                  accessibilityLabel='AI 网关令牌'
                  placeholder='访问令牌'
                  value={gatewayToken}
                  onChangeText={setGatewayToken}
                  secureTextEntry
                  autoCapitalize='none'
                  autoCorrect={false}
                  editable={!updatingGateway}
                />
                <TouchableOpacity style={styles.settingItem} onPress={() => updateGatewayAccess()} disabled={updatingGateway || !gatewayToken.trim()}>
                  <Text style={styles.itemTitle}>保存令牌</Text>
                </TouchableOpacity>
                {gatewayConfigured && (
                  <TouchableOpacity style={styles.settingItem} onPress={() => updateGatewayAccess(true)} disabled={updatingGateway}>
                    <Text style={styles.itemTitle}>清除设备上的令牌</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* 通用设置区域 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>通用</Text>

              {/* 其他设置项可以在这里添加 */}
              <View style={styles.settingItem}>
                <View style={styles.settingLeft}>
                  <View style={[styles.iconContainer, { backgroundColor: '#ffebee' }]}>
                    <Ionicons name='notifications' size={20} color='#ff5252' />
                  </View>
                  <Text style={styles.itemTitle}>通知</Text>
                </View>
                <Switch value={false} onValueChange={() => {}} />
              </View>
            </View>

            {/* 关于区域 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>关于</Text>

              <TouchableOpacity style={styles.settingItem} onPress={() => Alert.alert('版本信息', 'AI 一拍通 v1.0.0')}>
                <View style={styles.settingLeft}>
                  <View style={[styles.iconContainer, { backgroundColor: '#e6f5e6' }]}>
                    <Ionicons name='information-circle' size={20} color='#4CAF50' />
                  </View>
                  <Text style={styles.itemTitle}>版本信息</Text>
                </View>
                <View style={styles.settingRight}>
                  <Text style={styles.versionText}>v1.0.0</Text>
                  <Ionicons name='chevron-forward' size={20} color='#999' />
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.settingItem} onPress={() => Linking.openURL('https://www.apple.com/legal/internet-services/itunes/dev/stdeula/')}>
                <View style={styles.settingLeft}>
                  <View style={[styles.iconContainer, { backgroundColor: '#f3e5f5' }]}>
                    <Ionicons name='document-text' size={20} color='#8e24aa' />
                  </View>
                  <Text style={styles.itemTitle}>使用条款（EULA）</Text>
                </View>
                <View style={styles.settingRight}>
                  <Ionicons name='chevron-forward' size={20} color='#999' />
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.settingItem} onPress={() => Linking.openURL('https://oneshotai.tool.vin/privacy-policy')}>
                <View style={styles.settingLeft}>
                  <View style={[styles.iconContainer, { backgroundColor: '#e1f5fe' }]}>
                    <Ionicons name='shield-checkmark' size={20} color='#039be5' />
                  </View>
                  <Text style={styles.itemTitle}>隐私政策</Text>
                </View>
                <View style={styles.settingRight}>
                  <Ionicons name='chevron-forward' size={20} color='#999' />
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f7',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: '#333',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 10,
  },
  tokenInput: {
    backgroundColor: 'white',
    borderRadius: 8,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#333',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    marginBottom: 8,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemTitle: {
    fontSize: 16,
    color: '#333',
  },
  itemDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  versionText: {
    fontSize: 14,
    color: '#999',
    marginRight: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#666',
    fontSize: 16,
  },
  subscriptionBadge: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  subscriptionBadgeText: {
    color: '#2196F3',
    fontSize: 12,
    fontWeight: '500',
  },
})
