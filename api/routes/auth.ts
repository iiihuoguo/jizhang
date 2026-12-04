/**
 * 认证路由 - 注册、登录
 */
import { Router, type Request, type Response } from 'express'
import bcrypt from 'bcryptjs'
import { getDb, saveDb } from '../db.js'
import { generateToken } from '../middleware/auth.js'

const router = Router()

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, email, password } = req.body as {
      username: string
      email: string
      password: string
    }

    if (!username || !email || !password) {
      res.status(400).json({ success: false, error: '请填写完整信息' })
      return
    }

    if (password.length < 6) {
      res.status(400).json({ success: false, error: '密码至少6位' })
      return
    }

    const database = await getDb()

    // 检查用户名和邮箱是否已存在
    const existingUser = await database.exec(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    )
    if (existingUser.length > 0 && existingUser[0].values.length > 0) {
      res.status(400).json({ success: false, error: '用户名或邮箱已被注册' })
      return
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const avatarSeed = encodeURIComponent(username)
    const avatarUrl = `https://api.dicebear.com/7.x/fun-emoji/svg?seed=${avatarSeed}`

    const insertResult = await database.exec(
      'INSERT INTO users (username, email, password_hash, nickname, avatar_url) VALUES (?, ?, ?, ?, ?) RETURNING id',
      [username, email, passwordHash, username, avatarUrl]
    )
    await saveDb()

    const userId = insertResult[0].values[0][0] as number

    const token = generateToken(userId)

    res.status(201).json({
      success: true,
      data: {
        token,
        user: {
          id: userId,
          username,
          email,
          nickname: username,
          avatar_url: avatarUrl
        }
      }
    })
  } catch (error) {
    console.error('Register error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body as {
      username: string
      password: string
    }

    if (!username || !password) {
      res.status(400).json({ success: false, error: '请填写用户名和密码' })
      return
    }

    const database = await getDb()

    const result = await database.exec(
      'SELECT id, username, email, password_hash, nickname, avatar_url FROM users WHERE username = ? OR email = ?',
      [username, username]
    )

    if (result.length === 0 || result[0].values.length === 0) {
      res.status(401).json({ success: false, error: '用户名或密码错误' })
      return
    }

    const row = result[0].values[0]
    const userId = row[0] as number
    const dbUsername = row[1] as string
    const dbEmail = row[2] as string
    const dbPasswordHash = row[3] as string
    const dbNickname = row[4] as string || dbUsername
    const dbAvatarUrl = row[5] as string

    const isValid = await bcrypt.compare(password, dbPasswordHash)
    if (!isValid) {
      res.status(401).json({ success: false, error: '用户名或密码错误' })
      return
    }

    const token = generateToken(userId)

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: userId,
          username: dbUsername,
          email: dbEmail,
          nickname: dbNickname,
          avatar_url: dbAvatarUrl
        }
      }
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

export default router
