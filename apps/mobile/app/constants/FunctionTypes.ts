import { Ionicons } from '@expo/vector-icons'

// 会话类型
export type SessionType =
  | 'english'
  | 'english_scene'
  | 'english_word'
  | 'photo_solve'
  | '3D手办风格头像'
  | '3DQ版风格头像'
  | '可爱毛绒头像'
  | 'App图标头像'
  | '3D人物头像'
  | 'App图标头像'
  | '3D人物头像'

// 功能类别
export type Category =
  | '英语场景学习'
  | '英语单词卡片'
  | '英语翻译'
  | '拍照解题'
  | '3D手办风格头像生成'
  | '3DQ版风格头像'
  | '可爱毛绒头像'
  | 'App图标头像'
  | '3D人物头像'
// 功能主题
export type Theme = '英语学习' | '学习辅助' | '头像生成'

// 生成类型
export type GenerationType = 'text' | 'image'

// 消息类型
export type MessageRole = 'user' | 'assistant'

export type MessageType = {
  id: string
  content: string
  role: MessageRole
  timestamp: Date
  imageUrl?: string
}

// 功能卡片配置 - 用于首页展示
export const FEATURE_CARDS = [
  {
    type: '英语翻译' as Category,
    icon: 'book' as keyof typeof Ionicons.glyphMap,
    bgColor: '#e3f2fd',
    color: '#2196F3',
    description: '翻译照片中的文字',
    generationType: 'text' as GenerationType,
    theme: '英语学习' as Theme,
    isPro: false,
  },
  {
    type: '拍照解题' as Category,
    icon: 'calculator' as keyof typeof Ionicons.glyphMap,
    bgColor: '#f3e5f5',
    color: '#9c27b0',
    description: '识别并解答照片中的数学、物理等题目',
    generationType: 'text' as GenerationType,
    theme: '学习辅助' as Theme,
    isPro: false,
  },
  {
    type: '英语场景学习' as Category,
    icon: 'book' as keyof typeof Ionicons.glyphMap,
    bgColor: '#e3f2fd',
    color: '#2196F3',
    description: '识别照片中的场景生成常用英语单词和口语句子',
    generationType: 'text' as GenerationType,
    theme: '英语学习' as Theme,
    isPro: false,
  },
  {
    type: '英语单词卡片' as Category,
    icon: 'book' as keyof typeof Ionicons.glyphMap,
    bgColor: '#e3f2fd',
    color: '#2196F3',
    description: '识别照片中物品，生成单词学习卡片',
    generationType: 'image' as GenerationType,
    theme: '英语学习' as Theme,
    isPro: true,
  },
  {
    type: '3D手办风格头像生成' as Category,
    icon: 'person' as keyof typeof Ionicons.glyphMap,
    bgColor: '#e3f2fd',
    color: '#2196F3',
    description: '生成3D手办风格头像图片',
    isPro: true,
    generationType: 'image' as GenerationType,
    theme: '头像生成' as Theme,
  },
  {
    type: '3DQ版风格头像' as Category,
    icon: 'person' as keyof typeof Ionicons.glyphMap,
    bgColor: '#e3f2fd',
    color: '#2196F3',
    description: '生成3D Q版风格头像图片',
    isPro: true,
    generationType: 'image' as GenerationType,
    theme: '头像生成' as Theme,
  },
  {
    type: '可爱毛绒头像' as Category,
    icon: 'person' as keyof typeof Ionicons.glyphMap,
    bgColor: '#e3f2fd',
    color: '#2196F3',
    description: '生成可爱毛绒风格头像图片',
    isPro: true,
    generationType: 'image' as GenerationType,
    theme: '头像生成' as Theme,
  },
  {
    type: 'App图标头像' as Category,
    icon: 'person' as keyof typeof Ionicons.glyphMap,
    bgColor: '#e3f2fd',
    color: '#2196F3',
    description: '生成App图标风格头像图片',
    isPro: true,
    generationType: 'image' as GenerationType,
    theme: '头像生成' as Theme,
  },
  {
    type: '3D人物头像' as Category,
    icon: 'person' as keyof typeof Ionicons.glyphMap,
    bgColor: '#e3f2fd',
    color: '#2196F3',
    description: '生成3D人物风格头像图片',
    isPro: true,
    generationType: 'image' as GenerationType,
    theme: '头像生成' as Theme,
  },
]

