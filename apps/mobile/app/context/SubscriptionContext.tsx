import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react'
import Purchases from 'react-native-purchases'

// 定义上下文的类型
interface SubscriptionContextType {
  purchasesReady: boolean
  isSubscriber: boolean
  expirationDate: string | null
  isLoading: boolean
  checkSubscriptionStatus: () => Promise<void>
  restorePurchases: () => Promise<boolean>
}

// 创建上下文
const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined)

// 提供者组件
export function SubscriptionProvider({ children, purchasesReady }: { children: ReactNode; purchasesReady: boolean }) {
  const [isSubscriber, setIsSubscriber] = useState(false)
  const [expirationDate, setExpirationDate] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // 格式化过期日期
  const formatExpirationDate = (timestamp: string | number | null): string => {
    try {
      if (!timestamp) return '未知'

      let time: number
      if (typeof timestamp === 'number') {
        time = timestamp * 1000 // 将秒转为毫秒
      } else {
        time = new Date(timestamp).getTime()
      }

      if (isNaN(time) || time <= 0) return '日期格式错误'

      return new Date(time).toLocaleString('zh-CN')
    } catch (e) {
      console.error('日期格式化错误:', e)
      return '未知'
    }
  }

  // 检查订阅状态
  const checkSubscriptionStatus = async () => {
    if (!purchasesReady) return
    try {
      setIsLoading(true)
      // 从RevenueCat获取用户信息
      const customerInfo = await Purchases.getCustomerInfo()

      // 检查是否有激活的订阅
      const activeSubscriptions = customerInfo?.entitlements?.active || {}
      const hasActiveSubscription = Object.keys(activeSubscriptions).length > 0

      setIsSubscriber(hasActiveSubscription)

      // 如果有激活的订阅，获取过期时间
      if (hasActiveSubscription) {
        const entitlementId = Object.keys(activeSubscriptions)[0]
        const expDate = activeSubscriptions[entitlementId]?.expirationDate
        setExpirationDate(expDate ? formatExpirationDate(expDate) : null)
      } else {
        setExpirationDate(null)
      }
    } catch (error) {
      console.error('获取订阅状态失败:', error)
      setIsSubscriber(false)
      setExpirationDate(null)
    } finally {
      setIsLoading(false)
    }
  }

  // 恢复购买
  const restorePurchases = async (): Promise<boolean> => {
    if (!purchasesReady) return false
    try {
      setIsLoading(true)
      const customerInfo = await Purchases.restorePurchases()

      // 检查是否有活跃的订阅
      const hasActiveSubscription = customerInfo.entitlements.active && Object.keys(customerInfo.entitlements.active).length > 0

      setIsSubscriber(hasActiveSubscription)

      // 如果有激活的订阅，获取过期时间
      if (hasActiveSubscription) {
        const entitlementId = Object.keys(customerInfo.entitlements.active)[0]
        const expDate = customerInfo.entitlements.active[entitlementId]?.expirationDate
        setExpirationDate(expDate ? formatExpirationDate(expDate) : null)
      } else {
        setExpirationDate(null)
      }

      return hasActiveSubscription
    } catch (error) {
      console.error('恢复购买失败:', error)
      return false
    } finally {
      setIsLoading(false)
    }
  }

  // 初始化时检查订阅状态
  useEffect(() => {
    if (!purchasesReady) return

    checkSubscriptionStatus()
    const refreshStatus = () => {
      checkSubscriptionStatus()
    }
    Purchases.addCustomerInfoUpdateListener(refreshStatus)
    return () => {
      Purchases.removeCustomerInfoUpdateListener(refreshStatus)
    }
  }, [purchasesReady])

  return (
    <SubscriptionContext.Provider
      value={{
        purchasesReady,
        isSubscriber,
        expirationDate,
        isLoading,
        checkSubscriptionStatus,
        restorePurchases,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  )
}

// 自定义钩子用于访问上下文
export function useSubscription() {
  const context = useContext(SubscriptionContext)
  if (context === undefined) {
    throw new Error('useSubscription must be used within a SubscriptionProvider')
  }
  return context
}
