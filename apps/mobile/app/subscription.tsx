import React, { useEffect, useState } from 'react'
import {
  StyleSheet,
  Text,
  View,
  Button,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
  StatusBar,
  Alert,
  Platform,
  ToastAndroid,
} from 'react-native'
import { Stack, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
// 使用真实的RevenueCat
import Purchases, { CustomerInfo, PurchasesOffering, PurchasesOfferings, PurchasesPackage } from 'react-native-purchases'
// 引入订阅上下文
import { useSubscription } from './context/SubscriptionContext'

interface Entitlement {
  expirationDate: string | number | null
  [key: string]: any
}

export default function SubscriptionScreen() {
  const [offerings, setOfferings] = useState<PurchasesOfferings | null>(null)
  const [currentPackage, setCurrentPackage] = useState<PurchasesOffering | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // 使用订阅上下文
  const { purchasesReady, isSubscriber, expirationDate, checkSubscriptionStatus } = useSubscription()

  // 添加格式化日期的辅助函数
  const formatExpirationDate = (entitlement: Entitlement): string => {
    try {
      if (!entitlement || !entitlement.expirationDate) {
        return '未设置'
      }

      // 尝试多种格式解析日期
      let timestamp: number
      if (typeof entitlement.expirationDate === 'number') {
        timestamp = entitlement.expirationDate * 1000 // Unix时间戳乘以1000
      } else if (typeof entitlement.expirationDate === 'string') {
        // 尝试解析日期字符串
        timestamp = new Date(entitlement.expirationDate).getTime()
      } else {
        return '未知格式'
      }

      // 检查时间戳是否有效
      if (isNaN(timestamp) || timestamp <= 0) {
        console.log('无效的日期时间戳:', entitlement.expirationDate)
        return '日期格式异常'
      }

      return new Date(timestamp).toLocaleString('zh-CN')
    } catch (error) {
      console.error('日期格式化错误:', error, entitlement)
      return '格式化错误'
    }
  }

  useEffect(() => {
    if (!purchasesReady) {
      setIsLoading(false)
      setError('当前构建未配置订阅服务。')
      return
    }

    setError(null)
    // 加载订阅产品信息
    const loadOfferings = async () => {
      try {
        setIsLoading(true)

        // 获取产品信息
        const offerings = await Purchases.getOfferings()
        console.log('RevenueCat产品信息:', offerings)

        setOfferings(offerings)

        // 检查是否有默认套餐
        if (offerings && offerings.current) {
          setCurrentPackage(offerings.current)
        }
      } catch (e) {
        const err = e as Error
        console.error('获取订阅信息错误:', err)
        setError(err.message)
      } finally {
        setIsLoading(false)
      }
    }

    loadOfferings()
  }, [purchasesReady])

  // 处理购买
  const handlePurchase = async (pkg: PurchasesPackage) => {
    if (!purchasesReady) return
    try {
      setIsLoading(true)
      // 进行购买
      await Purchases.purchasePackage(pkg)

      // 更新订阅状态
      await checkSubscriptionStatus()

      // 显示成功消息
      if (Platform.OS === 'ios') {
        Alert.alert('购买成功', '感谢您的订阅！')
      } else {
        ToastAndroid.show('购买成功！', ToastAndroid.SHORT)
      }
    } catch (e) {
      const err = e as { userCancelled?: boolean; message?: string }
      console.log('购买失败:', err)
      if (!err.userCancelled) {
        Alert.alert('购买失败', err.message || '购买过程中发生错误')
      }
    } finally {
      setIsLoading(false)
    }
  }

  // 恢复购买
  const handleRestorePurchases = async () => {
    if (!purchasesReady) return
    try {
      setIsLoading(true)
      const restoredInfo = await Purchases.restorePurchases()

      // 更新订阅状态
      await checkSubscriptionStatus()

      // 检查是否有活跃的订阅
      const hasActiveSubscription = restoredInfo.entitlements.active && Object.keys(restoredInfo.entitlements.active).length > 0

      if (hasActiveSubscription) {
        Alert.alert('恢复成功', '您的订阅已恢复！')
      } else {
        Alert.alert('恢复失败', '没有找到可恢复的订阅')
      }
    } catch (e) {
      const err = e as Error
      console.error('恢复购买失败:', err)
      Alert.alert('恢复失败', err.message || '恢复过程中发生错误')
    } finally {
      setIsLoading(false)
    }
  }

  // 渲染包含的产品
  const renderPackages = () => {
    if (!currentPackage || !currentPackage.availablePackages || currentPackage.availablePackages.length === 0) {
      return <Text style={styles.message}>没有可用的订阅套餐</Text>
    }

    return (
      <>
        <Text style={styles.sectionTitle}>可用的订阅套餐:</Text>
        {currentPackage.availablePackages.map((pkg, index) => (
          <TouchableOpacity key={index} style={styles.packageItem} onPress={() => handlePurchase(pkg)} disabled={isLoading}>
            <View style={styles.packageInfo}>
              <Text style={styles.packageTitle}>{pkg.product.title}</Text>
              <Text style={styles.packagePrice}>{pkg.product.priceString}</Text>
              <Text style={styles.packageDescription}>{pkg.product.description}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </>
    )
  }

  // 处理返回
  const handleBack = () => {
    router.back()
  }

  // 渲染UI
  return (
    <View style={styles.container}>
      <StatusBar barStyle='dark-content' backgroundColor='#f5f5f7' />

      <SafeAreaView style={styles.safeArea}>
        {/* 标题栏 */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <Ionicons name='chevron-back' size={24} color='#333' />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>会员订阅</Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContainer}>
          {/* 顶部描述 */}
          <View style={styles.hero}>
            <View style={styles.iconCircle}>
              <Ionicons name='star' size={40} color='#2196F3' />
            </View>
            <Text style={styles.heroTitle}>升级到 AI 一拍通高级版</Text>
            <Text style={styles.heroDesc}>解锁所有功能，享受更高级的 AI 分析</Text>
          </View>

          {/* 会员特权说明 */}
          <View style={styles.featuresContainer}>
            <Text style={styles.featuresTitle}>会员特权</Text>
            <View style={styles.featureItem}>
              <Ionicons name='flash' size={24} color='#2196F3' />
              <Text style={styles.featureText}>优先处理，更快的分析速度</Text>
            </View>

            <View style={styles.featureItem}>
              <Ionicons name='options' size={24} color='#2196F3' />
              <Text style={styles.featureText}>解锁更多高级功能模式</Text>
            </View>
          </View>

          {/* 加载状态 */}
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size='large' color='#2196F3' />
              <Text style={styles.loadingText}>加载中...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>出错了: {error}</Text>
            </View>
          ) : isSubscriber ? (
            <View style={styles.subscriptionInfoContainer}>
              <Text style={styles.successText}>您已是会员！</Text>
              <Text style={styles.infoText}>{`有效期至: ${expirationDate || '未知'}`}</Text>
            </View>
          ) : (
            <View style={styles.packagesContainer}>
              {renderPackages()}
              {/* 订阅信息说明 */}
              <View
                style={{
                  backgroundColor: '#fff',
                  borderRadius: 10,
                  padding: 16,
                  marginTop: 20,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: '#e3f2fd',
                }}
              >
                <Text style={{ fontSize: 14, color: '#333', fontWeight: 'bold', marginBottom: 6 }}>订阅信息</Text>
                <Text style={{ fontSize: 13, color: '#666', lineHeight: 20 }}>
                  订阅名称：AI 一拍通会员{`\n`}
                  订阅期限：1个月（自动续订）{`\n`}
                  订阅价格：¥28/月{`\n`}
                  订阅将在到期前24小时自动续订，除非在当前周期结束前至少24小时关闭自动续订。管理订阅请前往 App Store 账户设置。
                </Text>
              </View>
            </View>
          )}

          {/* 恢复购买按钮 */}
          <TouchableOpacity style={styles.restoreButton} onPress={handleRestorePurchases} disabled={isLoading}>
            <Text style={styles.restoreText}>恢复购买</Text>
          </TouchableOpacity>
        </ScrollView>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 10 : 10,
    paddingBottom: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
    backgroundColor: '#f5f5f7',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  headerRight: {
    width: 40,
  },
  scrollContainer: {
    padding: 20,
  },
  hero: {
    alignItems: 'center',
    marginVertical: 20,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e3f2fd',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  heroDesc: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  errorContainer: {
    padding: 20,
    alignItems: 'center',
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
  },
  packagesContainer: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  packageItem: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    backgroundColor: 'white',
  },
  packageInfo: {
    alignItems: 'flex-start',
  },
  packageTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  packagePrice: {
    fontSize: 20,
    color: '#2196F3',
    fontWeight: '600',
    marginVertical: 8,
  },
  packageDescription: {
    fontSize: 14,
    color: '#666',
  },
  subscriptionInfoContainer: {
    width: '100%',
    padding: 20,
    backgroundColor: '#e3f2fd',
    borderRadius: 12,
    marginVertical: 20,
    alignItems: 'center',
  },
  successText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#333',
    marginVertical: 4,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginVertical: 20,
  },
  featuresContainer: {
    marginTop: 30,
    marginBottom: 20,
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  restoreButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 10,
  },
  restoreText: {
    fontSize: 16,
    color: '#2196F3',
  },
})