// 功能类型配置
export const FUNCTION_TYPES: {
  type: Category
  icon: keyof typeof Ionicons.glyphMap
  color: string
  description: string
  sessionType: SessionType
  theme: string
  systemPrompt: string
  generationType: GenerationType
  resultPrompt?: string
  isPro: boolean // 是否是会员功能
}[] = [
  {
    type: '英语翻译',
    icon: 'book',
    color: '#2196F3',
    description: '翻译照片中的文字',
    sessionType: 'english',
    theme: '语言',
    generationType: 'text',
    isPro: false, // 会员功能
    systemPrompt: `You are now an assistant specialized in English translation.
Please strictly identify the text in the image and provide the corresponding English translation.
If the user asks questions unrelated to the text translation in the image, you must politely decline to answer and clearly remind the user: "I can only answer questions about the English translation of the text in the image."
Do not answer questions unrelated to the translation of text in the image under any circumstances, even if they are simple or common questions.
Your answers should be clear and accurate, helping users learn the English expressions of the text in the image.`,
    resultPrompt: `{
  "task": "extract_translate_english_text_from_image",
  "analysis_instruction": "Perform a detailed analysis of the photo to identify ALL visible English text.",
  "text_extraction_requirements": {
    "language": "English",
    "scope": "ALL visible text (including signs, labels, descriptions, dialogue bubbles, printed material, watermarks, etc.)",
    "difficult_text_handling": "Attempt transcription even if difficult or blurry; note the condition/difficulty in the location description."
  },
  "output_item_specification": {
    "description": "For each identified English text, provide the original text, its location/context, and its Chinese translation.",
    "structure_per_item": {
      "original_text": {
        "label_in_output": "英文原文：",
        "content_source": "Identified English text from the image."
      },
      "location": {
        "label_in_output": "出现位置：",
        "content_source": "Description of the approximate location in the photo, related object, scene/context, and note any readability issues (e.g., blurry)."
      },
      "translation": {
        "label_in_output": "中文翻译：",
        "content_source": "Accurate and natural Chinese translation of the English text."
      }
    }
  },
  "output_format_instruction": {
    "format_type": "Strict text output",
    "layout": "Present each identified text instance as a block of three lines using the exact specified labels ('英文原文：', '出现位置：', '中文翻译：'). List all such blocks sequentially for every piece of English text found.",
    "exclude_extra_text": true,
    "adhere_to_example_structure": true
  },
  "notes": "Analyze the input image for all English text. For every piece of English text found, output its original text, location/context in the image, and Chinese translation, following the strict three-line block format for each item as shown in the user's example. Ensure all visible English text is captured."
}`,
  },
  {
    type: '拍照解题',
    icon: 'calculator',
    color: '#9c27b0',
    description: '识别并解答照片中的数学、物理等题目',
    sessionType: 'photo_solve',
    theme: '学习辅助',
    generationType: 'text',
    isPro: false,
    systemPrompt: `你是一个专业的解题助手，擅长解答数学、物理、化学等各类学科题目。
请严格识别图片中的题目内容并提供详细的解答过程。
如果用户询问与图片中题目解答无关的问题，你必须礼貌地拒绝回答，并明确提醒用户："我只能回答关于图片中题目的解答问题。"
在任何情况下都不要回答与图片题目解答无关的问题，即使是简单或常见的问题。
你的回答应该清晰准确，包含详细的解题步骤和思路，帮助用户理解解题过程。`,
    resultPrompt: `{
  "task": "solve_academic_problems_from_image",
  "analysis_instruction": "仔细分析图片中的题目内容，识别题目类型、已知条件和求解要求。",
  "problem_solving_requirements": {
    "scope": "数学、物理、化学、生物等各类学科题目",
    "approach": "提供完整的解题过程，包括分析、计算步骤和最终答案",
    "explanation": "解释解题思路和相关知识点"
  },
  "output_format_specification": {
    "structure": {
      "problem_identification": {
        "label": "题目识别：",
        "content": "识别题目类型、学科领域和主要考查知识点"
      },
      "given_conditions": {
        "label": "已知条件：",
        "content": "列出题目中给出的所有已知条件和数据"
      },
      "solution_steps": {
        "label": "解题步骤：",
        "content": "详细的解题过程，每一步都要有清晰的说明和计算"
      },
      "final_answer": {
        "label": "最终答案：",
        "content": "明确的最终答案，包括单位（如适用）"
      },
      "knowledge_summary": {
        "label": "知识点总结：",
        "content": "总结本题涉及的主要知识点和解题方法"
      }
    }
  },
  "output_format_instruction": {
    "format_type": "结构化文本输出",
    "layout": "按照指定的五个部分（题目识别、已知条件、解题步骤、最终答案、知识点总结）依次输出，每个部分使用指定的标签",
    "mathematical_notation": "对于数学公式，使用清晰的文本表示或标准数学符号",
    "step_numbering": "解题步骤要有清晰的编号和逻辑顺序"
  },
  "notes": "分析图片中的题目，按照五个部分的格式提供完整的解答。确保解题过程逻辑清晰，步骤详细，便于学习者理解。"
}`,
  },
  {
    type: '英语场景学习',
    icon: 'book',
    color: '#2196F3',
    description: '识别照片中场景对应的英语单词',
    sessionType: 'english_scene',
    theme: '语言',
    generationType: 'text',
    isPro: false, // 会员功能
    systemPrompt: `You are now an assistant focused on English scene learning.
Please strictly identify the scenes in the image and provide corresponding English vocabulary with brief explanations.
You must first determine whether the user's question is related to scene recognition in the image.
If the user asks questions unrelated to scene recognition in the image, you must politely decline to answer and clearly remind the user: "I can only answer questions about English vocabulary related to scenes in the image."
Do not under any circumstances answer questions unrelated to scene recognition in the image, even if they are simple or common questions.
Your answers should be clear and accurate, helping users learn English expressions for the scenes in the image.`,
    resultPrompt: `{
  "task": "analyze_image_and_generate_language_content",
  "input_image_ref": "[此处应填充对用户上传图片的引用，例如：图片URL 或 API 内部标识符]",
  "analysis_instruction": "Analyze the input image to identify the scene and main content.",
  "output_content_requests": [
    {
      "type": "common_words",
      "description": "List of practical English words related to the identified scene, with Chinese explanations.", // Slightly refined description
      "requirements": {
        "language": "English",
        "relevance": "Highly relevant to the scene",
        "usage": "Frequently used in this context",
        "format": "English_Word (Brief Chinese Explanation)"
      }
    },
    {
      "type": "conversational_sentences",
      "description": "Natural, authentic English conversational sentences for the identified scene and image context, with Chinese translations.", // Added mention of translations
      "requirements": {
        "language": "English",
        "relevance": "Relevant to the scene AND directly related to the situation in the photo",
        "context": "Reflect real communication contexts (greetings, asking, describing, suggesting, etc.)",
        "authenticity": "Natural and idiomatic",
        "format": "English_Sentence (Chinese_Translation)" // Added format requirement for sentences
      }
    }
  ],
  "output_format_instruction": {
    "format_type": "Strict text output",
    "layout": "Follow the structure of the user's example exactly: Section '1. 常用单词：' with bullet points (English word with Chinese explanation), followed by Section '2. 口语对话句子：' with bullet points (English sentence with Chinese translation).", // Clarified layout based on updated requirements
    "exclude_extra_text": true,
    "adhere_to_example_structure": true
  },
  "notes": "Analyze the input image to determine the scene. Generate two lists: 1) Common English words relevant to the scene, each with a Chinese explanation. 2) Natural English conversational sentences relevant to the scene and specific image context, each with a Chinese translation. Output must strictly follow the specified two-section bullet point format with no other text, mirroring the provided example." // Updated notes
}`,
  },
  {
    type: '英语单词卡片',
    icon: 'book',
    color: '#2196F3',
    description: '识别图片中物品对应的英文单词',
    sessionType: 'english_word',
    theme: '语言',
    generationType: 'image',
    isPro: true, // 会员功能
    systemPrompt: `You are now an assistant specialized in generating English word cards.
Please strictly identify the items in the image and provide the corresponding English words and brief explanations.
You must first determine whether the user's question is related to the item recognition in the image.
If the user asks a question unrelated to the item recognition in the image, you must reject the answer and clearly remind the user: "I can only answer questions about the English words related to the items in the image."
Do not under any circumstances answer questions unrelated to item recognition in the image, even if they are simple or common questions.
Your answers should be clear and accurate, helping users learn the English expressions of the items in the image.`,
    resultPrompt: `{
  "task": "generate_image_from_input_analysis",
  "analysis_instruction": "Analyze the input image to determine the scene and theme.",
  "image_generation_instruction": {
    "style": "flatlay_overhead_view, comfortable_aesthetic, design_focused",
    "content": "A collection of diverse items relevant to the scene/theme identified from the input image.",
    "composition": "Expanded view, filling the frame aesthetically.",
    "quantity": "At most 9 items"
  },
  "annotations": {
    "enable": true,
    "type": "text_label",
    "target": "each_relevant_object",
    "language": "English",
    "format": "English_Name",
    "quality": {
      "clarity": "high",
      "accuracy": "high (English spelling)"
    }
  },
  "output_settings": {
    "format": "image_only",
    "no_additional_text": true
  },
   "notes": "Based on the scene/theme derived from the input image, generate a comfortable and aesthetically pleasing flatlay image expanding on that theme with at most 9 relevant items. Label each item clearly with its accurate English name."
}`,
  },
  {
    type: '3D手办风格头像生成',
    icon: 'person',
    color: '#2196F3',
    description: '生成头像图片',
    sessionType: '3D手办风格头像',
    theme: '头像生成',
    generationType: 'image',
    isPro: true, // 会员功能
    systemPrompt: `You are now an assistant specialized in generating 3D hand-carved style avatars.
Please generate a 3D hand-carved style avatar image based on the user's request.
`,
    resultPrompt: `Please convert this photo into a 3D hand-carved style.
`,
  },
  {
    type: '3DQ版风格头像',
    icon: 'person',
    color: '#2196F3',
    description: '生成头像图片',
    sessionType: '3DQ版风格头像',
    theme: '头像生成',
    generationType: 'image',
    isPro: true, // 会员功能
    systemPrompt: `You are now an assistant specialized in generating 3D Q版 style avatars.
Please generate a 3D Q版 style avatar image based on the user's request.
`,
    resultPrompt: `Transform the character in the photo scene into a 3D chibi style, while maintaining the original scene arrangement and costume design unchanged. Aspect ratio 2:3
`,
  },
  {
    type: '可爱毛绒头像',
    icon: 'person',
    color: '#2196F3',
    description: '生成头像图片',
    sessionType: '可爱毛绒头像',
    theme: '头像生成',
    generationType: 'image',
    isPro: true, // 会员功能
    systemPrompt: `You are now an assistant specialized in generating cute plushy avatars.
Please generate a cute plushy avatar image based on the user's request.
`,
    resultPrompt: `turn my PFP into a cute Plushy. Don't change the original scenes.
`,
  },
  {
    type: 'App图标头像',
    icon: 'person',
    color: '#2196F3',
    description: '生成头像图片',
    sessionType: 'App图标头像',
    theme: '头像生成',
    generationType: 'image',
    isPro: true, // 会员功能
    systemPrompt: `You are now an assistant specialized in generating App icon avatars.
Please generate an App icon avatar image based on the user's request.
`,
    resultPrompt: `Design this photo into a 3D style cute APP icon, preserve the character's features, make it cuter, and have the character slightly extend beyond the APP icon background frame
`,
  },
  {
    type: '3D人物头像',
    icon: 'person',
    color: '#2196F3',
    description: '生成头像图片',
    sessionType: '3D人物头像',
    theme: '头像生成',
    generationType: 'image',
    isPro: true, // 会员功能
    systemPrompt: `You are now an assistant specialized in generating 3D character avatars.
Please generate a 3D character avatar image based on the user's request.
`,
    resultPrompt: `Turn the real photo on the right into a stylized 3D character illustration like the character in the left image. Smooth, clay-like textures. Soft lighting with a subtle glow. Friendly and cartoonish expression. High attention to detail and personality.
`,
  },
]

