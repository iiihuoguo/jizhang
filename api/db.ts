/**
 * 数据库模块
 * - 线上：设置 DATABASE_URL（+ TURSO_AUTH_TOKEN）时使用 Turso 云 SQLite，数据持久保存
 * - 本地：未配置时回退到 sql.js 文件数据库，方便开发调试
 */
import initSqlJs, { type Database } from 'sql.js'
import { createClient } from '@libsql/client/web'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DATABASE_URL = process.env.DATABASE_URL
const TURSO_AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN
const useRemote = Boolean(DATABASE_URL)

// 本地 sql.js 数据库文件路径
const DB_PATH = process.env.DB_PATH
  ? process.env.DB_PATH
  : path.join(process.cwd(), 'data', 'expense_tracker.db')

/**
 * 统一的数据库访问接口（异步），屏蔽 sql.js 与 Turso 的差异
 */
export interface DatabaseAdapter {
  /** 执行查询，返回 [{ values: 行数据数组 }] */
  exec(sql: string, params?: unknown[]): Promise<{ values: unknown[][] }[]>
  /** 执行写入语句 */
  run(sql: string, params?: unknown[]): Promise<void>
  /** 持久化（Turso 由服务端自动持久化，此处为 no-op） */
  save(): Promise<void>
}

let adapter: DatabaseAdapter | null = null

async function createAdapter(): Promise<DatabaseAdapter> {
  if (useRemote) {
    // 远程 Turso：使用纯 HTTP 客户端，无需原生依赖
    const client = createClient({
      url: DATABASE_URL!,
      authToken: TURSO_AUTH_TOKEN,
    })

    const exec: DatabaseAdapter['exec'] = async (sql, params = []) => {
      const result = await client.execute({ sql, args: params as never[] })
      const columns = result.columns
      const values = result.rows.map((row) => columns.map((col) => row[col]))
      return [{ values }]
    }

    const run: DatabaseAdapter['run'] = async (sql, params = []) => {
      await client.execute({ sql, args: params as never[] })
    }

    const save: DatabaseAdapter['save'] = async () => {
      // 远程数据库由服务端持久化，无需本地保存
    }

    return { exec, run, save }
  }

  // 本地 sql.js
  const SQL = await initSqlJs()

  const dataDir = path.dirname(DB_PATH)
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }

  let sqlDb: Database
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH)
    sqlDb = new SQL.Database(fileBuffer)
  } else {
    sqlDb = new SQL.Database()
  }

  const exec: DatabaseAdapter['exec'] = async (sql, params = []) => {
    return sqlDb.exec(sql, params as never[]) as { values: unknown[][] }[]
  }

  const run: DatabaseAdapter['run'] = async (sql, params = []) => {
    sqlDb.run(sql, params as never[])
  }

  const save: DatabaseAdapter['save'] = async () => {
    try {
      const data = sqlDb.export()
      fs.writeFileSync(DB_PATH, Buffer.from(data))
    } catch (err) {
      console.error('[saveDb] ERROR:', err)
    }
  }

  return { exec, run, save }
}

export async function getDb(): Promise<DatabaseAdapter> {
  if (adapter) return adapter
  adapter = await createAdapter()
  await initSchema(adapter)
  return adapter
}

async function initSchema(db: DatabaseAdapter): Promise<void> {
  await db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      nickname TEXT,
      avatar_url TEXT DEFAULT 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=default',
      bio TEXT DEFAULT '',
      show_expenses_to_friends INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // 兼容旧数据库：补充隐私设置字段
  const userColumns = await db.exec('PRAGMA table_info(users)')
  const hasPrivacyColumn = userColumns.length > 0 &&
    userColumns[0].values.some((row) => row[1] === 'show_expenses_to_friends')
  if (!hasPrivacyColumn) {
    await db.run('ALTER TABLE users ADD COLUMN show_expenses_to_friends INTEGER DEFAULT 1')
  }

  await db.run(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      expense_date DATE NOT NULL,
      description TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `)

  await db.run(`
    CREATE TABLE IF NOT EXISTS friendships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      friend_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (friend_id) REFERENCES users(id)
    )
  `)

  await db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      emoji TEXT NOT NULL
    )
  `)

  // 预设类别
  const categories = [
    ['餐饮', '🍜'], ['交通', '🚌'], ['购物', '🛍️'],
    ['娱乐', '🎮'], ['居住', '🏠'], ['医疗', '💊'],
    ['教育', '📚'], ['运动', '⚽'], ['旅行', '✈️'],
    ['礼物', '🎁'], ['其他', '📦']
  ]

  for (const [name, emoji] of categories) {
    await db.run('INSERT OR IGNORE INTO categories (name, emoji) VALUES (?, ?)', [name, emoji])
  }

  // 创建索引
  await db.run('CREATE INDEX IF NOT EXISTS idx_expenses_user ON expenses(user_id)')
  await db.run('CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date)')
  await db.run('CREATE INDEX IF NOT EXISTS idx_friendships_user ON friendships(user_id, friend_id)')

  await db.save()
}

export async function saveDb(): Promise<void> {
  if (adapter) await adapter.save()
}

export async function closeDb(): Promise<void> {
  await saveDb()
  adapter = null
}

// 类别相关辅助函数
export const CATEGORY_EMOJIS: Record<string, string> = {
  '餐饮': '🍜', '交通': '🚌', '购物': '🛍️',
  '娱乐': '🎮', '居住': '🏠', '医疗': '💊',
  '教育': '📚', '运动': '⚽', '旅行': '✈️',
  '礼物': '🎁', '其他': '📦'
}

export function getCategoryEmoji(category: string): string {
  return CATEGORY_EMOJIS[category] || '📦'
}
