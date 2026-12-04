/**
 * 消费记录路由 - CRUD + CSV 导入 + 统计
 */
import { Router, type Response } from 'express'
import multer from 'multer'
import { parse } from 'csv-parse/sync'
import iconv from 'iconv-lite'
import { getDb, saveDb, getCategoryEmoji } from '../db.js'
import { authMiddleware, type AuthRequest } from '../middleware/auth.js'

const router = Router()
const upload = multer({ storage: multer.memoryStorage() })

/** 自动识别 UTF-8 / GBK 编码并解码 CSV 文本 */
function decodeCsvBuffer(buffer: Buffer): string {
  // 带 UTF-8 BOM
  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return buffer.toString('utf-8').replace(/^\uFEFF/, '')
  }
  try {
    // 严格按 UTF-8 解码，失败则回退到 GBK
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer).replace(/^\uFEFF/, '')
  } catch {
    // 国内银行 / 校园卡导出的 CSV 常见 GBK 编码
    return iconv.decode(buffer, 'gbk')
  }
}

/** 把各种日期格式规范化为 YYYY-MM-DD */
function normalizeDate(value: string): string {
  if (!value) return ''
  const datePart = value.trim().split(/[ T]/)[0].replace(/\//g, '-')
  const parts = datePart.split('-')
  if (parts.length === 3) {
    const [y, m, d] = parts
    if (/^\d{4}$/.test(y) && /^\d{1,2}$/.test(m) && /^\d{1,2}$/.test(d)) {
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
    }
  }
  return datePart
}

// 所有路由需要认证
router.use(authMiddleware)

// GET /api/expenses - 获取消费记录列表
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '20', category, startDate, endDate, keyword } = req.query
    const userId = req.userId!

    const offset = (parseInt(page as string) - 1) * parseInt(limit as string)
    const whereClauses = ['user_id = ?']
    const params: (string | number)[] = [userId]

    if (category) {
      whereClauses.push('category = ?')
      params.push(category as string)
    }
    if (startDate) {
      whereClauses.push('expense_date >= ?')
      params.push(startDate as string)
    }
    if (endDate) {
      whereClauses.push('expense_date <= ?')
      params.push(endDate as string)
    }
    if (keyword) {
      whereClauses.push('(description LIKE ? OR category LIKE ?)')
      params.push(`%${keyword}%`, `%${keyword}%`)
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''

    const database = await getDb()

    // 总数
    const countResult = await database.exec(`SELECT COUNT(*) as cnt FROM expenses ${whereStr}`, params)
    const total = countResult[0].values[0][0] as number

    // 分页查询
    const dataResult = await database.exec(
      `SELECT * FROM expenses ${whereStr} ORDER BY expense_date DESC, created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit as string), offset]
    )

    const expenses = dataResult.length > 0
      ? dataResult[0].values.map(row => ({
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

    res.json({
      success: true,
      data: {
        expenses,
        total,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        totalPages: Math.ceil(total / parseInt(limit as string))
      }
    })
  } catch (error) {
    console.error('List expenses error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// POST /api/expenses - 创建消费记录
router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { amount, category, expense_date, description = '' } = req.body as {
      amount: number
      category: string
      expense_date: string
      description?: string
    }

    if (!amount || !category || !expense_date) {
      res.status(400).json({ success: false, error: '请填写金额、类别和日期' })
      return
    }

    const database = await getDb()
    const insertResult = await database.exec(
      'INSERT INTO expenses (user_id, amount, category, expense_date, description) VALUES (?, ?, ?, ?, ?) RETURNING id',
      [req.userId!, amount, category, expense_date, description]
    )
    await saveDb()

    const id = insertResult[0].values[0][0] as number

    res.status(201).json({
      success: true,
      data: { id }
    })
  } catch (error) {
    console.error('Create expense error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// DELETE /api/expenses/:id - 删除消费记录
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const expenseId = parseInt(req.params.id)
    const database = await getDb()

    // 确保记录属于当前用户
    const check = await database.exec(
      'SELECT id FROM expenses WHERE id = ? AND user_id = ?',
      [expenseId, req.userId!]
    )

    if (check.length === 0 || check[0].values.length === 0) {
      res.status(404).json({ success: false, error: '记录不存在' })
      return
    }

    await database.run('DELETE FROM expenses WHERE id = ?', [expenseId])
    await saveDb()

    res.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('Delete expense error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// GET /api/expenses/stats - 获取统计数据
router.get('/stats', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { month } = req.query
    const userId = req.userId!
    const database = await getDb()

    let dateFilter = ''
    const params: (string | number)[] = [userId]

    if (month) {
      // month 格式: 2026-11
      dateFilter = ' AND strftime("%Y-%m", expense_date) = ?'
      params.push(month as string)
    } else {
      // 默认当前月
      const now = new Date()
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
      dateFilter = ' AND strftime("%Y-%m", expense_date) = ?'
      params.push(currentMonth)
    }

    // 总支出
    const totalResult = await database.exec(
      `SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE user_id = ?${dateFilter}`,
      params
    )
    const total = totalResult[0].values[0][0] as number

    // 按类别分组
    const categoryResult = await database.exec(
      `SELECT category, SUM(amount) as amount, COUNT(*) as count FROM expenses WHERE user_id = ?${dateFilter} GROUP BY category ORDER BY amount DESC`,
      params
    )
    const byCategory = categoryResult.length > 0
      ? categoryResult[0].values.map(row => ({
          category: row[0],
          amount: row[1],
          count: row[2],
          emoji: getCategoryEmoji(row[0] as string)
        }))
      : []

    // 本月记录数
    const countResult = await database.exec(
      `SELECT COUNT(*) as cnt FROM expenses WHERE user_id = ?${dateFilter}`,
      params
    )
    const count = countResult[0].values[0][0] as number

    // 每日支出 (本月)
    const dailyResult = await database.exec(
      `SELECT expense_date, SUM(amount) as amount FROM expenses WHERE user_id = ?${dateFilter} GROUP BY expense_date ORDER BY expense_date ASC`,
      params
    )
    const daily = dailyResult.length > 0
      ? dailyResult[0].values.map(row => ({
          date: row[0],
          amount: row[1]
        }))
      : []

    // 近6个月趋势
    const trendResult = await database.exec(
      `SELECT strftime("%Y-%m", expense_date) as month, SUM(amount) as amount FROM expenses WHERE user_id = ? AND expense_date >= date('now', '-5 months', 'start of month') GROUP BY strftime("%Y-%m", expense_date) ORDER BY month ASC`,
      [userId]
    )
    const monthlyTrend = trendResult.length > 0
      ? trendResult[0].values.map(row => ({
          month: row[0],
          amount: row[1]
        }))
      : []

    res.json({
      success: true,
      data: {
        total,
        count,
        byCategory,
        daily,
        monthlyTrend
      }
    })
  } catch (error) {
    console.error('Stats error:', error)
    res.status(500).json({ success: false, error: '服务器内部错误' })
  }
})

// POST /api/expenses/import - CSV 导入
router.post('/import', upload.single('file'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, error: '请上传文件' })
      return
    }

    const fileContent = decodeCsvBuffer(req.file.buffer)
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true
    })

    if (records.length === 0) {
      res.status(400).json({ success: false, error: 'CSV 文件为空' })
      return
    }

    const database = await getDb()
    let importedCount = 0
    let failedCount = 0
    const errors: string[] = []

    for (let i = 0; i < records.length; i++) {
      const row = records[i] as Record<string, string>
      const pick = (...keys: string[]): string => {
        for (const key of keys) {
          const v = row[key]
          if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim()
        }
        return ''
      }

      // 兼容多种列名（含「金额（元）」「消费时间」「一级分类」等）
      const amountText = pick('金额', '金额（元）', '金额(元)', '消费金额', 'amount', '价格')
      const amount = parseFloat(amountText.replace(/[^\d.\-]/g, ''))
      const category = pick('类别', '一级分类', '分类', '类型', 'category') || '其他'
      const expense_date = normalizeDate(pick('日期', '消费时间', '交易时间', '时间', 'date', 'expense_date'))
      const description = pick('备注', '描述', '消费项目', '说明', 'description')

      if (!amount || !expense_date) {
        failedCount++
        errors.push(`第${i + 2}行：缺少金额或日期`)
        continue
      }

      await database.run(
        'INSERT INTO expenses (user_id, amount, category, expense_date, description) VALUES (?, ?, ?, ?, ?)',
        [req.userId!, amount, category, expense_date, description]
      )
      importedCount++
    }

    await saveDb()

    res.json({
      success: true,
      data: {
        imported: importedCount,
        failed: failedCount,
        errors
      }
    })
  } catch (error) {
    console.error('Import error:', error)
    res.status(500).json({ success: false, error: 'CSV 解析失败' })
  }
})

export default router
