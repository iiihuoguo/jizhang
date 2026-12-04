import { useEffect, useState } from 'react'
import Sidebar from '../components/Sidebar'
import api from '../lib/api'
import { Search, UserPlus, Check, X, Heart } from 'lucide-react'

interface Friend {
  id: number
  username: string
  nickname: string
  avatar_url: string
  since?: string
}

interface FriendExpense {
  id: number
  amount: number
  category: string
  category_emoji: string
  expense_date: string
  description: string
  user_id: number
  friend_nickname?: string
}

export default function Friends() {
  const [friends, setFriends] = useState<Friend[]>([])
  const [requests, setRequests] = useState<{ received: Friend[]; sent: Friend[] }>({ received: [], sent: [] })
  const [searchResults, setSearchResults] = useState<Friend[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [timeline, setTimeline] = useState<FriendExpense[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'discover'>('friends')

  useEffect(() => {
    loadAll()
  }, [])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [friendsRes, requestsRes] = await Promise.all([
        api.get('/friends/list'),
        api.get('/friends/requests'),
      ])
      setFriends(friendsRes.data.data)
      setRequests(requestsRes.data.data)

      // 加载好友的消费动态
      if (friendsRes.data.data.length > 0) {
        const allExpenses: FriendExpense[] = []
        for (const friend of friendsRes.data.data as Friend[]) {
          try {
            const expRes = await api.get(`/friends/${friend.id}/expenses`)
            const friendExpenses = (expRes.data.data.expenses || []).map((e: FriendExpense) => ({
              ...e,
              friend_nickname: friend.nickname || friend.username,
            }))
            allExpenses.push(...friendExpenses)
          } catch {
            // 忽略单个好友加载失败
          }
        }
        // 按日期排序，取最新30条
        allExpenses.sort((a, b) => new Date(b.expense_date).getTime() - new Date(a.expense_date).getTime())
        setTimeline(allExpenses.slice(0, 30))
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }
    try {
      const res = await api.get(`/friends/search?q=${searchQuery}`)
      setSearchResults(res.data.data)
    } catch (err) {
      console.error(err)
    }
  }

  const handleSendRequest = async (friendId: number) => {
    try {
      await api.post('/friends/request', { friend_id: friendId })
      alert('好友请求已发送!')
      loadAll()
    } catch (err) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || '发送失败'
      alert(msg)
    }
  }

  const handleAccept = async (requestId: number) => {
    try {
      await api.post(`/friends/${requestId}/accept`)
      loadAll()
    } catch (err) {
      console.error(err)
    }
  }

  const handleReject = async (requestId: number) => {
    try {
      await api.delete(`/friends/${requestId}`)
      loadAll()
    } catch (err) {
      console.error(err)
    }
  }

  const handleRemoveFriend = async (friendId: number) => {
    if (!confirm('确定删除好友吗？')) return
    try {
      await api.delete(`/friends/${friendId}`)
      loadAll()
    } catch (err) {
      console.error(err)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center">
        <div className="animate-bounce-slow text-6xl">🍡</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream-100 flex">
      <Sidebar />

      <main className="flex-1 p-4 lg:p-8 overflow-auto">
        <div className="max-w-5xl mx-auto">
          {/* 标题区 */}
          <div className="mb-8 animate-slide-up">
            <h1 className="font-display font-extrabold text-3xl text-gray-800 mb-1">
              👯 好友动态
            </h1>
            <p className="text-gray-500 font-body">看看小伙伴们最近在消费什么~</p>
          </div>

          {/* Tab 切换 */}
          <div className="flex gap-2 mb-6 bg-white rounded-2xl p-1 shadow-cute animate-slide-up">
            {[
              { key: 'friends', label: '💝 我的好友', count: friends.length },
              { key: 'requests', label: '📬 好友请求', count: requests.received.length + requests.sent.length },
              { key: 'discover', label: '🔍 发现朋友', count: 0 },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                className={`flex-1 px-4 py-2.5 rounded-xl font-display font-semibold transition-all ${
                  activeTab === tab.key
                    ? 'bg-mint-200 text-mint-500 shadow-sm'
                    : 'text-gray-500 hover:text-mint-400'
                }`}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className="ml-1 px-2 py-0.5 text-xs bg-coral-200 text-white rounded-full">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* 好友列表 + 动态时间线 */}
          {activeTab === 'friends' && (
            <div className="grid lg:grid-cols-3 gap-6">
              {/* 好友列表 */}
              <div className="lg:col-span-1 card-cute animate-slide-up">
                <h3 className="font-display font-bold text-lg mb-4">💕 好友列表</h3>
                {friends.length === 0 ? (
                  <div className="text-center py-8">
                    <span className="text-4xl animate-float">🦊</span>
                    <p className="text-gray-400 mt-2 text-sm">还没有好友哦~</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {friends.map((friend) => (
                      <FriendItem
                        key={friend.id}
                        friend={friend}
                        onRemove={() => handleRemoveFriend(friend.id)}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* 动态时间线 */}
              <div className="lg:col-span-2 card-cute animate-slide-up" style={{ animationDelay: '0.1s' }}>
                <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
                  <Heart className="text-coral-200" size={18} /> 好友消费动态
                </h3>
                {timeline.length === 0 ? (
                  <div className="text-center py-8">
                    <span className="text-5xl animate-float">📭</span>
                    <p className="text-gray-400 mt-2 text-sm">暂无好友动态</p>
                    <p className="text-gray-300 text-xs">添加好友后就能看到他们的消费啦~</p>
                  </div>
                ) : (
                  <div className="relative pl-6">
                    <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-gradient-to-b from-mint-200 via-coral-200 to-lemon-200 rounded-full" />
                    {timeline.map((exp, idx) => (
                      <div
                        key={exp.id}
                        className="relative mb-6 animate-slide-up"
                        style={{ animationDelay: `${idx * 50}ms` }}
                      >
                        <div className="absolute -left-[22px] w-4 h-4 rounded-full bg-mint-200 border-4 border-white shadow-sm" />
                        <div className="flex items-center gap-3 p-3 rounded-2xl bg-cream-50 hover:bg-mint-50 transition-all">
                          <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-xl">
                            {exp.category_emoji}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-500">
                              <span className="font-display font-bold text-mint-500">
                                {exp.friend_nickname}
                              </span>
                              <span className="mx-1">在</span>
                              <span className="font-semibold">{exp.category}</span>
                              <span className="mx-1">花了</span>
                              <span className="font-bold text-coral-300">¥{exp.amount.toFixed(2)}</span>
                            </p>
                            {exp.description && (
                              <p className="text-xs text-gray-400 truncate">{exp.description}</p>
                            )}
                          </div>
                          <span className="text-xs text-gray-400 flex-shrink-0">{exp.expense_date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 好友请求 */}
          {activeTab === 'requests' && (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="card-cute animate-slide-up">
                <h3 className="font-display font-bold text-lg mb-4">📨 收到的请求</h3>
                {requests.received.length === 0 ? (
                  <div className="text-center py-8">
                    <span className="text-4xl">📭</span>
                    <p className="text-gray-400 mt-2 text-sm">没有收到请求</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {requests.received.map((req) => (
                      <div key={req.id} className="flex items-center gap-3 p-3 rounded-2xl bg-cream-50">
                        <img src={req.avatar_url} alt="" className="w-10 h-10 rounded-xl bg-white" />
                        <div className="flex-1 min-w-0">
                          <p className="font-display font-bold truncate">{req.nickname}</p>
                          <p className="text-xs text-gray-400">@{req.username}</p>
                        </div>
                        <button
                          onClick={() => handleAccept(req.id)}
                          className="p-2 rounded-xl bg-mint-200 text-mint-500 hover:bg-mint-300 transition-colors"
                        >
                          <Check size={18} />
                        </button>
                        <button
                          onClick={() => handleReject(req.id)}
                          className="p-2 rounded-xl bg-coral-100 text-coral-300 hover:bg-coral-200 transition-colors"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-cute animate-slide-up" style={{ animationDelay: '0.1s' }}>
                <h3 className="font-display font-bold text-lg mb-4">📤 发送的请求</h3>
                {requests.sent.length === 0 ? (
                  <div className="text-center py-8">
                    <span className="text-4xl">📤</span>
                    <p className="text-gray-400 mt-2 text-sm">没有发送请求</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {requests.sent.map((req) => (
                      <div key={req.id} className="flex items-center gap-3 p-3 rounded-2xl bg-cream-50">
                        <img src={req.avatar_url} alt="" className="w-10 h-10 rounded-xl bg-white" />
                        <div className="flex-1 min-w-0">
                          <p className="font-display font-bold truncate">{req.nickname}</p>
                          <p className="text-xs text-gray-400">@{req.username}</p>
                        </div>
                        <span className="text-xs text-lemon-300 px-2 py-1 rounded-full bg-lemon-100 font-semibold">
                          等待中
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 发现朋友 */}
          {activeTab === 'discover' && (
            <div className="card-cute animate-slide-up">
              <h3 className="font-display font-bold text-lg mb-4">🔍 搜索新朋友</h3>
              <div className="flex gap-3 mb-6">
                <div className="relative flex-1">
                  <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="输入用户名搜索..."
                    className="input-cute pl-12"
                  />
                </div>
                <button onClick={handleSearch} className="btn-primary">
                  <Search size={20} /> 搜索
                </button>
              </div>

              {searchResults.length > 0 && (
                <div className="space-y-3">
                  {searchResults.map((user) => (
                    <div key={user.id} className="flex items-center gap-3 p-3 rounded-2xl bg-cream-50">
                      <img src={user.avatar_url} alt="" className="w-12 h-12 rounded-xl bg-white" />
                      <div className="flex-1 min-w-0">
                        <p className="font-display font-bold truncate">{user.nickname}</p>
                        <p className="text-xs text-gray-400">@{user.username}</p>
                      </div>
                      <button
                        onClick={() => handleSendRequest(user.id)}
                        className="btn-secondary py-2 px-4 text-sm"
                      >
                        <UserPlus size={16} /> 添加
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function FriendItem({ friend, onRemove }: { friend: Friend; onRemove: () => void }) {
  return (
    <div className="group flex items-center gap-3 p-3 rounded-2xl bg-cream-50 hover:bg-mint-50 transition-all">
      <img src={friend.avatar_url} alt="" className="w-10 h-10 rounded-xl bg-white" />
      <div className="flex-1 min-w-0">
        <p className="font-display font-bold truncate">{friend.nickname}</p>
        <p className="text-xs text-gray-400 truncate">@{friend.username}</p>
      </div>
      <button
        onClick={onRemove}
        className="opacity-0 group-hover:opacity-100 text-xs text-coral-300 hover:underline transition-all"
      >
        删除
      </button>
    </div>
  )
}
