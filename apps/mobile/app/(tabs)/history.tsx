import React, { useState, useEffect, useCallback } from 'react'
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Alert,
  ScrollView,
  TextInput,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useColorScheme } from '@/hooks/useColorScheme'
import { Colors } from '@/app/constants/colors/Colors'
import { useSQLiteContext } from 'expo-sqlite'
import { getSessionsAsync, SessionEntity, getSessionByIdAsync, deleteSessionAsync } from '@/app/utils/db'
import { Category, standardizeCategory, FUNCTION_TYPES, FEATURE_CARDS } from '@/app/constants/FunctionTypes'
import { router } from 'expo-router'
import { deleteImageFile } from '@/app/utils/imageUtils'

// Category filter options - 使用集中配置
const CATEGORIES = FUNCTION_TYPES.filter(item => item.generationType === 'text').map(item => item.type)
const FILTER_OPTIONS: ('全部' | string)[] = ['全部', ...CATEGORIES]

interface TypeStyle {
  icon: keyof typeof Ionicons.glyphMap
  bgColor: string
  color: string
}

// Session type icon mapping
const getSessionTypeIcon = (type: SessionEntity['type']): TypeStyle => {
  // 根据会话类型查找匹配的功能类型
  const matchingType = FUNCTION_TYPES.find(item => item.sessionType === type)

  if (matchingType) {
    return {
      icon: matchingType.icon,
      bgColor: FEATURE_CARDS.find(f => f.type === matchingType.type)?.bgColor || '#f5f5f5',
      color: matchingType.color,
    }
  }

  // 默认样式
  return { icon: 'help', bgColor: '#f5f5f5', color: '#757575' }
}

interface SessionCardProps {
  session: SessionEntity
  onPress: () => void
  onDelete: () => void
}

// SessionCard component
const SessionCard = ({ session, onPress, onDelete }: SessionCardProps) => {
  const typeStyle = getSessionTypeIcon(session.type)
  const fullCategoryName = standardizeCategory(session.category)

  return (
    <TouchableOpacity style={styles.sessionCard} onPress={onPress}>
      <View style={styles.sessionHeader}>
        <View style={[styles.sessionTypeIcon, { backgroundColor: typeStyle.bgColor }]}>
          <Ionicons name={typeStyle.icon} size={22} color={typeStyle.color} />
        </View>
        <View style={styles.sessionInfo}>
          <Text style={styles.sessionTitle}>{session.title}</Text>
          <Text style={styles.sessionDate}>{session.date}</Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={e => {
            e.stopPropagation()
            onDelete()
          }}
        >
          <Ionicons name='trash-outline' size={20} color='#ff3b30' />
        </TouchableOpacity>
        <Ionicons name='chevron-forward' size={16} color='#c7c7cc' />
      </View>
      <View style={styles.sessionContent}>
        {session.imageUrl || session.imageData ? (
          <Image source={{ uri: session.imageUrl || session.imageData }} style={styles.sessionThumbnail} />
        ) : (
          <View style={[styles.sessionThumbnail, styles.placeholderThumbnail]}>
            <Ionicons name='image' size={24} color='#999' />
          </View>
        )}
        <View style={styles.sessionDetails}>
          <Text style={styles.sessionCategoryLabel}>{fullCategoryName}</Text>
          <Text numberOfLines={3} style={styles.sessionMessages}>
            {session.preview}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  )
}

// Empty state component
const EmptyState = () => (
  <View style={styles.emptyState}>
    <Ionicons name='time' size={64} color='#c7c7cc' style={styles.emptyIcon} />
    <Text style={styles.emptyTitle}>暂无历史记录</Text>
    <Text style={styles.emptyDescription}>你的对话记录将会显示在这里</Text>
  </View>
)

// Loading component
const LoadingState = () => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size='large' color='#007aff' />
    <Text style={styles.loadingText}>加载中...</Text>
  </View>
)

