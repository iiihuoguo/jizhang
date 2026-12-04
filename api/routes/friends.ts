/**
 * 好友系统路由
 */
import { Router, type Response } from 'express'
import { getDb, saveDb, getCategoryEmoji } from '../db.js'
import { authMiddleware, type AuthRequest } from '../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

// GET /api/friends/search - 搜索用户
router.get('/search', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const q = (req.query.q as string) || ''
    const database = await getDb()

    const result = await database.exec(
      'SELECT id, username, nickname, avatar_url FROM users WHERE (username LIKE ? OR nickname LIKE ?) AND id != ? LIMIT 20',
      [`%${q}%`, `%${q}%`, req.userId!]
    )

    const users = result.length > 0
      ? result[0].values.map(row => ({
          id: row[0],
          username: row[1],
          nickname: row[2] || row[1],
          avatar_url: row[3]
        }))
      : []

    res.json({ success: true, data: users })
  } catch (error) {
    console.error('Search error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// POST /api/friends/request - 发送好友请求
router.post('/request', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { friend_id } = req.body as { friend_id: number }
    const database = await getDb()

    if (friend_id === req.userId) {
      res.status(400).json({ success: false, error: '不能添加自己为好友' })
      return
    }

    // 检查是否已是好友
    const existing = await database.exec(
      `SELECT * FROM friendships WHERE 
        ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)) 
        AND status = 'accepted'`,
      [req.userId!, friend_id, friend_id, req.userId!]
    )

    if (existing.length > 0 && existing[0].values.length > 0) {
      res.status(400).json({ success: false, error: '已经是好友了' })
      return
    }

    // 检查是否有待处理的请求
    const pending = await database.exec(
      `SELECT * FROM friendships WHERE 
        ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)) 
        AND status = 'pending'`,
      [req.userId!, friend_id, friend_id, req.userId!]
    )

    if (pending.length > 0 && pending[0].values.length > 0) {
      // 如果对方给自己发过请求，直接接受
      const row = pending[0].values[0]
      const senderId = row[1] as number
      const receiverId = row[2] as number
      if (senderId === friend_id && receiverId === req.userId) {
        await database.run(
          'UPDATE friendships SET status = ? WHERE user_id = ? AND friend_id = ?',
          ['accepted', friend_id, req.userId!]
        )
        await saveDb()
        res.json({ success: true, message: '已成为好友!' })
        return
      }
      res.status(400).json({ success: false, error: '请求已发送，等待对方接受' })
      return
    }

    await database.run(
      'INSERT INTO friendships (user_id, friend_id, status) VALUES (?, ?, ?)',
      [req.userId!, friend_id, 'pending']
    )
    await saveDb()

    res.status(201).json({ success: true, message: '请求已发送' })
  } catch (error) {
    console.error('Friend request error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// GET /api/friends/list - 好友列表
router.get('/list', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const database = await getDb()

    const result = await database.exec(
      `SELECT u.id, u.username, u.nickname, u.avatar_url, f.created_at 
       FROM friendships f
       JOIN users u ON (f.user_id = u.id OR f.friend_id = u.id)
       WHERE f.status = 'accepted' 
       AND ((f.user_id = ? AND u.id != ?) OR (f.friend_id = ? AND u.id != ?))`,
      [req.userId!, req.userId!, req.userId!, req.userId!]
    )

    const friends = result.length > 0
      ? result[0].values.map(row => ({
          id: row[0],
          username: row[1],
          nickname: row[2] || row[1],
          avatar_url: row[3],
          since: row[4]
        }))
      : []

    res.json({ success: true, data: friends })
  } catch (error) {
    console.error('Friends list error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// GET /api/friends/requests - 好友请求列表
router.get('/requests', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const database = await getDb()

    // 收到的请求
    const receivedResult = await database.exec(
      `SELECT f.id, f.user_id, u.username, u.nickname, u.avatar_url, f.created_at
       FROM friendships f
       JOIN users u ON f.user_id = u.id
       WHERE f.friend_id = ? AND f.status = 'pending'`,
      [req.userId!]
    )

    const received = receivedResult.length > 0
      ? receivedResult[0].values.map(row => ({
          id: row[0],
          user_id: row[1],
          username: row[2],
          nickname: row[3] || row[2],
          avatar_url: row[4],
          created_at: row[5]
        }))
      : []

    // 发送的请求
    const sentResult = await database.exec(
      `SELECT f.id, f.friend_id, u.username, u.nickname, u.avatar_url, f.created_at
       FROM friendships f
       JOIN users u ON f.friend_id = u.id
       WHERE f.user_id = ? AND f.status = 'pending'`,
      [req.userId!]
    )

    const sent = sentResult.length > 0
      ? sentResult[0].values.map(row => ({
          id: row[0],
          friend_id: row[1],
          username: row[2],
          nickname: row[3] || row[2],
          avatar_url: row[4],
          created_at: row[5]
        }))
      : []

    res.json({ success: true, data: { received, sent } })
  } catch (error) {
    console.error('Friend requests error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// POST /api/friends/:id/accept - 接受好友请求
router.post('/:id/accept', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const requestId = parseInt(req.params.id)
    const database = await getDb()

    await database.run(
      'UPDATE friendships SET status = ? WHERE id = ? AND friend_id = ? AND status = ?',
      ['accepted', requestId, req.userId!, 'pending']
    )
    await saveDb()

    res.json({ success: true, message: '已接受请求' })
  } catch (error) {
    console.error('Accept error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// DELETE /api/friends/:id - 删除好友/拒绝请求
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const friendId = parseInt(req.params.id)
    const database = await getDb()

    // 先检查关系类型
    const check = await database.exec(
      `SELECT * FROM friendships WHERE 
        ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?))`,
      [req.userId!, friendId, friendId, req.userId!]
    )

    if (check.length === 0 || check[0].values.length === 0) {
      res.status(404).json({ success: false, error: '关系不存在' })
      return
    }

    const row = check[0].values[0]
    const status = row[3] as string

    if (status === 'accepted') {
      // 删除好友关系（双向）
      await database.run(
        `DELETE FROM friendships WHERE 
          (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
        [req.userId!, friendId, friendId, req.userId!]
      )
    } else {
      // 拒绝/取消请求
      await database.run(
        'DELETE FROM friendships WHERE user_id = ? AND friend_id = ?',
        [friendId, req.userId!]
      )
      await database.run(
        'DELETE FROM friendships WHERE user_id = ? AND friend_id = ?',
        [req.userId!, friendId]
      )
    }
    await saveDb()

    res.json({ success: true, message: '操作成功' })
  } catch (error) {
    console.error('Delete friend error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// GET /api/friends/:id/expenses - 查看好友的消费记录
router.get('/:id/expenses', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const friendId = parseInt(req.params.id)
    const database = await getDb()

    // 验证是否是好友
    const friendship = await database.exec(
      `SELECT * FROM friendships WHERE 
        ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)) 
        AND status = 'accepted'`,
      [req.userId!, friendId, friendId, req.userId!]
    )

    if (friendship.length === 0 || friendship[0].values.length === 0) {
      res.status(403).json({ success: false, error: '只有好友才能查看' })
      return
    }

    // 获取好友信息
    const userResult = await database.exec(
      'SELECT id, username, nickname, avatar_url, show_expenses_to_friends FROM users WHERE id = ?',
      [friendId]
    )
    const userRow = userResult[0].values[0]
    const friend = {
      id: userRow[0],
      username: userRow[1],
      nickname: userRow[2] || userRow[1],
      avatar_url: userRow[3]
    }

    // 对方关闭了「允许好友查看消费明细」
    if (userRow[4] === 0) {
      res.json({
        success: true,
        data: {
          friend,
          expenses: [],
          stats: { total: 0, count: 0 },
          hidden: true
        }
      })
      return
    }

    // 获取好友消费记录
    const expenseResult = await database.exec(
      'SELECT * FROM expenses WHERE user_id = ? ORDER BY expense_date DESC LIMIT 50',
      [friendId]
    )

    const expenses = expenseResult.length > 0
      ? expenseResult[0].values.map(row => ({
          id: row[0],
          user_id: row[1],
          amount: row[2],
          category: row[3],
          category_emoji: getCategoryEmoji(row[3] as string),
          expense_date: row[4],
          description: row[5],
          created_at: row[6]
        }))
      : []

    // 统计
    const statsResult = await database.exec(
      'SELECT COALESCE(SUM(amount), 0), COUNT(*) FROM expenses WHERE user_id = ?',
      [friendId]
    )
    const total = statsResult[0].values[0][0] as number
    const count = statsResult[0].values[0][1] as number

    res.json({
      success: true,
      data: {
        friend,
        expenses,
        stats: { total, count }
      }
    })
  } catch (error) {
    console.error('Friend expenses error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

export default router
