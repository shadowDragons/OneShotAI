import React, { useState, useRef, useEffect } from 'react'
import {
  StyleSheet,
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Keyboard,
  SafeAreaView,
  Alert,
  ToastAndroid,
} from 'react-native'
import { useLocalSearchParams, Stack, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAI } from './context/AIContext'
import { useSQLiteContext } from 'expo-sqlite'
import { getSessionByIdAsync, saveChatSessionAsync } from './utils/db'
import { standardizeCategory, MessageType } from './constants/FunctionTypes'
import Markdown from 'react-native-markdown-display'
import * as Clipboard from 'expo-clipboard'

import { generatedImageURL, savedPhoto, selectedPhoto } from './utils/imageUtils'
import { getFunctionTypeConfig } from './constants/FunctionTypes'

export default function ChatScreen() {
  const { photoId, functionType: requestedType, sessionId } = useLocalSearchParams<{
    photoId?: string
    functionType?: string
    sessionId?: string
  }>()
  const fromHistory = typeof sessionId === 'string' && /^[1-9]\d*$/.test(sessionId)
  const parsedSessionId = fromHistory ? Number(sessionId) : undefined
  const initialSessionId = Number.isSafeInteger(parsedSessionId) ? parsedSessionId : undefined
  const [sessionPhoto, setSessionPhoto] = useState<string>()
  const [sessionType, setSessionType] = useState<string>()
  const uri = fromHistory ? sessionPhoto : selectedPhoto(photoId)
  const functionType = sessionType ?? getFunctionTypeConfig(typeof requestedType === 'string' ? requestedType : '').type
  const { messages, addMessage, isLoading, generateResponse, clearMessages, setMessages, processImage } = useAI()
  const [inputText, setInputText] = useState('')
  const scrollViewRef = useRef<ScrollView>(null)
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const db = useSQLiteContext()
  const currentSessionId = useRef(initialSessionId)
  const initialized = useRef(false)
  const sending = useRef(false)
  const [copyingMessageId, setCopyingMessageId] = useState<string | null>(null)
  const [isProcessingImage, setIsProcessingImage] = useState(false)
  const [processingError, setProcessingError] = useState<string | null>(null)
  const [canSend, setCanSend] = useState(false)

  const scrollToBottom = () => {
    scrollViewRef.current?.scrollToEnd({ animated: true })
  }

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    clearMessages()

    if (initialSessionId) {
      setIsProcessingImage(true)
      getSessionByIdAsync(db, initialSessionId)
        .then(session => {
          if (!session) {
            setProcessingError('未找到会话')
            return
          }
          setSessionPhoto(savedPhoto(session.imageUrl))
          setSessionType(session.category)
          if (session.conversation) {
            const history: MessageType[] = JSON.parse(session.conversation)
            setMessages(history.map(message => ({
              ...message,
              timestamp: new Date(message.timestamp),
              imageUrl: savedPhoto(message.imageUrl),
            })))
          }
          setCanSend(true)
        })
        .catch(() => setProcessingError('无法读取会话'))
        .finally(() => setIsProcessingImage(false))
      return
    }

    if (uri) {
      setIsProcessingImage(true)
      processImage(uri, functionType)
        .then(result => {
          addMessage(result, 'assistant')
          setCanSend(true)
        })
        .catch(() => setProcessingError('图片处理失败，请重新选择照片或稍后重试。'))
        .finally(() => setIsProcessingImage(false))
    } else {
      setProcessingError('请从相机或历史记录打开会话。')
    }
  }, [initialSessionId, uri, functionType])

  const saveSession = async (conversation: MessageType[]) => {
    const sessionId = currentSessionId.current
    if (sessionId) {
      const latestAnswer = [...conversation].reverse().find(message => message.role === 'assistant')
      await db.runAsync(
        'UPDATE sessions SET conversation = ?, preview = ? WHERE id = ?',
        JSON.stringify(conversation),
        latestAnswer?.content.slice(0, 100) ?? '',
        sessionId
      )
    } else {
      currentSessionId.current = await saveChatSessionAsync(db, conversation, uri ?? '', functionType)
    }
  }

  const handleBack = () => {
    router.replace('/(tabs)')
  }

  const handleSendMessage = async () => {
    const prompt = inputText.trim()
    if (!prompt || !canSend || sending.current || isProcessingImage) return

    sending.current = true
    setProcessingError(null)
    setInputText('')
    try {
      const response = await generateResponse(prompt, functionType, uri)
      const userMessage = addMessage(prompt, 'user')
      const assistantMessage = addMessage(response, 'assistant')
      try {
        await saveSession([...messages, userMessage, assistantMessage])
      } catch {
        setProcessingError('本次回复未能保存到历史记录。')
      }
    } catch {
      setInputText(prompt)
      setProcessingError('发送失败，请稍后重试。')
    } finally {
      sending.current = false
    }
  }

  // 当消息更新时滚动到底部
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(scrollToBottom, 100)
    }
  }, [messages])

  // 格式化时间
  const formatTime = (date: Date | string) => {
    // 处理可能是字符串的日期
    const dateObj = date instanceof Date ? date : new Date(date)
    // 确保是有效的日期
    if (isNaN(dateObj.getTime())) {
      return '00:00' // 返回默认时间，如果日期无效
    }
    return `${dateObj.getHours()}:${dateObj.getMinutes().toString().padStart(2, '0')}`
  }

  // Add keyboard listeners
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', event => {
      setKeyboardVisible(true)
      scrollToBottom()
    })
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false)
    })

    return () => {
      keyboardDidShowListener.remove()
      keyboardDidHideListener.remove()
    }
  }, [])

    // 判断是否为Markdown格式
  const isMarkdown = (text: string): boolean => {
    // 检查常见的Markdown标记
    const markdownPatterns = [
      /^#{1,6}\s+.+/m, // 标题
      /\*\*.+\*\*/m, // 粗体
      /\*.+\*/m, // 斜体
      /~~.+~~/m, // 删除线
      /`[^`]+`/m, // 内联代码
      /^```[\s\S]+```$/m, // 代码块
      /^\s*[-*+]\s+/m, // 无序列表
      /^\s*\d+\.\s+/m, // 有序列表
      /^\s*>\s+/m, // 引用
      /!\[.+\]\(.+\)/m, // 图片
      /\[.+\]\(.+\)/m, // 链接
      /^\s*\|.+\|.+\|/m, // 表格
      /^---+$/m, // 水平线
    ]

    return markdownPatterns.some(pattern => pattern.test(text))
  }

  // 渲染头部
  const renderHeader = () => {
    // 使用standardizeCategory直接转换
    const displayTitle = standardizeCategory(functionType)

    return (
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Ionicons name='chevron-back' size={24} color='#007aff' />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>{displayTitle}</Text>
        </View>
        <View style={styles.headerRight} />
      </View>
    )
  }

  // 保留这个复制到剪贴板的函数
  const handleCopyToClipboard = async (text: string, messageId: string) => {
    setCopyingMessageId(messageId)
    try {
      await Clipboard.setStringAsync(text)

      // Show feedback based on platform
      if (Platform.OS === 'android') {
        ToastAndroid.show('已复制到剪贴板', ToastAndroid.SHORT)
      } else if (Platform.OS === 'ios') {
        Alert.alert('已复制', '内容已复制到剪贴板', [{ text: '确定', style: 'default' }], { cancelable: true })
      }

      // Visual feedback through icon change
      setTimeout(() => setCopyingMessageId(null), 1500)
    } catch (error) {
      console.error('Failed to copy text:', error)
      setCopyingMessageId(null)
    }
  }

  // 定义Markdown样式
  const markdownStyles: Record<string, any> = {
    body: { color: '#333', fontSize: 16, lineHeight: 22 },
    heading1: { fontSize: 22, marginVertical: 10, color: '#333' },
    heading2: { fontSize: 20, marginVertical: 8, color: '#333' },
    heading3: { fontSize: 18, marginVertical: 6, color: '#333' },
    heading4: { fontSize: 16, marginVertical: 4, color: '#333' },
    heading5: { fontSize: 14, marginVertical: 2, color: '#333' },
    heading6: { fontSize: 12, marginVertical: 1, color: '#333' },
    hr: { backgroundColor: '#cccccc', height: 1, marginVertical: 8 },
    blockquote: {
      backgroundColor: '#f0f0f0',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderLeftWidth: 4,
      borderLeftColor: '#cccccc',
      marginVertical: 5,
    },
    code_block: {
      backgroundColor: '#f5f5f5',
      padding: 10,
      borderRadius: 4,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
      fontSize: 14,
    },
    code_inline: {
      backgroundColor: '#f5f5f5',
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: 4,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
      fontSize: 14,
    },
    bullet_list: { marginVertical: 5 },
    ordered_list: { marginVertical: 5 },
    list_item: { marginVertical: 3 },
    strong: { fontWeight: 'bold' as 'bold' },
    em: { fontStyle: 'italic' as 'italic' },
    link: { color: '#007aff', textDecorationLine: 'underline' },
    image: { width: '100%', height: 200, resizeMode: 'contain' as 'contain', marginVertical: 10 },
    table: { borderWidth: 1, borderColor: '#cccccc', marginVertical: 10 },
    thead: { backgroundColor: '#f0f0f0' },
    tr: { borderBottomWidth: 1, borderColor: '#cccccc' },
    th: { padding: 8, textAlign: 'center' as 'center' },
    td: { padding: 8 },
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <SafeAreaView style={{ flex: 1, backgroundColor: 'white' }}>
        {/* 状态栏 */}
        <StatusBar barStyle='dark-content' backgroundColor='white' />

        {/* 顶部导航栏 */}
        {renderHeader()}

        <View style={styles.container}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
          >
            <ScrollView
              ref={scrollViewRef}
              style={styles.content}
              contentContainerStyle={[styles.contentContainer, { paddingBottom: messages.length > 0 || isProcessingImage || processingError ? 100 : 20 }]}
              keyboardShouldPersistTaps='handled'
              onContentSizeChange={scrollToBottom}
            >
              {/* 照片预览 */}
              <View style={styles.photoSection}>
                <View style={styles.photoContainer}>
                  {uri ? <Image source={{ uri }} style={styles.photoPreview} /> : <View style={styles.photoPlaceholder} />}
                </View>
                <Text style={styles.photoLabel}>{functionType ? standardizeCategory(functionType) : '照片分析'}</Text>
              </View>

              {/* 分割线 - 仅在有消息或正在处理时显示 */}
              {(messages.length > 0 || isProcessingImage || processingError) && (
                <View style={styles.divider}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>AI 回答</Text>
                  <View style={styles.dividerLine} />
                </View>
              )}

              {/* 初始图片处理状态 */}
              {isProcessingImage && (
                <View style={styles.processingContainer}>
                  <ActivityIndicator size='large' color='#007aff' />
                  <Text style={styles.processingText}>正在分析图片...</Text>
                </View>
              )}

              {/* 初始图片处理错误 */}
              {processingError && !isProcessingImage && (
                <View style={styles.errorContainer}>
                  <Ionicons name='warning-outline' size={24} color='#d32f2f' />
                  <Text style={styles.errorText}>{processingError}</Text>
                </View>
              )}

              {/* 对话消息 */}
              {!isProcessingImage &&
                messages.map(message => (
                  <View key={message.id} style={[styles.message, message.role === 'user' ? styles.messageUser : styles.messageAI]}>
                    <View style={[styles.messageBubble, message.role === 'user' ? styles.messageBubbleUser : styles.messageBubbleAI]}>
                      {message.role === 'user' ? (
                        <Text style={[styles.messageText, styles.messageTextUser]}>{message.content}</Text>
                      ) : message.role === 'assistant' && functionType === '英语单词' && generatedImageURL(message.content) ? (
                        <View style={styles.imageContentContainer}>
                          <Image
                            source={{ uri: generatedImageURL(message.content) }}
                            style={styles.generatedImage}
                          />
                        </View>
                      ) : isMarkdown(message.content) ? (
                        <View style={styles.markdownContainer}>
                          <Markdown style={markdownStyles} rules={{ image: () => null }} onLinkPress={() => false}>{message.content}</Markdown>
                        </View>
                      ) : (
                        <Text style={[styles.messageText, styles.messageTextAI]}>{message.content}</Text>
                      )}

                      {message.role === 'assistant' && (
                        <TouchableOpacity style={styles.copyButton} onPress={() => handleCopyToClipboard(message.content, message.id)}>
                          <Ionicons
                            name={copyingMessageId === message.id ? 'checkmark' : 'copy-outline'}
                            size={18}
                            color={copyingMessageId === message.id ? '#4CD964' : '#8e8e93'}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                    <Text style={[styles.messageTime, message.role === 'user' ? styles.messageTimeUser : styles.messageTimeAI]}>
                      {formatTime(message.timestamp)}
                    </Text>
                  </View>
                ))}

              {/* AI思考状态 */}
              {isLoading && (
                <View style={styles.thinking}>
                  <Text style={styles.thinkingText}>AI正在思考</Text>
                  <View style={styles.thinkingDots}>
                    <View style={styles.dot} />
                    <View style={[styles.dot, styles.dotDelay1]} />
                    <View style={[styles.dot, styles.dotDelay2]} />
                  </View>
                </View>
              )}
            </ScrollView>

            {/* 底部提问框 */}
            {!isProcessingImage && (
              <View style={styles.fixedInputArea}>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.inputField}
                    placeholder={messages.length > 0 ? '继续提问...' : '输入消息...'}
                    value={inputText}
                    maxLength={15_900}
                    onChangeText={setInputText}
                    onSubmitEditing={handleSendMessage}
                    returnKeyType='send'
                    editable={!isLoading && canSend}
                  />
                  {inputText.trim() !== '' && (
                    <TouchableOpacity style={styles.clearButton} onPress={() => setInputText('')}>
                      <Ionicons name='close-circle' size={18} color='#8e8e93' />
                    </TouchableOpacity>
                  )}
                </View>
                <TouchableOpacity
                  style={[styles.sendButton, (isLoading || inputText.trim() === '' || !canSend) && styles.sendButtonDisabled]}
                  onPress={handleSendMessage}
                  disabled={isLoading || inputText.trim() === '' || !canSend}
                >
                  {isLoading ? <ActivityIndicator size='small' color='white' /> : <Ionicons name='paper-plane' size={18} color='white' />}
                </TouchableOpacity>
              </View>
            )}
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>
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
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
    backgroundColor: 'white',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    width: 40,
  },
  // 照片预览相关样式
  photoSection: {
    marginBottom: 20,
  },
  photoContainer: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 10,
  },
  photoPreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#d1d1d6',
  },
  photoLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
    marginLeft: 5,
  },
  // 聊天布局样式
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 14,
    color: '#8e8e93',
  },
  message: {
    maxWidth: '85%',
    marginBottom: 16,
  },
  messageUser: {
    alignSelf: 'flex-end',
  },
  messageAI: {
    alignSelf: 'flex-start',
    width: '85%',
  },
  messageBubble: {
    padding: 12,
    borderRadius: 18,
    marginBottom: 4,
  },
  messageBubbleUser: {
    backgroundColor: '#007aff',
    borderBottomRightRadius: 4,
  },
  messageBubbleAI: {
    backgroundColor: '#e5e5ea',
    borderBottomLeftRadius: 4,
    width: '100%',
  },
  messageText: {
    fontSize: 16,
  },
  messageTextUser: {
    color: 'white',
  },
  messageTextAI: {
    color: '#333',
  },
  messageTime: {
    fontSize: 12,
    color: '#8e8e93',
    marginTop: 2,
  },
  messageTimeUser: {
    alignSelf: 'flex-end',
  },
  messageTimeAI: {
    alignSelf: 'flex-start',
  },
  // 复制按钮
  copyButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  // 图片内容容器
  imageContentContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  markdownContainer: {
    width: '100%',
    overflow: 'hidden',
  },
  generatedImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginVertical: 10,
    backgroundColor: '#f0f0f0',
    resizeMode: 'contain',
  },
  // 思考状态
  thinking: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginBottom: 16,
  },
  thinkingText: {
    fontSize: 14,
    color: '#8e8e93',
  },
  thinkingDots: {
    flexDirection: 'row',
    marginLeft: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#8e8e93',
    marginRight: 4,
    opacity: 0.6,
  },
  dotDelay1: {
    opacity: 0.8,
  },
  dotDelay2: {
    opacity: 1,
  },
  // 输入区域
  fixedInputArea: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f7',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
    paddingBottom: Platform.OS === 'ios' ? 16 : 12,
  },
  inputContainer: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 20,
    paddingHorizontal: 15,
    marginRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    height: 40,
  },
  inputField: {
    flex: 1,
    paddingVertical: 8,
    fontSize: 16,
    color: '#333',
    height: '100%',
  },
  clearButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#007aff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#b8daff',
  },
  // 新增或修改的样式
  processingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    marginTop: 20,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  processingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#ffebee',
    borderRadius: 8,
    marginTop: 20,
    marginHorizontal: 10,
    justifyContent: 'center',
  },
  errorText: {
    color: '#d32f2f',
    textAlign: 'center',
    fontSize: 16,
    marginLeft: 8,
  },
})
