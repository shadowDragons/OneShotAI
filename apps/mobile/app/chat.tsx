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
import { saveChatSessionAsync } from './utils/db'
import { standardizeCategory, MessageType } from './constants/FunctionTypes'
import Markdown from 'react-native-markdown-display'
import * as Clipboard from 'expo-clipboard'

// 日志函数
const logInfo = (message: string, data?: any) => {
  console.log(`📙 [Chat] ${message}`, data ? data : '')
}

export default function ChatScreen() {
  const {
    uri,
    functionType,
    question,
    fromHistory = 'false',
    sessionId: initialSessionId,
  } = useLocalSearchParams<{
    uri: string
    functionType: string
    question: string
    fromHistory: string
    sessionId: string
  }>()

  const { messages, addMessage, isLoading, generateResponse, clearMessages, setMessages, processImage } = useAI()
  const [inputText, setInputText] = useState('')
  const scrollViewRef = useRef<ScrollView>(null)
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const [initialized, setInitialized] = useState(false)
  const db = useSQLiteContext()
  const [sessionSaved, setSessionSaved] = useState(false)
  // 使用state来追踪当前会话ID
  const [currentSessionId, setCurrentSessionId] = useState<string | undefined>(initialSessionId)

  const [copyingMessageId, setCopyingMessageId] = useState<string | null>(null)

  // 新增状态管理图片处理
  const [isProcessingImage, setIsProcessingImage] = useState(false)
  const [processingError, setProcessingError] = useState<string | null>(null)

  // 标记初始处理是否已完成
  const initialProcessingDone = useRef(false)

  // 自动滚动到底部
  const scrollToBottom = () => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollToEnd({ animated: true })
    }
  }

  useEffect(() => {
    logInfo('ChatScreen useEffect triggered', {
      uri: !!uri,
      functionType: !!functionType,
      question: !!question,
      sessionId: !!initialSessionId,
      fromHistory,
      initialized,
      initialProcessingDone: initialProcessingDone.current,
    })

    // 当预设问题来自URL时，显示图片和问题
    if (uri && question && !initialized) {
      logInfo('从URL加载初始问题', { question })
      // 添加带图片的问题消息
      addMessage(question, 'user', uri)
      // 生成初始响应
      handleAIResponse(question, uri)
      setInitialized(true)
    }

    // 当有会话ID且来自历史记录时，加载保存的对话
    if (initialSessionId && fromHistory === 'true' && !initialized) {
      loadSavedSession(parseInt(initialSessionId, 10))
      setInitialized(true)
      setSessionSaved(true) // 标记为已保存，避免重复保存
    }

    // 处理从 Loading 页面导航过来的情况 (uri 和 functionType 存在)
    // 只有在首次初始化且不是从历史记录加载时才执行
    if (uri && functionType && !initialized && fromHistory !== 'true' && !initialProcessingDone.current) {
      logInfo('开始处理从 Loading 页面传递的图片', { uri: uri.substring(0, 30) + '...', functionType })
      clearMessages() // 开始新会话，清除旧消息
      setIsProcessingImage(true)
      setProcessingError(null)

      processImage(uri, functionType)
        .then(result => {
          logInfo('图片处理成功', { resultPreview: typeof result === 'string' ? result.substring(0, 100) + '...' : '非字符串结果' })
          if (typeof result === 'string') {
            // 将处理结果作为 AI 的第一条消息
            addMessage(result, 'assistant')
            // 如果有预设问题，紧接着发送用户问题并获取AI响应
            if (question) {
              logInfo('处理完图片后，发送预设问题', { question })
              addMessage(question, 'user', uri) // 用户问题带上图片
              handleAIResponse(question, uri) // 触发对预设问题的响应
            } else {
              // 如果没有预设问题，可以添加一个提示或等待用户输入
              logInfo('图片处理完成，等待用户提问')
              // 可以选择添加一条提示消息
              // addMessage("图片分析完成，请问您想了解什么？", 'assistant');
            }
          } else {
            logInfo('图片处理结果非字符串，无法添加到消息列表')
            setProcessingError('AI未能生成有效的文本回复')
          }
        })
        .catch(err => {
          logInfo('图片处理失败', { error: err })
          console.error('处理图片时出错:', err)
          setProcessingError('图片处理失败，请稍后重试')
        })
        .finally(() => {
          setIsProcessingImage(false)
          initialProcessingDone.current = true // 标记初始处理完成
          setInitialized(true) // 标记组件已初始化
        })
    } else if (!initialized) {
      // 处理没有 uri/functionType 的情况 (例如直接进入聊天页但不是从历史)
      // 或者 uri/functionType 有，但 initialProcessingDone.current 为 true (避免重复处理)
      logInfo('非图片处理路径或已处理，标记初始化完成')
      setInitialized(true)
      // 如果是从历史加载，会话已在 loadSavedSession 中处理
      // 如果不是从历史加载，且没有 uri/functionType，则可能需要一个空状态或默认提示
      if (fromHistory !== 'true' && !uri) {
        clearMessages() // 确保是空会话
        logInfo('未提供图片，显示空聊天界面')
      }
    }
  }, [uri, functionType, question, initialSessionId, fromHistory, initialized]) // 依赖项包括了确保逻辑正确的状态和参数

  // 加载保存的会话
  const loadSavedSession = async (id: number) => {
    try {
      logInfo('加载保存的会话', { sessionId: id })
      // 从数据库获取会话，同时获取imageUrl字段
      const session = await db.getFirstAsync<{
        id: number
        conversation: string | null
        imageUrl: string | null
      }>('SELECT id, conversation, imageUrl FROM sessions WHERE id = ?', id)

      if (!session) {
        logInfo('未找到会话', { sessionId: id })
        return
      }

      // 解析会话数据
      if (session.conversation) {
        const conversationData = JSON.parse(session.conversation)

        // 重建Date对象，因为JSON.parse不会自动转换为Date对象
        const messagesWithDates = conversationData.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        }))

        // 设置消息列表
        logInfo('恢复会话消息', { messageCount: messagesWithDates.length })
        setMessages(messagesWithDates)

        // 如果URI没有从params中提供，但数据库中有imageUrl，则使用数据库中的imageUrl
        // 这确保了即使在router.params中没有uri，图片上下文也能被保留
        if (!uri && session.imageUrl) {
          logInfo('使用数据库中的图片URL', { imageUrl: session.imageUrl })
          // 我们不能直接设置uri参数，但可以在AIContext中添加一个带有图片的初始消息
          // 只有当消息中没有图片时才这样做
          const hasImageMessage = messagesWithDates.some((msg: MessageType) => msg.imageUrl)
          if (!hasImageMessage && messagesWithDates.length > 0) {
            // 找到用户的第一条消息并添加图片
            const firstUserMsg = messagesWithDates.find((msg: MessageType) => msg.role === 'user')
            if (firstUserMsg) {
              firstUserMsg.imageUrl = session.imageUrl
            }
          }
        }

        // 滚动到底部
        setTimeout(() => {
          scrollToBottom()
        }, 100)
      }
    } catch (error) {
      logInfo('加载会话失败', { error })
      console.error('加载会话失败:', error)
    }
  }

  // 初始化聊天页面
  useEffect(() => {
    logInfo('聊天页面初始化', {
      uri: uri?.substring(0, 30) + '...',
      functionType,
      question: question?.substring(0, 50) + (question && question.length > 50 ? '...' : ''),
      messagesCount: messages.length,
    })

    // 如果是直接结果模式，消息已在加载页面中添加，不需要进行任何操作
    if (fromHistory === 'true') {
      logInfo('直接结果模式，消息已在加载页面添加')
      return
    }

    // 如果不是来自历史记录，才清除对话历史并开始新会话
    if (fromHistory !== 'true' && !initialized) {
      // 清除之前的对话历史，确保每次进入聊天页面都是新会话
      clearMessages()

      // 如果有提供问题参数，则直接使用它开始聊天
      if (question) {
        // 确保先添加用户问题
        addMessage(question, 'user', uri)
        // 避免与之前的useEffect重复处理同一个uri+question组合
        if (!uri) {
          handleAIResponse(question)
        }
      } else if (!uri) {
        // 如果没有问题参数和uri，使用默认选项直接开始聊天
        const defaultQuestion = '您能解释一下这个图片中的内容吗？'
        addMessage(defaultQuestion, 'user')
        handleAIResponse(defaultQuestion)
      }
    }

    setInitialized(true)
  }, [])

  // 清理函数，确保组件卸载时释放资源
  useEffect(() => {
    return () => {
      logInfo('聊天页面卸载，清理资源')
      // 可以在这里添加其他清理逻辑，如取消网络请求等
    }
  }, [])

  // 处理AI响应
  const handleAIResponse = async (prompt: string, imageUri?: string) => {
    try {
      logInfo('处理AI响应', {
        prompt: prompt.substring(0, 50) + '...',
        hasImage: !!imageUri,
        functionType,
      })

      // 滚动到底部
      scrollToBottom()

      // 调用AI生成响应
      logInfo('开始生成AI响应')
      const startTime = Date.now()
      // 传递功能类型参数，确保对话约束（先传递prompt和functionType，再传递imageUri）
      const response = await generateResponse(prompt, functionType, imageUri)
      const responseTime = Date.now() - startTime
      logInfo(`AI响应生成完成，耗时: ${responseTime}ms`, {
        responseLength: response.length,
        responsePreview: response.substring(0, 50) + '...',
      })

      // 添加AI响应消息
      addMessage(response, 'assistant')

      // 在AI回复后立即保存会话
      await saveSession()

      // 滚动到底部
      scrollToBottom()
    } catch (error) {
      logInfo('获取AI响应时出错', { error })
      console.error('获取AI响应时出错:', error)
    }
  }

  // 保存会话到数据库
  const saveSession = async () => {
    try {
      // 只有当有对话内容时才保存
      if (messages.length >= 2) {
        logInfo('保存会话到数据库', { messageCount: messages.length })

        // 如果是来自历史记录或者已经保存过会话，更新已有会话
        if ((fromHistory === 'true' && currentSessionId) || sessionSaved) {
          const sessionIdToUpdate = currentSessionId

          logInfo('更新已存在的会话', { sessionId: sessionIdToUpdate })

          // 序列化对话内容
          const conversation = JSON.stringify(messages)

          // 获取最新的AI回复作为预览
          const lastAssistantMessage = messages.filter(m => m.role === 'assistant').slice(-1)[0]

          let preview = ''
          if (lastAssistantMessage) {
            // 截取前100个字符作为预览
            preview = lastAssistantMessage.content.length > 100 ? lastAssistantMessage.content.substring(0, 100) + '...' : lastAssistantMessage.content
          }

          // 更新会话，包括预览内容
          await db.runAsync('UPDATE sessions SET conversation = ?, preview = ? WHERE id = ?', conversation, preview, parseInt(sessionIdToUpdate || '0', 10))

          logInfo('会话已更新', { sessionId: sessionIdToUpdate, previewLength: preview.length })
          setSessionSaved(true)
          return true
        } else {
          // 创建新会话
          const newSessionId = await saveChatSessionAsync(db, messages, uri, functionType)

          logInfo('新会话已保存', { sessionId: newSessionId })
          // 保存会话ID以便后续更新
          if (newSessionId) {
            setCurrentSessionId(newSessionId.toString())
          }
          setSessionSaved(true)
          return true
        }
      }
      return false
    } catch (error) {
      logInfo('保存会话失败', { error })
      console.error('保存会话失败:', error)
      return false
    }
  }

  // 返回首页前保存会话
  const handleBack = async () => {
    logInfo('用户点击返回，准备跳转到首页')

    // 仍然在返回时保存一次，以防万一
    if (messages.length >= 2) {
      await saveSession()
    }

    // 返回首页
    router.replace('/(tabs)' as any)
  }

  // 发送消息
  const handleSendMessage = async () => {
    if (!inputText.trim()) return

    logInfo('用户发送消息', { message: inputText.substring(0, 50) + (inputText.length > 50 ? '...' : '') })

    // 添加用户消息
    addMessage(inputText.trim(), 'user')

    // 清空输入框
    setInputText('')

    // 生成AI响应 - 确保在历史会话中继续传递图片
    // 传递URI参数，确保AI可以继续看到图片
    await handleAIResponse(inputText.trim(), uri)

    // 注意：不需要在这里额外保存会话，因为 handleAIResponse 中已经会保存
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

  // Mode selection handler
  const handleModeSelection = (mode: string) => {
    console.log(`Selected mode: ${mode}`)
    // Implement mode selection logic here
  }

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

  // 判断是否为图片内容 (适用于英语单词功能的图片生成)
  const isImageContent = (text: string): boolean => {
    // 当功能类型是"英语单词"且内容中包含图片URL时，认为是图片内容
    return (
      functionType === '英语单词' &&
      (text.includes('image_url') ||
        text.includes('![') ||
        (text.includes('http') && (text.includes('.png') || text.includes('.jpg') || text.includes('.jpeg'))))
    )
  }

  // 从内容中提取图片URL
  const extractImageUrl = (text: string): string => {
    // 尝试匹配Markdown格式的图片
    const markdownMatch = text.match(/!\[.*?\]\((.*?)\)/)
    if (markdownMatch && markdownMatch[1]) {
      return markdownMatch[1]
    }

    // 尝试匹配URL
    const urlMatch = text.match(/(https?:\/\/[^\s]+\.(jpg|jpeg|png|gif))/i)
    if (urlMatch && urlMatch[1]) {
      return urlMatch[1]
    }

    // 如果没有匹配到图片URL，使用示例图片
    return 'https://placeholder.pics/svg/300x200/DEDEDE/555555/Image%20Not%20Found'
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
                      ) : isImageContent(message.content) ? (
                        <View style={styles.imageContentContainer}>
                          <Image
                            source={{ uri: extractImageUrl(message.content) }}
                            style={styles.generatedImage}
                            onLoad={() => logInfo('图片加载成功')}
                            onError={error => logInfo('图片加载失败', error)}
                          />
                        </View>
                      ) : isMarkdown(message.content) ? (
                        <View style={styles.markdownContainer}>
                          <Markdown style={markdownStyles}>{message.content}</Markdown>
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
                    onChangeText={setInputText}
                    onSubmitEditing={handleSendMessage}
                    returnKeyType='send'
                    editable={!isLoading && !processingError}
                  />
                  {inputText.trim() !== '' && (
                    <TouchableOpacity style={styles.clearButton} onPress={() => setInputText('')}>
                      <Ionicons name='close-circle' size={18} color='#8e8e93' />
                    </TouchableOpacity>
                  )}
                </View>
                <TouchableOpacity
                  style={[styles.sendButton, (isLoading || inputText.trim() === '' || !!processingError) && styles.sendButtonDisabled]}
                  onPress={handleSendMessage}
                  disabled={isLoading || inputText.trim() === '' || !!processingError}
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
