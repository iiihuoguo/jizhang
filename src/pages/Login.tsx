import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import { Eye, EyeOff, Sparkles } from 'lucide-react'

export default function Login() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(username, password)
      navigate('/dashboard')
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || '登录失败'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream-100 via-mint-50 to-cream-200 flex items-center justify-center p-4 relative overflow-hidden">
      {/* 背景装饰气泡 */}
      <div className="absolute top-20 left-10 w-20 h-20 bg-mint-200 rounded-full opacity-50 bubble" />
      <div className="absolute top-40 right-20 w-16 h-16 bg-lemon-200 rounded-full opacity-50 bubble" style={{ animationDelay: '1s' }} />
      <div className="absolute bottom-20 left-1/4 w-24 h-24 bg-coral-200 rounded-full opacity-40 bubble" style={{ animationDelay: '2s' }} />
      <div className="absolute bottom-40 right-1/3 w-14 h-14 bg-skycute-200 rounded-full opacity-50 bubble" style={{ animationDelay: '3s' }} />

      <div className="relative z-10 w-full max-w-md animate-slide-up">
        {/* 标题 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/70 backdrop-blur rounded-full shadow-cute mb-4">
            <Sparkles size={16} className="text-lemon-300" />
            <span className="font-display font-semibold text-sm text-mint-500">欢迎回来</span>
            <Sparkles size={16} className="text-lemon-300" />
          </div>
          <h1 className="font-display font-extrabold text-4xl text-mint-500 mb-2">
            🍡 记账小伙伴
          </h1>
          <p className="font-body text-gray-500">快乐记账，分享美好时光</p>
        </div>

        {/* 登录表单卡片 */}
        <div className="card-cute animate-scale-in">
          <h2 className="font-display font-bold text-2xl mb-6 text-center">🔐 登录</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-display font-semibold text-sm text-gray-600 mb-2">
                用户名 / 邮箱
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-cute"
                placeholder="输入用户名或邮箱"
                required
              />
            </div>

            <div>
              <label className="block font-display font-semibold text-sm text-gray-600 mb-2">
                密码
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-cute pr-12"
                  placeholder="输入密码"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-4 flex items-center text-gray-400 hover:text-mint-400 transition-colors"
                >
                  {showPassword ? <Eye size={20} /> : <EyeOff size={20} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-coral-100 text-coral-300 text-sm font-semibold animate-shake">
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="animate-pulse-soft">登录中...</span>
              ) : (
                <>🚀 登录</>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-500 text-sm">
              还没有账号？
              <Link
                to="/register"
                className="font-display font-bold text-mint-400 hover:text-mint-500 ml-1 transition-colors"
              >
                立即注册 →
              </Link>
            </p>
          </div>
        </div>

        {/* 演示账号提示 */}
        <div className="mt-4 text-center text-xs text-gray-400">
          💡 可以先注册一个账号体验全部功能
        </div>
      </div>
    </div>
  )
}
