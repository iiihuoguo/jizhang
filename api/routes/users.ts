/**
 * 用户资料路由
 */
import { Router, type Response } from 'express'
import bcrypt from 'bcryptjs'
import { getDb, saveDb } from '../db.js'
import { authMiddleware, type AuthRequest } from '../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

// GET /api/users/me - 获取当前用户信息
router.get('/me', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const database = await getDb()
    const result = await database.exec(
      'SELECT id, username, email, nickname, avatar_url, bio, created_at, show_expenses_to_friends FROM users WHERE id = ?',
      [req.userId!]
    )

    if (result.length === 0 || result[0].values.length === 0) {
      res.status(404).json({ success: false, error: '用户不存在' })
      return
    }

    const row = result[0].values[0]
    res.json({
      success: true,
      data: {
        id: row[0],
        username: row[1],
        email: row[2],
        nickname: row[3] || row[1],
        avatar_url: row[4],
        bio: row[5] || '',
        created_at: row[6],
        show_expenses_to_friends: row[7] !== 0
      }
    })
  } catch (error) {
    console.error('Get user error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// PUT /api/users/me - 更新用户信息
router.put('/me', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { nickname, bio, password, avatar_url, show_expenses_to_friends } = req.body as {
      nickname?: string
      bio?: string
      password?: string
      avatar_url?: string
      show_expenses_to_friends?: boolean
    }

    const database = await getDb()

    if (password) {
      const passwordHash = await bcrypt.hash(password, 10)
      await database.run('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, req.userId!])
    }

    if (nickname !== undefined) {
      await database.run('UPDATE users SET nickname = ? WHERE id = ?', [nickname, req.userId!])
    }

    if (bio !== undefined) {
      await database.run('UPDATE users SET bio = ? WHERE id = ?', [bio, req.userId!])
    }

    if (avatar_url !== undefined) {
      await database.run('UPDATE users SET avatar_url = ? WHERE id = ?', [avatar_url, req.userId!])
    }

    if (show_expenses_to_friends !== undefined) {
      await database.run(
        'UPDATE users SET show_expenses_to_friends = ? WHERE id = ?',
        [show_expenses_to_friends ? 1 : 0, req.userId!]
      )
    }

    await saveDb()

    // 返回更新后的用户信息
    const result = await database.exec(
      'SELECT id, username, email, nickname, avatar_url, bio, show_expenses_to_friends FROM users WHERE id = ?',
      [req.userId!]
    )
    const row = result[0].values[0]

    res.json({
      success: true,
      data: {
        id: row[0],
        username: row[1],
        email: row[2],
        nickname: row[3] || row[1],
        avatar_url: row[4],
        bio: row[5] || '',
        show_expenses_to_friends: row[6] !== 0
      }
    })
  } catch (error) {
    console.error('Update user error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// GET /api/users/me/stats - 当前用户总览统计
router.get('/me/stats', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const database = await getDb()

    // 总消费
    const totalResult = await database.exec(
      'SELECT COALESCE(SUM(amount), 0), COUNT(*) FROM expenses WHERE user_id = ?',
      [req.userId!]
    )
    const total = totalResult[0].values[0][0] as number
    const count = totalResult[0].values[0][1] as number

    // 本月消费
    const now = new Date()
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const monthResult = await database.exec(
      `SELECT COALESCE(SUM(amount), 0), COUNT(*) FROM expenses WHERE user_id = ? AND strftime('%Y-%m', expense_date) = ?`,
      [req.userId!, currentMonth]
    )
    const monthTotal = monthResult[0].values[0][0] as number
    const monthCount = monthResult[0].values[0][1] as number

    // 好友数
    const friendResult = await database.exec(
      `SELECT COUNT(*) FROM friendships WHERE 
        ((user_id = ? OR friend_id = ?) AND status = 'accepted')`,
      [req.userId!, req.userId!]
    )
    const friendCount = friendResult[0].values[0][0] as number

    res.json({
      success: true,
      data: {
        total,
        count,
        monthTotal,
        monthCount,
        friendCount
      }
    })
  } catch (error) {
    console.error('User stats error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

export default router
