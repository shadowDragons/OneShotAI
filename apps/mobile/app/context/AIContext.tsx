import React, { createContext, useContext, useState, ReactNode } from 'react'
import { Alert } from 'react-native'
import { readPhotoDataURL } from '../utils/imageUtils'
import { getGatewayToken, getGatewayURL } from '../utils/gatewayAccess'
import {
  MessageType,
  getFunctionTypeConfig,
  DEFAULT_SYSTEM_MESSAGE,
  TEXT_GENERATION_API_CONFIG,
  IMAGE_GENERATION_API_CONFIG,
} from '../constants/FunctionTypes'

// 定义AI上下文类型
type AIContextType = {
  messages: MessageType[]
  addMessage: (content: string, role: 'user' | 'assistant', imageUrl?: string) => MessageType
  clearMessages: () => void
  setMessages: (messages: MessageType[]) => void
  isLoading: boolean
  processImage: (imageUri: string, functionType: string) => Promise<string>
  generateResponse: (prompt: string, functionType: string, imageUri?: string) => Promise<string>
}

// 创建上下文
const AIContext = createContext<AIContextType | undefined>(undefined)

async function loadGatewayAccess() {
  const url = getGatewayURL()
  if (!url) {
    Alert.alert('AI 未配置', '请先配置受信任的 HTTPS AI 网关。')
    throw new Error('AI gateway URL is not configured')
  }

  const token = await getGatewayToken(url)
  if (!token) {
    Alert.alert('AI 访问令牌未配置', '请在应用设置中输入管理员发放的令牌。')
    throw new Error('AI gateway token is not configured')
  }

  return { url, token }
}

async function requestCompletion({ url, token }: { url: string; token: string }, payload: object): Promise<string> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 45_000)
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    if (!response.ok) {
      if (response.status === 401) Alert.alert('访问令牌无效', '请在设置中更新 AI 网关令牌。')
      if (response.status === 403) Alert.alert('权限不足', '当前令牌未开通生成图片权限。')
      if (response.status === 429) Alert.alert('已达到使用频率或配额限制', '请稍后重试。')
      throw new Error('AI request failed')
    }

    const data = await response.json()
    const content = data?.choices?.[0]?.message?.content
    if (typeof content !== 'string') throw new Error('Invalid AI response')

    return content.trim()
  } finally {
    clearTimeout(timeout)
  }
}

