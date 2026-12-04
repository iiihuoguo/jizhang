/**
 * JWT 认证中间件
 */
import jwt from 'jsonwebtoken'
import type { Request, Response, NextFunction } from 'express'
import { getDb } from '../db.js'

const JWT_SECRET = process.env.JWT_SECRET || 'expense-tracker-secret-key-change-in-production'

export interface AuthRequest extends Request {
  userId?: number
  user?: {
    id: number
    username: string
    email: string
    nickname: string
    avatar_url: string
  }
}

export function generateToken(userId: number): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' })
}

export async function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null

    if (!token) {
      res.status(401).json({ success: false, error: '未登录' })
      return
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number }
    const database = await getDb()

    const result = await database.exec(
      'SELECT id, username, email, nickname, avatar_url FROM users WHERE id = ?',
      [decoded.userId]
    )
    if (result.length === 0 || result[0].values.length === 0) {
      res.status(401).json({ success: false, error: '用户不存在' })
      return
    }

    const row = result[0].values[0]
    req.userId = decoded.userId
    req.user = {
      id: row[0] as number,
      username: row[1] as string,
      email: row[2] as string,
      nickname: row[3] as string || row[1] as string,
      avatar_url: row[4] as string
    }

    next()
  } catch {
    res.status(401).json({ success: false, error: 'Token 无效或已过期' })
  }
}
