import { useEffect, useState, useRef } from 'react'
import Sidebar from '../components/Sidebar'
import api from '../lib/api'
import { Plus, Trash2, Search, Upload, X, FileSpreadsheet, Calendar } from 'lucide-react'

interface Expense {
  id: number
  user_id: number
  amount: number
  category: string
  category_emoji: string
  expense_date: string
  description: string
  created_at: string
}

const CATEGORIES = [
  { name: '餐饮', emoji: '🍜' }, { name: '交通', emoji: '🚌' }, { name: '购物', emoji: '🛍️' },
  { name: '娱乐', emoji: '🎮' }, { name: '居住', emoji: '🏠' }, { name: '医疗', emoji: '💊' },
  { name: '教育', emoji: '📚' }, { name: '运动', emoji: '⚽' }, { name: '旅行', emoji: '✈️' },
  { name: '礼物', emoji: '🎁' }, { name: '其他', emoji: '📦' },
]

export default function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [keyword, setKeyword] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadExpenses()
  }, [page, keyword])

  const loadExpenses = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (keyword) params.append('keyword', keyword)
      const res = await api.get(`/expenses?${params}`)
      setExpenses(res.data.data.expenses)
      setTotalPages(res.data.data.totalPages)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除这条记录吗？')) return
    try {
      await api.delete(`/expenses/${id}`)
      loadExpenses()
    } catch (err) {
      console.error(err)
    }
  }

  const handleAddSuccess = () => {
    setShowAddModal(false)
    loadExpenses()
  }

  const handleImportSuccess = () => {
    setShowImportModal(false)
    loadExpenses()
  }

  return (
    <div className="min-h-screen bg-cream-100 flex">
      <Sidebar />

      <main className="flex-1 p-4 lg:p-8 overflow-auto">
        <div className="max-w-5xl mx-auto">
          {/* 标题区 */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8 animate-slide-up">
            <div>
              <h1 className="font-display font-extrabold text-3xl text-gray-800 mb-1">
                💰 消费记录
              </h1>
              <p className="text-gray-500 font-body">管理你的每一笔开销~</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowImportModal(true)} className="btn-secondary">
                <Upload size={20} /> 导入CSV
              </button>
              <button onClick={() => setShowAddModal(true)} className="btn-primary">
                <Plus size={20} /> 记一笔
              </button>
            </div>
          </div>

          {/* 搜索 */}
          <div className="relative mb-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(1) }}
              placeholder="🔍 搜索类别或备注..."
              className="input-cute pl-12"
            />
          </div>

          {/* 记录列表 */}
          <div className="card-cute animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <h3 className="font-display font-bold text-xl mb-4">📋 全部记录</h3>

            {loading ? (
              <div className="text-center py-12 animate-pulse-soft">
                <span className="text-4xl">🍡</span>
                <p className="text-gray-400 mt-2">加载中...</p>
              </div>
            ) : expenses.length === 0 ? (
              <div className="text-center py-12">
                <span className="text-6xl animate-float">📭</span>
                <p className="text-gray-400 mt-4 font-body">还没有消费记录哦~</p>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="btn-primary mt-4"
                >
                  <Plus size={18} /> 立即添加
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {expenses.map((exp, idx) => (
                    <div
                      key={exp.id}
                      className="group flex items-center gap-4 p-4 rounded-2xl bg-cream-50 hover:bg-mint-50 transition-all duration-300 animate-slide-up"
                      style={{ animationDelay: `${idx * 30}ms` }}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-2xl flex-shrink-0">
                        {exp.category_emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-display font-bold text-gray-800">
                            {exp.category}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-lemon-100 text-amber-700 font-semibold">
                            {exp.expense_date}
                          </span>
                        </div>
                        {exp.description && (
                          <p className="text-sm text-gray-500 truncate">{exp.description}</p>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-display font-extrabold text-xl text-coral-300">
                          ¥{exp.amount.toFixed(2)}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDelete(exp.id)}
                        className="p-2 rounded-xl text-gray-300 hover:text-coral-300 hover:bg-coral-100 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>

                {/* 分页 */}
                {totalPages > 1 && (
                  <div className="flex justify-center gap-2 mt-6 pt-6 border-t border-cream-200">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-10 h-10 rounded-xl font-display font-bold transition-all ${
                          page === p
                            ? 'bg-mint-200 text-mint-500 shadow-cute'
                            : 'bg-cream-100 text-gray-500 hover:bg-cream-200'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* 添加记录弹窗 */}
      {showAddModal && (
        <AddExpenseModal
          onClose={() => setShowAddModal(false)}
          onSuccess={handleAddSuccess}
        />
      )}

      {/* CSV导入弹窗 */}
      {showImportModal && (
        <ImportModal
          fileInputRef={fileInputRef}
          onClose={() => setShowImportModal(false)}
          onSuccess={handleImportSuccess}
        />
      )}
    </div>
  )
}

// 添加记录弹窗
function AddExpenseModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void
  onSuccess: () => void
}) {
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0].name)
  const [expenseDate, setExpenseDate] = useState(() => {
    const now = new Date()
    return now.toISOString().slice(0, 10)
  })
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount) return
    setLoading(true)
    try {
      await api.post('/expenses', {
        amount: parseFloat(amount),
        category,
        expense_date: expenseDate,
        description,
      })
      onSuccess()
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-cute-lg p-6 w-full max-w-md animate-scale-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl hover:bg-cream-100 transition-colors"
        >
          <X size={20} />
        </button>

        <h3 className="font-display font-extrabold text-2xl mb-6 text-center">💸 记一笔</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-display font-semibold text-sm text-gray-600 mb-2">💴 金额</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input-cute text-2xl text-center font-display font-bold"
              placeholder="0.00"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block font-display font-semibold text-sm text-gray-600 mb-2">🏷️ 类别</label>
            <div className="grid grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setCategory(cat.name)}
                  className={`p-3 rounded-2xl text-center transition-all ${
                    category === cat.name
                      ? 'bg-mint-200 shadow-cute scale-105'
                      : 'bg-cream-100 hover:bg-cream-200'
                  }`}
                >
                  <span className="text-2xl block">{cat.emoji}</span>
                  <span className="text-xs font-semibold mt-1">{cat.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-display font-semibold text-sm text-gray-600 mb-2">
              <Calendar size={16} className="inline mr-1" /> 日期
            </label>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="input-cute"
              required
            />
          </div>

          <div>
            <label className="block font-display font-semibold text-sm text-gray-600 mb-2">📝 备注（可选）</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-cute"
              placeholder="加点小笔记~"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full disabled:opacity-50"
          >
            {loading ? '保存中...' : '✨ 保存记录'}
          </button>
        </form>
      </div>
    </div>
  )
}

// CSV 导入弹窗
function ImportModal({
  fileInputRef,
  onClose,
  onSuccess,
}: {
  fileInputRef: React.RefObject<HTMLInputElement>
  onClose: () => void
  onSuccess: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ imported: number; failed: number; errors: string[] } | null>(null)

  const handleFile = (f: File) => {
    if (!f.name.endsWith('.csv')) {
      alert('请上传 CSV 文件')
      return
    }
    setFile(f)
    setResult(null)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const handleUpload = async () => {
    if (!file) return
    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await api.post('/expenses/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setResult(res.data.data)
      if (res.data.data.imported > 0) {
        setTimeout(onSuccess, 2000)
      }
    } catch (err) {
      console.error(err)
      alert('导入失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-cute-lg p-6 w-full max-w-md animate-scale-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl hover:bg-cream-100 transition-colors"
        >
          <X size={20} />
        </button>

        <h3 className="font-display font-extrabold text-2xl mb-6 text-center flex items-center justify-center gap-2">
          <FileSpreadsheet /> CSV 批量导入
        </h3>

        {result ? (
          <div className="text-center py-6 animate-pop">
            <div className="text-6xl mb-4">{result.imported > 0 ? '🎉' : '😅'}</div>
            <h4 className="font-display font-bold text-xl mb-2">
              {result.imported > 0 ? '导入成功!' : '没有导入成功'}
            </h4>
            <p className="text-gray-500">
              成功导入 <span className="text-mint-500 font-bold">{result.imported}</span> 条，
              失败 <span className="text-coral-300 font-bold">{result.failed}</span> 条
            </p>
            {result.errors.length > 0 && (
              <div className="mt-4 text-left max-h-32 overflow-auto text-sm text-coral-300">
                {result.errors.map((e, i) => (
                  <p key={i}>⚠️ {e}</p>
                ))}
              </div>
            )}
            {result.imported > 0 && (
              <button onClick={onClose} className="btn-primary mt-4">
                好的
              </button>
            )}
          </div>
        ) : (
          <>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true) }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-4 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all duration-300 ${
                dragActive
                  ? 'border-mint-300 bg-mint-50 scale-105'
                  : 'border-cream-200 hover:border-mint-200 hover:bg-cream-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                hidden
                onChange={(e) => e.target.files && handleFile(e.target.files[0])}
              />
              <div className="text-5xl mb-4 animate-float">📂</div>
              <p className="font-display font-bold text-lg mb-2">
                {file ? file.name : '点击或拖拽文件到这里'}
              </p>
              <p className="text-sm text-gray-400">
                支持 CSV 格式，列名需包含：金额/amount, 类别/category, 日期/date, 备注(可选)
              </p>
            </div>

            <div className="mt-4 text-xs bg-cream-50 rounded-2xl p-4">
              <p className="font-display font-bold mb-2">💡 CSV 格式示例：</p>
              <code className="text-gray-500 block">
                金额,类别,日期,备注
                <br />
                25.50,餐饮,2026-11-27,午餐
                <br />
                100,交通,2026-11-26,加油
              </code>
            </div>

            <button
              onClick={handleUpload}
              disabled={!file || loading}
              className="btn-primary w-full mt-6 disabled:opacity-50"
            >
              {loading ? (
                <span className="animate-pulse-soft">导入中...</span>
              ) : (
                <>🚀 开始导入</>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