// 提供者组件
export const AIProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [messages, setMessages] = useState<MessageType[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // 添加消息
  const addMessage = (content: string, role: 'user' | 'assistant', imageUrl?: string) => {
    // 生成唯一ID，避免重复：时间戳 + 随机字符串
    const uniqueId = Date.now().toString() + '-' + Math.random().toString(36).substring(2, 9)

    const newMessage: MessageType = {
      id: uniqueId,
      content,
      role,
      timestamp: new Date(),
      imageUrl,
    }
    setMessages(prev => [...prev, newMessage])
    return newMessage
  }

  // 清除所有消息
  const clearMessages = () => {
    setMessages([])
  }

  // 处理图片 - 将图片发送至AI进行分析并生成分析结果
  const processImage = async (imageUri: string, functionType: string): Promise<string> => {
    try {
      setIsLoading(true)
      const gatewayAccess = await loadGatewayAccess()

      // 读取图片文件并转换为base64
      const imageDataURL = await readPhotoDataURL(imageUri)

      // 获取功能类型配置
      const typeConfig = getFunctionTypeConfig(functionType)

      // 根据生成类型选择合适的API配置
      const apiConfig = typeConfig.generationType === 'image' ? IMAGE_GENERATION_API_CONFIG : TEXT_GENERATION_API_CONFIG

      // 获取结果提示词
      const prompt = typeConfig.resultPrompt || ''

      // 构建API请求体 (与之前类似，但不需要手动 stringify)
      const requestPayload = {
        model: apiConfig.MODEL,
        messages: [
          DEFAULT_SYSTEM_MESSAGE,
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: prompt,
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageDataURL,
                  detail: 'low', // 使用低细节模式降低成本
                },
              },
            ],
          },
        ],
        max_tokens: 1000, // 增加token限制以便能返回更详细的内容
        stream: false,
      }

      return await requestCompletion(gatewayAccess, requestPayload)
    } finally {
      setIsLoading(false)
    }
  }

  // 生成AI响应
  const generateResponse = async (prompt: string, functionType: string, imageUri?: string): Promise<string> => {
    try {
      setIsLoading(true)
      const gatewayAccess = await loadGatewayAccess()

      // 构建消息数组
      const apiMessages = messages.slice(-20).map(({ role, content }) => ({ role, content: content.slice(0, 1_500) }))

      // 获取功能类型配置
      const typeConfig = getFunctionTypeConfig(functionType)

      // 根据生成类型选择合适的API配置
      const apiConfig = typeConfig.generationType === 'image' ? IMAGE_GENERATION_API_CONFIG : TEXT_GENERATION_API_CONFIG

      // 根据生成类型构建提示词
      let formatPrompt = ''

      if (typeConfig.generationType === 'image') {
        formatPrompt = `
        请根据我的提问生成一个具有教学作用的图像。图像应该包含清晰的标注和说明，并且能够有效地传达信息。
        `
      } else {
        // 默认为文本生成类型
        formatPrompt = `
        请在回答中使用Markdown格式化你的回复，以提高可读性：
        - 使用标题（#，##，###）组织内容层次
        - 使用粗体（**文本**）和斜体（*文本*）强调重点
        - 使用列表（有序或无序）呈现步骤或多个项目
        - 使用代码块展示代码或数学公式
        - 使用表格整理数据
        - 使用引用（> 文本）引用或突出显示重要信息
        `
      }

      const systemPrompt = `${typeConfig.systemPrompt}\n${DEFAULT_SYSTEM_MESSAGE.content}\n${formatPrompt}`

      // 加强系统消息的权重，确保AI遵循指导
      const updatedSystemMessage = {
        role: 'system',
        content: systemPrompt,
      }

      // 构建当前用户消息
      let userMessage: any = {
        role: 'user',
        content: prompt,
      }

      // 如果有图片，将图片添加到消息中
      if (imageUri) {
        const imageDataURL = await readPhotoDataURL(imageUri)

        userMessage.content = [
          { type: 'text', text: prompt + '（请用中文回答）' },
          {
            type: 'image_url',
            image_url: {
              url: imageDataURL,
              detail: 'low',
            },
          },
        ]
      } else {
        // 如果没有图片，在提示词后添加中文要求
        userMessage.content = prompt + '（请用中文回答）'
      }

      // 构建API请求 - 加入重复的系统消息，确保AI理解其重要性
      const requestPayload = {
        model: apiConfig.MODEL,
        messages: [
          updatedSystemMessage,
          // 再次强调系统消息
          {
            role: 'system',
            content: `重要提醒：你是${typeConfig.type}功能专用AI。如果用户询问与${typeConfig.type}无关的问题，你必须拒绝回答。${
              typeConfig.generationType === 'image' ? '请提供一个生成的图像说明物品的中英文名称。' : ''
            }`,
          },
          ...apiMessages,
          userMessage,
        ],
        max_tokens: 1000,
      }

      return await requestCompletion(gatewayAccess, requestPayload)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AIContext.Provider
      value={{
        messages,
        addMessage,
        clearMessages,
        setMessages,
        isLoading,
        processImage,
        generateResponse,
      }}
    >
      {children}
    </AIContext.Provider>
  )
}

// 使用上下文的钩子
export const useAI = () => {
  const context = useContext(AIContext)
  if (context === undefined) {
    throw new Error('useAI必须在AIProvider内使用')
  }
  return context
}

// Add default export to satisfy Expo Router
export default function Page() {
  return null
}
