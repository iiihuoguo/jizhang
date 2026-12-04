import { useState } from 'react'
import {
  LayoutDashboard,
  Receipt,
  Users,
  User,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/auth'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: '仪表盘', emoji: '📊' },
  { to: '/expenses', icon: Receipt, label: '消费记录', emoji: '💰' },
  { to: '/friends', icon: Users, label: '好友动态', emoji: '👯' },
  { to: '/profile', icon: User, label: '个人资料', emoji: '🐰' },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <>
      {/* 移动端顶部菜单按钮 */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-3 rounded-2xl bg-white shadow-cute"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* 侧边栏 */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-64 bg-white shadow-cute-lg
          flex flex-col p-6
          transform transition-transform duration-300
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
        `}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 mb-10 pt-4">
          <div className="w-12 h-12 bg-gradient-to-br from-mint-200 to-mint-300 rounded-2xl flex items-center justify-center text-2xl shadow-cute animate-float">
            🍡
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xl text-mint-500">
              记账小伙伴
            </h1>
            <p className="text-xs text-gray-400 font-body">快乐记账每一天</p>
          </div>
        </div>

        {/* 导航 */}
        <nav className="flex-1 space-y-2">
          {navItems.map(({ to, icon: Icon, label, emoji }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-2xl font-display font-semibold transition-all duration-300 group
                ${
                  isActive
                    ? 'bg-mint-200 text-mint-500 shadow-cute'
                    : 'text-gray-500 hover:bg-cream-100 hover:text-mint-400'
                }`
              }
            >
              <span className="text-lg">{emoji}</span>
              <Icon size={20} className="group-hover:scale-110 transition-transform" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* 用户信息 + 退出 */}
        <div className="border-t border-cream-200 pt-4 mt-4">
          <div className="flex items-center gap-3 mb-3 p-3 rounded-2xl bg-cream-100">
            <img
              src={user?.avatar_url}
              alt="avatar"
              className="w-10 h-10 rounded-xl bg-white shadow-sm"
            />
            <div className="flex-1 min-w-0">
              <p className="font-display font-bold text-sm truncate">
                {user?.nickname || user?.username}
              </p>
              <p className="text-xs text-gray-400 truncate">{user?.username}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-display font-semibold text-coral-300 hover:bg-coral-100 transition-all"
          >
            <LogOut size={20} />
            <span>退出登录</span>
          </button>
        </div>
      </aside>

      {/* 移动端遮罩 */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/30 z-30"
          onClick={() => setMobileOpen(false)}
        />
      )}
    </>
  )
}
