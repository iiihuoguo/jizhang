import { useEffect, useState } from 'react'
import Sidebar from '../components/Sidebar'
import api from '../lib/api'
import { useAuthStore } from '../store/auth'
import { Save, Sparkles, User } from 'lucide-react'

export default function Profile() {
  const { user, logout } = useAuthStore()
  const [nickname, setNickname] = useState('')
  const [bio, setBio] = useState('')
  const [password, setPassword] = useState('')
  const [avatarSeed, setAvatarSeed] = useState('')
  const [showExpensesToFriends, setShowExpensesToFriends] = useState(true)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (user) {
      setNickname(user.nickname || user.username)
      setAvatarSeed(user.username)
    }
    loadProfile()
  }, [])

  const loadProfile = async () => {
    try {
      const res = await api.get('/users/me')
      setNickname(res.data.data.nickname)
      setBio(res.data.data.bio || '')
      setAvatarSeed(res.data.data.username)
      setShowExpensesToFriends(res.data.data.show_expenses_to_friends !== false)
    } catch (err) {
      console.error(err)
    }
  }

  const handleSave = async () => {
    setLoading(true)
    setMessage('')
    try {
      const updateData: {
        nickname?: string
        bio?: string
        password?: string
        avatar_url?: string
        show_expenses_to_friends?: boolean
      } = {
        nickname,
        bio,
        show_expenses_to_friends: showExpensesToFriends,
      }
      if (password) {
        updateData.password = password
      }
      if (avatarSeed !== user?.username) {
        updateData.avatar_url = `https://api.dicebear.com/7.x/fun-emoji/svg?seed=${encodeURIComponent(avatarSeed)}`
      }
      const res = await api.put('/users/me', updateData)
      // 更新 localStorage 中的用户信息
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
      const newUser = { ...currentUser, ...res.data.data }
      localStorage.setItem('user', JSON.stringify(newUser))
      useAuthStore.setState({ user: newUser })
      setMessage('✅ 保存成功!')
      setPassword('')
      setTimeout(() => setMessage(''), 3000)
    } catch (err) {
      setMessage('❌ 保存失败')
    } finally {
      setLoading(false)
    }
  }

  const randomizeAvatar = () => {
    const seed = Math.random().toString(36).slice(2, 10)
    setAvatarSeed(seed)
  }

  return (
    <div className="min-h-screen bg-cream-100 flex">
      <Sidebar />

      <main className="flex-1 p-4 lg:p-8 overflow-auto">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8 animate-slide-up">
            <h1 className="font-display font-extrabold text-3xl text-gray-800 mb-1">
              🐰 个人资料
            </h1>
            <p className="text-gray-500 font-body">完善一下你的信息吧~</p>
          </div>

          {/* 头像卡片 */}
          <div className="card-cute mb-6 animate-slide-up">
            <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
              <User size={18} /> 头像
            </h3>
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-mint-200 to-skycute-200 flex items-center justify-center overflow-hidden shadow-cute">
                <img
                  src={`https://api.dicebear.com/7.x/fun-emoji/svg?seed=${encodeURIComponent(avatarSeed)}`}
                  alt="avatar"
                  className="w-full h-full"
                />
              </div>
              <div className="flex-1">
                <button
                  onClick={randomizeAvatar}
                  className="btn-secondary text-sm"
                >
                  <Sparkles size={16} /> 换一个
                </button>
                <p className="text-xs text-gray-400 mt-2">点击生成新的可爱头像</p>
              </div>
            </div>
          </div>

          {/* 基本信息 */}
          <div className="card-cute mb-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <h3 className="font-display font-bold text-lg mb-4">📝 基本信息</h3>
            <div className="space-y-4">
              <div>
                <label className="block font-display font-semibold text-sm text-gray-600 mb-2">
                  用户名
                </label>
                <input
                  type="text"
                  value={user?.username || ''}
                  disabled
                  className="input-cute bg-gray-100 text-gray-400"
                />
                <p className="text-xs text-gray-400 mt-1">用户名不可修改</p>
              </div>

              <div>
                <label className="block font-display font-semibold text-sm text-gray-600 mb-2">
                  昵称
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="input-cute"
                  placeholder="给自己取个昵称吧~"
                />
              </div>

              <div>
                <label className="block font-display font-semibold text-sm text-gray-600 mb-2">
                  个人简介
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="input-cute resize-none"
                  rows={3}
                  placeholder="介绍一下自己吧~"
                />
              </div>
            </div>
          </div>

          {/* 隐私设置 */}
          <div className="card-cute mb-6 animate-slide-up" style={{ animationDelay: '0.15s' }}>
            <h3 className="font-display font-bold text-lg mb-4">🔒 隐私设置</h3>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-display font-semibold text-gray-700">
                  允许好友查看我的消费明细
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  关闭后，好友动态中将不再展示你的消费记录
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showExpensesToFriends}
                onClick={() => setShowExpensesToFriends((v) => !v)}
                className={`relative w-14 h-8 rounded-full flex-shrink-0 transition-colors duration-300 ${
                  showExpensesToFriends ? 'bg-mint-300' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow transition-all duration-300 ${
                    showExpensesToFriends ? 'left-7' : 'left-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 修改密码 */}
          <div className="card-cute mb-6 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <h3 className="font-display font-bold text-lg mb-4">🔐 修改密码</h3>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-cute"
              placeholder="输入新密码（留空则不修改）"
              minLength={6}
            />
          </div>

          {/* 保存按钮 */}
          <div className="flex items-center gap-4 animate-slide-up" style={{ animationDelay: '0.3s' }}>
            <button
              onClick={handleSave}
              disabled={loading}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              <Save size={20} />
              {loading ? '保存中...' : '💾 保存修改'}
            </button>
            {message && (
              <span className={`font-display font-bold animate-pop ${message.startsWith('✅') ? 'text-mint-500' : 'text-coral-300'}`}>
                {message}
              </span>
            )}
          </div>

          {/* 退出登录 */}
          <div className="mt-8 text-center">
            <button
              onClick={() => {
                logout()
                window.location.href = '/login'
              }}
              className="text-coral-300 hover:text-coral-200 font-display font-semibold text-sm underline transition-colors"
            >
              退出登录
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
