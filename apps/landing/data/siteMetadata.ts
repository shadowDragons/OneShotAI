interface SiteMetadata {
  title: string
  author: string
  headerTitle: string
  description: string
  keywords: string
  language: string
  theme: 'system' | 'dark' | 'light'
  siteUrl: string
  siteRepo: string
  siteLogo: string

  socialBanner: string
  email: string
  github: string
  x: string
  facebook: string
  youtube: string
  linkedin: string
  threads: string
  instagram: string
  medium: string
  bluesky: string
  locale: string
  stickyNav: boolean
  analytics: {
    umamiAnalytics: {
      umamiWebsiteId: string
    }
  }
  newsletter: {
    provider: string
  }
  search: {
    provider: string
    kbarConfig: {
      searchDocumentsPath: string
    }
  }
}

const siteMetadata: SiteMetadata = {
  title: 'AI一拍通 - 拍照识别，AI智能分析，一拍即懂',
  author: 'AI一拍通 Team',
  headerTitle: 'AI一拍通',
  description:
    '一款强大的拍照识别智能应用，支持多种功能类型，包括学习辅导、英语学习、头像生成。通过拍照提问，AI立即分析图片内容并提供专业解答，支持多轮对话，让每一次拍照都充满智慧。',
  keywords:
    'AI拍照应用, 智能图像识别, 拍照提问, 多模态AI, 学习辅导, 英语学习工具, AI头像生成, 多轮对话, 移动AI助手, 图片分析工具, 智能解答, 拍照翻译, 英语单词卡片, 人工智能应用, 照片识别, 智能分析, 移动应用, AI助手, 会员订阅, 教育工具',
  language: 'zh',
  theme: 'system', // system, dark or light

  siteUrl:
    process.env.NODE_ENV === 'production'
      ? 'https://aiyipaitong.com' // 生产环境URL
      : 'http://localhost:3000', // 开发环境URL
  siteRepo: 'https://github.com/yourusername/aiyipaitong.git',
  siteLogo: `${process.env.BASE_PATH || ''}/static/images/logo.png`,
  socialBanner: `${process.env.BASE_PATH || ''}/static/images/twitter-card.png`,
  email: 'support@aiyipaitong.com',
  github: 'https://github.com/aiyipaitong',
  x: 'https://x.com/aiyipaitong',
  facebook: 'https://facebook.com/aiyipaitong',
  youtube: 'https://youtube.com/aiyipaitong',
  linkedin: 'https://www.linkedin.com/company/aiyipaitong',
  threads: 'https://www.threads.net/aiyipaitong',
  instagram: 'https://www.instagram.com/aiyipaitong',
  medium: 'https://medium.com/aiyipaitong',
  bluesky: 'https://bsky.app/profile/aiyipaitong.bsky.social',
  locale: 'zh',
  stickyNav: true,
  analytics: {
    umamiAnalytics: {
      umamiWebsiteId: process.env.NEXT_UMAMI_ID,
    },
  },
  newsletter: {
    provider: 'buttondown',
  },

  search: {
    provider: 'kbar',
    kbarConfig: {
      searchDocumentsPath: `${process.env.BASE_PATH || ''}/search.json`,
    },
  },
}

export default siteMetadata
