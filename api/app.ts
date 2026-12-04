/**
 * Express API Server（生产环境同时托管前端构建产物）
 */
import express, { type Request, type Response, type NextFunction } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import expenseRoutes from './routes/expenses.js'
import friendRoutes from './routes/friends.js'
import userRoutes from './routes/users.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/expenses', expenseRoutes)
app.use('/api/friends', friendRoutes)
app.use('/api/users', userRoutes)

/**
 * 健康检查
 */
app.use('/api/health', (req: Request, res: Response): void => {
  res.status(200).json({ success: true, message: 'ok' })
})

/**
 * 生产环境：托管前端构建产物 + SPA 路由回退
 * （开发模式由 vite dev server 处理，dist 目录不存在则跳过）
 */
const distPath = path.join(__dirname, '../dist')
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath))
  // SPA fallback：所有非 /api 的 GET 请求返回 index.html
  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) return next()
    res.sendFile(path.join(distPath, 'index.html'))
  })
  console.log('[app] 生产模式：已托管前端静态文件 from', distPath)
}

/**
 * 错误处理中间件
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Server error:', error)
  res.status(500).json({ success: false, error: '服务器内部错误' })
})

/**
 * 404 处理
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({ success: false, error: 'API 未找到' })
})

export default app