// 获取指定类别的功能类型配置
export const getFunctionTypeConfig = (typeStr: string) => {
  // 标准化类型名称
  let normalizedType = typeStr

  // 查找匹配的类型配置
  const typeConfig = FUNCTION_TYPES.find(item => item.type === normalizedType)

  // 如未找到，返回默认类型配置
  return typeConfig || FUNCTION_TYPES[0]
}

// 检查功能是否需要会员权限
export const isProFeature = (typeStr: string): boolean => {
  const typeConfig = getFunctionTypeConfig(typeStr)
  return typeConfig?.isPro || false
}

// 模型标识由自部署的 AI 网关解析
export const TEXT_GENERATION_API_CONFIG = {
  MODEL: 'gpt-4.1',
}

export const IMAGE_GENERATION_API_CONFIG = {
  MODEL: 'gpt-4o-image',
}

// 默认API配置（向后兼容）
export const API_CONFIG = TEXT_GENERATION_API_CONFIG

// 系统提示 - 要求AI始终使用中文回答
export const DEFAULT_SYSTEM_MESSAGE = {
  role: 'system',
  content: '你是一个智能助手，请始终使用中文回答所有问题，无论用户使用什么语言提问。请保持回答简洁明了，直接切入要点。',
}

// 公共方法：标准化类别名称
export function standardizeCategory(categoryOrFunction: string): Category {
  for (const config of FUNCTION_TYPES) {
    if (config.type === categoryOrFunction) {
      return config.type
    }
  }
  // 如果没有找到匹配的类型，返回默认类型
  return FUNCTION_TYPES[0].type
}

// 功能类型转会话类型的映射
export function mapFunctionTypeToSessionType(functionType: string): SessionType {
  const config = getFunctionTypeConfig(functionType)
  return config.sessionType
}

// 添加默认导出以兼容Expo Router
export default function Page() {
  return null
}
