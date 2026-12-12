/**
 * 根据功能类型生成对话约束系统提示词
 * @param {string} functionType - 功能类型
 * @returns {string} - 对应功能类型的系统提示词
 */
import React from 'react'
import { getFunctionTypeConfig, API_CONFIG, DEFAULT_SYSTEM_MESSAGE, TEXT_GENERATION_API_CONFIG, IMAGE_GENERATION_API_CONFIG } from '../constants/FunctionTypes'
import * as imageUtils from '../utils/imageUtils'

/**
 * 生成AI响应
 * @param {string} prompt - 用户提示
 * @param {object} options - 配置选项
 * @returns {Promise<string>} - AI响应
 */
export const generateAIResponse = async (prompt, options = {}) => {
  const {
    hasImage = false,
    imageUri = null,
    messages = [],
    functionType, // 功能类型
  } = options

  try {
    log('开始生成AI响应', { hasImage, prompt: prompt && prompt.substring(0, 30) + '...' })

    // 获取功能类型配置
    const typeConfig = getFunctionTypeConfig(functionType)

    // 根据生成类型选择合适的API配置
    const apiConfig = typeConfig.generationType === 'image' ? IMAGE_GENERATION_API_CONFIG : TEXT_GENERATION_API_CONFIG

    // 构建消息数组
    const messagesArray = [...messages]
    log('构建历史消息数组', { messageCount: messages.length })

    // 添加对话约束系统提示词
    const constraintPrompt = typeConfig.systemPrompt
    messagesArray.unshift({
      role: 'system',
      content: constraintPrompt,
    })

    // 处理图片
    if (hasImage && imageUri) {
      log('处理附带的图片')
      const base64Image = await imageUtils.getBase64FromUri(imageUri)
      log('图片读取完成', { 耗时: performanceNow() - startTime + 'ms', 大小: base64Image.length + ' 字符' })

      // 添加包含图片的消息
      messagesArray.push({
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: {
              url: `data:image/jpeg;base64,${base64Image}`,
            },
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
      })
    } else {
      // 如果没有图片，只添加文本消息
      messagesArray.push({
        role: 'user',
        content: prompt,
      })
    }

    // 发送API请求
    log('发送API请求', { messageCount: messagesArray.length, model: apiConfig.MODEL })

    // ... existing code ...
  } catch (error) {
    // ... existing error handling ...
  }
}

/**
 * 处理图片并生成候选问题
 * @param {string} imageUri - 图片URI
 * @param {string} functionType - 功能类型
 * @returns {Promise<Array<string>>} - 候选问题列表
 */
export const processImage = async (imageUri, functionType) => {
  const startTime = performanceNow()
  log('开始处理图片', { functionType, imageUri })

  try {
    // 读取图片并转换为base64
    log('读取图片文件并转换为base64')
    const base64Image = await imageUtils.getBase64FromUri(imageUri)
    log('图片读取完成', { 耗时: performanceNow() - startTime + 'ms', 大小: base64Image.length + ' 字符' })

    // 获取功能类型配置
    const typeConfig = getFunctionTypeConfig(functionType)

    // 根据生成类型选择合适的API配置
    const apiConfig = typeConfig.generationType === 'image' ? IMAGE_GENERATION_API_CONFIG : TEXT_GENERATION_API_CONFIG

    const prompt = typeConfig.questionPrompt
    log('根据功能类型构建提示词: ' + functionType, { prompt })

    // ... existing code ...
  } catch (error) {
    // ... existing error handling ...
  }
}

// ... existing code ...

// 添加默认导出以满足Expo Router的要求
export default function AIService() {
  return null
}
