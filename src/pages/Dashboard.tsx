import { useEffect, useState } from 'react'
import Sidebar from '../components/Sidebar'
import api from '../lib/api'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts'
import { Plus, TrendingUp, Wallet, Receipt, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface Stats {
  total: number
  count: number
  monthTotal: number
  monthCount: number
  friendCount: number
}

interface CategoryItem {
  category: string
  amount: number
  count: number
  emoji: string
}

interface DailyItem {
  date: string
  amount: number
}

interface TrendItem {
  month: string
  amount: number
}

const COLORS = ['#98D8C8', '#F7A9A8', '#FFE566', '#7FD4FF', '#C79FDD', '#FFD93D', '#5BC0EB', '#F08080', '#6BC8B4', '#E8D5F5', '#FFEEDD']

export default function Dashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<Stats>({ total: 0, count: 0, monthTotal: 0, monthCount: 0, friendCount: 0 })
  const [categoryData, setCategoryData] = useState<CategoryItem[]>([])
  const [dailyData, setDailyData] = useState<DailyItem[]>([])
  const [trendData, setTrendData] = useState<TrendItem[]>([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [statsRes, expensesRes] = await Promise.all([
        api.get('/users/me/stats'),
        api.get('/expenses/stats'),
      ])
      setStats(statsRes.data.data)
      setCategoryData(expensesRes.data.data.byCategory || [])
      setDailyData(expensesRes.data.data.daily || [])
      setTrendData(expensesRes.data.data.monthlyTrend || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center">
        <div className="animate-bounce-slow text-6xl">🍡</div>
      </div>
    )
  }

  // 格式化月份趋势数据
  const formattedTrend = trendData.map((t) => ({
    ...t,
    month: t.month.slice(5) + '月',
  }))

  return (
    <div className="min-h-screen bg-cream-100 flex">
      <Sidebar />

      <main className="flex-1 p-4 lg:p-8 overflow-auto">
        <div className="max-w-6xl mx-auto">
          {/* 标题区 */}
          <div className="flex items-center justify-between mb-8 animate-slide-up">
            <div>
              <h1 className="font-display font-extrabold text-3xl text-gray-800 mb-1">
                📊 仪表盘
              </h1>
              <p className="text-gray-500 font-body">看看这个月你把钱花在哪里啦~</p>
            </div>
            <button
              onClick={() => navigate('/expenses')}
              className="btn-primary hidden sm:flex"
            >
              <Plus size={20} /> 记一笔
            </button>
          </div>

          {/* 统计卡片 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
            <StatCard
              icon={<Wallet size={24} />}
              emoji="💰"
              label="本月总支出"
              value={`¥${stats.monthTotal.toFixed(2)}`}
              color="bg-mint-200 text-mint-500"
              delay={0}
            />
            <StatCard
              icon={<Receipt size={24} />}
              emoji="📋"
              label="本月记录数"
              value={`${stats.monthCount} 笔`}
              color="bg-coral-200 text-rose-700"
              delay={1}
            />
            <StatCard
              icon={<TrendingUp size={24} />}
              emoji="📈"
              label="累计支出"
              value={`¥${stats.total.toFixed(2)}`}
              color="bg-lemon-200 text-amber-700"
              delay={2}
            />
            <StatCard
              icon={<Receipt size={24} />}
              emoji="👯"
              label="好友数量"
              value={`${stats.friendCount} 位`}
              color="bg-skycute-200 text-sky-700"
              delay={3}
            />
          </div>

          {/* 图表区 */}
          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            {/* 分类饼图 */}
            <div className="card-cute animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <h3 className="font-display font-bold text-xl mb-4 flex items-center gap-2">
                🥧 消费分类
              </h3>
              {categoryData.length > 0 ? (
                <>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryData}
                          dataKey="amount"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={90}
                          paddingAngle={2}
                          animationBegin={0}
                          animationDuration={800}
                        >
                          {categoryData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number) => [`¥${value.toFixed(2)}`, '金额']}
                        />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  {/* 类别列表 */}
                  <div className="flex flex-wrap gap-2 mt-4">
                    {categoryData.map((item, idx) => (
                      <span
                        key={item.category}
                        className="tag-cute"
                        style={{ backgroundColor: COLORS[idx % COLORS.length] + '40', color: COLORS[idx % COLORS.length] }}
                      >
                        {item.emoji} {item.category} ¥{item.amount.toFixed(0)}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyChart emoji="🥧" text="还没有消费记录哦~" />
              )}
            </div>

            {/* 月度趋势 */}
            <div className="card-cute animate-slide-up" style={{ animationDelay: '0.3s' }}>
              <h3 className="font-display font-bold text-xl mb-4 flex items-center gap-2">
                📈 月度趋势
              </h3>
              {formattedTrend.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={formattedTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#FFEEDD" />
                      <XAxis dataKey="month" stroke="#999" fontSize={12} />
                      <YAxis stroke="#999" fontSize={12} />
                      <Tooltip formatter={(value: number) => [`¥${value.toFixed(2)}`, '支出']} />
                      <Line
                        type="monotone"
                        dataKey="amount"
                        stroke="#98D8C8"
                        strokeWidth={3}
                        dot={{ r: 6, fill: '#98D8C8' }}
                        activeDot={{ r: 8 }}
                        animationBegin={0}
                        animationDuration={1000}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChart emoji="📈" text="再来几期数据看看趋势吧~" />
              )}
            </div>
          </div>

          {/* 每日支出 */}
          <div className="card-cute animate-slide-up" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-xl flex items-center gap-2">
                📅 本月每日支出
              </h3>
              <button
                onClick={() => navigate('/expenses')}
                className="text-sm font-display font-semibold text-mint-400 hover:text-mint-500 flex items-center gap-1 transition-colors"
              >
                查看全部 <ArrowRight size={16} />
              </button>
            </div>
            {dailyData.length > 0 ? (
              <div className="flex items-end gap-2 h-48 overflow-x-auto pb-2">
                {dailyData.map((item, idx) => {
                  const maxAmount = Math.max(...dailyData.map((d) => d.amount))
                  const height = (item.amount / maxAmount) * 100
                  const day = item.date.slice(8)
                  return (
                    <div
                      key={item.date}
                      className="flex flex-col items-center gap-1 min-w-[40px] group"
                      style={{ animationDelay: `${idx * 50}ms` }}
                    >
                      <span className="text-xs font-semibold text-mint-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        ¥{item.amount.toFixed(0)}
                      </span>
                      <div
                        className="w-8 bg-gradient-to-t from-mint-200 to-mint-300 rounded-t-lg transition-all duration-300 hover:from-mint-300 hover:to-mint-400"
                        style={{ height: `${Math.max(height, 5)}%` }}
                      />
                      <span className="text-xs text-gray-400">{day}</span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <EmptyChart emoji="📅" text="本月还没记账哦~" />
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

function StatCard({
  emoji,
  icon,
  label,
  value,
  color,
  delay,
}: {
  emoji: string
  icon: React.ReactNode
  label: string
  value: string
  color: string
  delay: number
}) {
  return (
    <div
      className="card-cute animate-slide-up count-animate"
      style={{ animationDelay: `${delay * 100}ms` }}
    >
      <div className="flex items-center gap-3 mb-2">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          {icon}
        </div>
        <span className="text-2xl animate-float">{emoji}</span>
      </div>
      <p className="text-sm text-gray-500 font-body mb-1">{label}</p>
      <p className="font-display font-extrabold text-2xl lg:text-3xl text-gray-800 count-animate">
        {value}
      </p>
    </div>
  )
}

function EmptyChart({ emoji, text }: { emoji: string; text: string }) {
  return (
    <div className="h-48 flex flex-col items-center justify-center text-gray-400">
      <span className="text-5xl mb-2 animate-float">{emoji}</span>
      <p className="font-body">{text}</p>
    </div>
  )
}
