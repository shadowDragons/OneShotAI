import { SQLiteDatabase } from 'expo-sqlite'
import { MessageType, Category, SessionType, mapFunctionTypeToSessionType, standardizeCategory } from '../constants/FunctionTypes'

/**
 * Session entity interface
 */
export interface SessionEntity {
  id: number
  type: SessionType
  title: string
  date: string
  timestamp: number // For sorting by actual date
  imageUrl: string
  preview: string
  category: Category
  imageData?: string // Local storage path or base64
  conversation?: string // JSON string of conversation history
}

/**
 * Database migrations and initialization
 */
export async function migrateDatabase(db: SQLiteDatabase) {
  const DATABASE_VERSION = 1

  const versionResult = await db.getFirstAsync<{
    user_version: number
  }>('PRAGMA user_version')

  const currentDbVersion = versionResult ? versionResult.user_version : 0

  if (currentDbVersion >= DATABASE_VERSION) {
    return
  }

  if (currentDbVersion === 0) {
    // Initial database setup
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';
      
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        date TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        imageUrl TEXT,
        preview TEXT,
        category TEXT NOT NULL,
        imageData TEXT,
        conversation TEXT
      );
      
      CREATE INDEX IF NOT EXISTS idx_sessions_category ON sessions(category);
      CREATE INDEX IF NOT EXISTS idx_sessions_timestamp ON sessions(timestamp);
    `)

    // 已移除示例数据初始化
    // await insertSampleData(db)
  }

  // For future migrations
  // if (currentDbVersion === 1) {
  //   // Add more migrations here
  // }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`)
}

/**
 * Insert development sample data - 已禁用
 */
async function insertSampleData(db: SQLiteDatabase) {
  // 测试数据已移除，不再添加任何示例数据
  return
}

/**
 * CRUD operations for sessions
 */

// Fetch all sessions with optional category filter
export async function getSessionsAsync(db: SQLiteDatabase, category?: Category): Promise<SessionEntity[]> {
  if (category) {
    return await db.getAllAsync<SessionEntity>('SELECT * FROM sessions WHERE category = ? ORDER BY timestamp DESC', category)
  } else {
    return await db.getAllAsync<SessionEntity>('SELECT * FROM sessions ORDER BY timestamp DESC')
  }
}

// Get a single session by ID
export async function getSessionByIdAsync(db: SQLiteDatabase, id: number): Promise<SessionEntity | null> {
  return await db.getFirstAsync<SessionEntity>('SELECT * FROM sessions WHERE id = ?', id)
}

// Add a new session
export async function addSessionAsync(db: SQLiteDatabase, session: Omit<SessionEntity, 'id'>): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO sessions (type, title, date, timestamp, imageUrl, preview, category, imageData, conversation) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    session.type,
    session.title,
    session.date,
    session.timestamp,
    session.imageUrl || '',
    session.preview || '',
    session.category,
    session.imageData || '',
    session.conversation || ''
  )

  return result.lastInsertRowId
}

// Update an existing session
export async function updateSessionAsync(db: SQLiteDatabase, id: number, updates: Partial<Omit<SessionEntity, 'id'>>): Promise<void> {
  // Build dynamic update query
  const keys = Object.keys(updates) as Array<keyof Omit<SessionEntity, 'id'>>
  if (keys.length === 0) return

  const setClause = keys.map(key => `${key} = ?`).join(', ')
  // Filter out undefined values and ensure they are SQLite compatible
  const values = keys.map(key => {
    const value = updates[key]
    // Convert undefined to empty string to ensure SQLite compatibility
    return value === undefined ? '' : value
  })

  await db.runAsync(`UPDATE sessions SET ${setClause} WHERE id = ?`, ...values, id)
}

// Delete a session
export async function deleteSessionAsync(db: SQLiteDatabase, id: number): Promise<void> {
  console.log(`Deleting session with ID: ${id}`)
  try {
    // First fetch the session to get its data (for logging purposes)
    const session = await getSessionByIdAsync(db, id)
    if (session) {
      console.log(`Found session to delete: ${session.title}, category: ${session.category}`)

      // Delete the session from the database
      await db.runAsync('DELETE FROM sessions WHERE id = ?', id)
      console.log(`Successfully deleted session with ID: ${id} from database`)
    } else {
      console.warn(`No session found with ID: ${id}`)
    }
  } catch (error) {
    console.error(`Error in deleteSessionAsync for ID ${id}:`, error)
    throw error
  }
}

/**
 * Save a chat session from messages in AIContext
 * @param db SQLite database instance
 * @param messages Array of messages from the chat
 * @param imageUri URI of the image used in the conversation
 * @param functionType Type of function used (解题, 翻译, etc.)
 * @returns The ID of the newly created session
 */
export async function saveChatSessionAsync(db: SQLiteDatabase, messages: MessageType[], imageUri: string, functionType: string): Promise<number> {
  if (messages.length < 2) {
    throw new Error('Not enough messages to save a chat session')
  }

  // 使用集中的工具函数获取会话类型和类别
  const sessionType = mapFunctionTypeToSessionType(functionType)
  const category = standardizeCategory(functionType)

  // Find the first user message for the title
  const firstUserMessage = messages.find(m => m.role === 'user' && m.content.trim().length > 0)
  const title = firstUserMessage ? truncateText(firstUserMessage.content, 20) : `${category}会话`

  // Get the first assistant response for the preview
  const firstAssistantMessage = messages.find(m => m.role === 'assistant' && m.content.trim().length > 0)
  const preview = firstAssistantMessage ? truncateText(firstAssistantMessage.content, 100) : '无预览内容'

  // Current timestamp and formatted date
  const timestamp = Date.now()
  const date = formatDate(timestamp)

  // Serialize the conversation to JSON
  const conversation = JSON.stringify(messages)

  // Create the session object
  const session: Omit<SessionEntity, 'id'> = {
    type: sessionType,
    title,
    date,
    timestamp,
    imageUrl: imageUri,
    preview,
    category,
    conversation,
  }

  // Save to database
  return await addSessionAsync(db, session)
}

// Helper to truncate text for title/preview
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

// Format date for display
export function formatDate(timestamp: number): string {
  const now = new Date()
  const date = new Date(timestamp)

  // Same day
  if (date.getDate() === now.getDate() && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()) {
    return `今天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
  }

  // Yesterday
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.getDate() === yesterday.getDate() && date.getMonth() === yesterday.getMonth() && date.getFullYear() === yesterday.getFullYear()) {
    return `昨天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
  }

  // Within a week
  const daysDiff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
  if (daysDiff < 7) {
    return `${daysDiff}天前`
  }

  // Older
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`
}

// Add default export to satisfy Expo Router
export default function Page() {
  return null
}