export default function HistoryScreen() {
  const [selectedFilter, setSelectedFilter] = useState<'全部' | Category>('全部')
  const [sessions, setSessions] = useState<SessionEntity[]>([])
  const [loading, setLoading] = useState(true)
  const [isSearchActive, setIsSearchActive] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filteredSessions, setFilteredSessions] = useState<SessionEntity[]>([])
  const colorScheme = useColorScheme()
  const colors = Colors[colorScheme || 'light']
  const db = useSQLiteContext()

  // Load sessions from database
  const loadSessions = useCallback(async () => {
    try {
      setLoading(true)
      const category = selectedFilter === '全部' ? undefined : selectedFilter
      const data = await getSessionsAsync(db, category)
      setSessions(data)
      setFilteredSessions(data)
    } catch (error) {
      console.error('Error loading sessions:', error)
    } finally {
      setLoading(false)
    }
  }, [db, selectedFilter])

  // Load sessions on mount and when filter changes
  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  // 搜索功能实现
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredSessions(sessions)
      return
    }

    const lowercaseQuery = searchQuery.toLowerCase()
    const results = sessions.filter(session => session.title.toLowerCase().includes(lowercaseQuery) || session.preview.toLowerCase().includes(lowercaseQuery))
    setFilteredSessions(results)
  }, [searchQuery, sessions])

  // 切换搜索模式
  const toggleSearch = () => {
    setIsSearchActive(!isSearchActive)
    if (isSearchActive) {
      setSearchQuery('')
    }
  }

  // 处理搜索输入
  const handleSearchInput = (text: string) => {
    setSearchQuery(text)
  }

  const handleFilterChange = (filter: '全部' | string) => {
    // If it's a full name, convert it back to category for database filtering
    if (filter !== '全部' && !CATEGORIES.includes(filter as Category)) {
      // Find the matching category
      const category = CATEGORIES.find(cat => standardizeCategory(cat) === filter)
      if (category) {
        setSelectedFilter(category)
        return
      }
    }
    setSelectedFilter(filter as any)
  }

  const handleSessionPress = (sessionId: number) => {
    // Load the session details and navigate to the chat screen
    getSessionByIdAsync(db, sessionId)
      .then(session => {
        if (session) {
          // Convert category to full function type name
          const fullFunctionType = standardizeCategory(session.category)

          // Navigate to chat screen with the session data
          router.push({
            pathname: '/chat',
            params: {
              uri: session.imageUrl || '',
              functionType: fullFunctionType,
              sessionId: session.id.toString(),
              fromHistory: 'true',
            },
          })
        }
      })
      .catch(error => {
        console.error('Error loading session:', error)
      })
  }

  const handleNewSession = () => {
    router.push('/camera')
  }

  // Delete a session
  const handleDeleteSession = async (sessionId: number, imageUrl: string) => {
    Alert.alert(
      '删除会话',
      '确定要删除这个会话吗？此操作不可恢复。',
      [
        {
          text: '取消',
          style: 'cancel',
        },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              // Delete the session from database
              await deleteSessionAsync(db, sessionId)

              // Delete the associated image file using our utility function
              if (imageUrl) {
                const deleted = await deleteImageFile(imageUrl)
                if (deleted) {
                  console.log(`Successfully deleted image: ${imageUrl}`)
                }
              }

              // Refresh the sessions list
              loadSessions()
            } catch (error) {
              console.error('Error deleting session:', error)
              Alert.alert('错误', '删除会话失败，请重试')
            }
          },
        },
      ],
      { cancelable: true }
    )
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colorScheme === 'dark' ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={styles.header}>
        {isSearchActive ? (
          <View style={styles.searchContainer}>
            <Ionicons name='search' size={20} color='#999' style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder='搜索历史记录...'
              placeholderTextColor='#999'
              value={searchQuery}
              onChangeText={handleSearchInput}
              autoFocus
            />
            <TouchableOpacity onPress={toggleSearch}>
              <Text style={styles.cancelButton}>取消</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={[styles.pageTitle, { color: colors.text }]}>历史记录</Text>
            <TouchableOpacity style={styles.actionButton} onPress={toggleSearch}>
              <Ionicons name='search' size={22} color={colors.icon} />
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Filter tabs, only show when not searching */}
      {!isSearchActive && (
        <View style={styles.segmentedControlContainer}>
          <View style={styles.filterContainer}>
            {/* 固定的"全部"选项 */}
            <TouchableOpacity
              style={[
                styles.fixedSegment,
                selectedFilter === '全部' && styles.activeSegment,
                selectedFilter === '全部' && { backgroundColor: colors.background },
              ]}
              onPress={() => handleFilterChange('全部')}
            >
              <Text
                style={[styles.segmentText, selectedFilter === '全部' && styles.activeSegmentText, { color: selectedFilter === '全部' ? colors.text : '#666' }]}
              >
                全部
              </Text>
            </TouchableOpacity>

            {/* 可滚动的其他选项 */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.segmentedControl} decelerationRate='fast'>
              {CATEGORIES.map((option, index) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.segment,
                    selectedFilter === option && styles.activeSegment,
                    selectedFilter === option && { backgroundColor: colors.background },
                    index === CATEGORIES.length - 1 && { marginRight: 0 },
                  ]}
                  onPress={() => handleFilterChange(option as Category)}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      selectedFilter === option && styles.activeSegmentText,
                      { color: selectedFilter === option ? colors.text : '#666' },
                    ]}
                  >
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      )}

      {/* Content area */}
      {loading ? (
        <LoadingState />
      ) : filteredSessions.length > 0 ? (
        <FlatList
          data={filteredSessions}
          keyExtractor={item => item.id.toString()}
          renderItem={({ item }) => (
            <SessionCard session={item} onPress={() => handleSessionPress(item.id)} onDelete={() => handleDeleteSession(item.id, item.imageUrl || '')} />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <EmptyState />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f7',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedControlContainer: {
    marginHorizontal: 16,
    marginBottom: 20,
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
    padding: 2,
    overflow: 'hidden',
  },
  fixedSegment: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    minWidth: 60,
    marginRight: 4,
  },
  activeSegment: {
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  activeSegmentText: {
    color: '#333',
  },
  segmentedControl: {
    flexDirection: 'row',
    padding: 2,
    flex: 1,
  },
  segment: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderRadius: 6,
    marginRight: 4,
    minWidth: 70,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  sessionCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  sessionHeader: {
    flexDirection: 'row',
    padding: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sessionTypeIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  sessionDate: {
    fontSize: 12,
    color: '#8e8e93',
  },
  sessionContent: {
    padding: 16,
    flexDirection: 'row',
  },
  sessionThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 6,
    marginRight: 12,
    backgroundColor: '#f0f0f0',
  },
  placeholderThumbnail: {
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionDetails: {
    flex: 1,
  },
  sessionCategoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007aff',
    marginBottom: 4,
  },
  sessionMessages: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIcon: {
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#8e8e93',
    marginBottom: 24,
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  deleteButton: {
    padding: 8,
    marginRight: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    padding: 8,
    fontSize: 16,
    color: '#333',
  },
  cancelButton: {
    padding: 8,
    color: '#007aff',
    fontWeight: '500',
  },
})
