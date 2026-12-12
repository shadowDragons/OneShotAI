import { StyleSheet, View, Text, StatusBar, SectionList, TouchableOpacity, SafeAreaView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { FEATURE_CARDS, Theme } from '@/app/constants/FunctionTypes'
import { useSubscription } from '@/app/context/SubscriptionContext'

// 按主题分组功能卡片 (移到组件外部或使用 useMemo 优化)
const groupCardsByTheme = (cards: typeof FEATURE_CARDS) => {
  return cards.reduce((acc, card) => {
    const theme = card.theme
    if (!acc[theme]) {
      acc[theme] = []
    }
    acc[theme].push(card)
    return acc
  }, {} as Record<Theme, typeof FEATURE_CARDS>)
}

const groupedCards = groupCardsByTheme(FEATURE_CARDS)

// 转换成分组列表所需的数据结构
const sections = Object.keys(groupedCards).map(theme => ({
  title: theme as Theme,
  data: groupedCards[theme as Theme],
}))

export default function HomeScreen() {
  // 获取订阅状态
  const { isSubscriber, purchasesReady } = useSubscription()
  const requiresSubscription = purchasesReady && !isSubscriber

  // 处理功能选择
  const handleSelectFunction = (functionType: string) => {
    router.push({
      pathname: '/(tabs)/camera',
      params: { functionType },
    })
  }

  // 渲染每个功能卡片
  const renderFeatureCard = ({ item }: { item: (typeof FEATURE_CARDS)[0] }) => (
    <TouchableOpacity style={styles.featureCard} onPress={() => handleSelectFunction(item.type)}>
      <View style={[styles.featureIcon, { backgroundColor: item.bgColor }]}>
        <Ionicons name={item.icon} size={24} color={item.color} />
      </View>
      <View style={styles.featureContent}>
        <View style={styles.titleRow}>
          <Text style={styles.featureTitle}>{item.type}</Text>
          {item.isPro && (
            <View style={styles.proTag}>
              <Text style={styles.proTagText}>会员</Text>
            </View>
          )}
        </View>
        <Text style={styles.featureDesc}>{item.description}</Text>
        {item.isPro && requiresSubscription && (
          <View style={styles.lockIconContainer}>
            <Ionicons name='lock-closed' size={18} color='#0080ff' />
          </View>
        )}
      </View>
    </TouchableOpacity>
  )

  // 渲染 Section 标题
  const renderSectionHeader = ({ section: { title } }: { section: { title: Theme } }) => <Text style={styles.sectionHeader}>{title}</Text>

  return (
    <View style={styles.container}>
      {/* 状态栏 */}
      <StatusBar barStyle='light-content' backgroundColor='#000000' />

      {/* 内容区域 - 使用 SectionList 替换 ScrollView 和 .map */}
      <SafeAreaView style={styles.safeArea}>
        <SectionList
          sections={sections} // 使用分组后的数据
          keyExtractor={(item, index) => item.type + index}
          renderItem={renderFeatureCard} // 使用封装的卡片渲染函数
          renderSectionHeader={renderSectionHeader} // 使用分区标题渲染函数
          ListHeaderComponent={
            // 保留原有的列表头部
            <View style={styles.header}>
              <Text style={styles.subtitle}>请选择你需要的功能</Text>
            </View>
          }
          contentContainerStyle={styles.listContentContainer} // 应用内边距等样式
          stickySectionHeadersEnabled={false} // 可选：是否固定分区标题
        />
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
  // content 样式不再直接需要，由 SectionList 的 contentContainerStyle 替代或调整
  listContentContainer: {
    paddingHorizontal: 16, // 保留水平内边距
    paddingBottom: 16, // 添加底部内边距
  },
  header: {
    paddingTop: 16,
    paddingBottom: 8,
    // 移除 paddingHorizontal，由 listContentContainer 控制
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
    marginBottom: 16,
  },
  sectionHeader: {
    // 新增分区标题样式
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
    // marginLeft: 16, // 可选：如果 listContentContainer 没有水平内边距
  },
  featureCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    position: 'relative',
  },
  featureIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  featureDesc: {
    fontSize: 14,
    color: '#666',
    paddingRight: 20, // 为锁图标留出空间
  },
  proTag: {
    backgroundColor: '#0080ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  proTagText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  lockIconContainer: {
    position: 'absolute',
    right: 0,
    top: 0,
  },
})
