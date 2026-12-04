import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import { Eye, EyeOff, Sparkles } from 'lucide-react'

export default function Register() {
  const navigate = useNavigate()
  const register = useAuthStore((s) => s.register)
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (form.password !== form.confirmPassword) {
      setError('两次密码输入不一致')
      return
    }
    if (form.password.length < 6) {
      setError('密码至少6位')
      return
    }

    setLoading(true)
    try {
      await register(form.username, form.email, form.password)
      navigate('/dashboard')
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || '注册失败'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream-100 via-skycute-100 to-cream-200 flex items-center justify-center p-4 relative overflow-hidden">
      {/* 背景装饰 */}
      <div className="absolute top-16 left-16 w-24 h-24 bg-grape-100 rounded-full opacity-50 bubble" />
      <div className="absolute top-32 right-12 w-18 h-18 bg-skycute-200 rounded-full opacity-50 bubble" style={{ animationDelay: '1.5s' }} />
      <div className="absolute bottom-20 right-1/4 w-20 h-20 bg-lemon-200 rounded-full opacity-50 bubble" style={{ animationDelay: '2.5s' }} />

      <div className="relative z-10 w-full max-w-md animate-slide-up">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/70 backdrop-blur rounded-full shadow-cute mb-4">
            <Sparkles size={16} className="text-skycute-300" />
            <span className="font-display font-semibold text-sm text-sky-600">创建新账号</span>
            <Sparkles size={16} className="text-skycute-300" />
          </div>
          <h1 className="font-display font-extrabold text-4xl text-mint-500 mb-2">
            🎉 加入我们
          </h1>
          <p className="font-body text-gray-500">开启你的记账之旅吧！</p>
        </div>

        <div className="card-cute animate-scale-in">
          <h2 className="font-display font-bold text-2xl mb-6 text-center">✍️ 注册</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-display font-semibold text-sm text-gray-600 mb-2">
                👤 用户名
              </label>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="input-cute"
                placeholder="给自己取个可爱的名字"
                required
              />
            </div>

            <div>
              <label className="block font-display font-semibold text-sm text-gray-600 mb-2">
                📧 邮箱
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-cute"
                placeholder="your@email.com"
                required
              />
            </div>

            <div>
              <label className="block font-display font-semibold text-sm text-gray-600 mb-2">
                🔒 密码
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input-cute pr-12"
                  placeholder="至少6位"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-4 flex items-center text-gray-400 hover:text-mint-400"
                >
                  {showPassword ? <Eye size={20} /> : <EyeOff size={20} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-display font-semibold text-sm text-gray-600 mb-2">
                ✅ 确认密码
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="input-cute"
                placeholder="再输一次密码"
                required
              />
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
                <span className="animate-pulse-soft">注册中...</span>
              ) : (
                <>✨ 创建账号</>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-500 text-sm">
              已有账号？
              <Link
                to="/login"
                className="font-display font-bold text-mint-400 hover:text-mint-500 ml-1 transition-colors"
              >
                立即登录 →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
