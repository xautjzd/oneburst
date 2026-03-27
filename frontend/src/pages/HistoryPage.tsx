import { useEffect, useState } from 'react'
import { apiGet } from '../api/client'
import { PLATFORM_LABELS } from '../types'
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer } from 'recharts'

interface HistoryItem {
  id: string
  topic: string
  goal: string
  platforms: string[]
  created_at: string
}

interface ScoreDimension {
  name: string
  label: string
  weight: number
  score: number
  suggestions: string[]
}

interface ScoreDetail {
  total: number
  grade: string
  dimensions: ScoreDimension[]
}

interface ContentDetail {
  id: string
  platform: string
  version: string
  title: string
  body: string
  tags: string[]
  cta: string
  model_used: string | null
  score: ScoreDetail | null
}

interface HistoryDetail extends HistoryItem {
  audience: string
  selling_points: string[]
  llm_model: string | null
  analysis_strength: string
  contents: ContentDetail[]
}

interface HistoryResponse {
  items: HistoryItem[]
  total: number
  page: number
  size: number
}

export function HistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<HistoryDetail | null>(null)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
    const [activePlatform, setActivePlatform] = useState('')
    const [showRadar, setShowRadar] = useState(false)
  const [radarScore, setRadarScore] = useState<{ total: number; grade: string; dimensions: ScoreDimension[] } | null>(null)

  const size = 10

  const loadHistory = (pageNum: number, searchText: string = '') => {
    const isSearch = searchText !== '' || search !== ''
    setSearching(isSearch)
    const params = new URLSearchParams({ page: pageNum.toString(), size: size.toString() })
    if (searchText) params.append('search', searchText)
    apiGet<HistoryResponse>(`/history?${params}`).then((res) => {
      setHistory(res.items)
      setTotal(res.total)
      setPage(res.page)
      if (isSearch) {
        setSearching(false)
      } else {
        setLoading(false)
      }
    }).catch(() => {
      if (isSearch) {
        setSearching(false)
      } else {
        setLoading(false)
      }
    })
  }

  useEffect(() => {
    loadHistory(1)
  }, [])

  const handleSearch = () => {
    setSearch(searchInput)
    loadHistory(1, searchInput)
  }

  const handlePageChange = (newPage: number) => {
    loadHistory(newPage, search)
  }

  const totalPages = Math.ceil(total / size)

  const loadDetail = (id: string) => {
    apiGet<HistoryDetail>(`/history/${id}`).then((res) => {
      setSelectedRecord(res)
      if (res.contents && res.contents.length > 0) {
        const platforms = Object.keys(res.contents.reduce((acc, c) => {
          if (c.platform) {
            if (!acc[c.platform]) acc[c.platform] = []
            acc[c.platform].push(c)
          }
          return acc
        }, {} as Record<string, typeof res.contents>))
        if (platforms.length > 0) {
          setActivePlatform(platforms[0])
        }
      }
    })
  }

  const handleBack = () => {
    setSelectedRecord(null)
    setActivePlatform('')
    setShowRadar(false)
  }

  const openScoreDetail = (score: { total: number; grade: string; dimensions: ScoreDimension[] }) => {
    setRadarScore(score)
    setShowRadar(true)
  }

  const closeScoreDetail = () => {
    setShowRadar(false)
    setRadarScore(null)
  }

  if (selectedRecord) {
    if (!selectedRecord.contents || selectedRecord.contents.length === 0) {
      return (
        <div style={{ padding: 'var(--space-6)', maxWidth: 900, margin: '0 auto', height: 'calc(100vh - 80px)', overflowY: 'auto', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <style>{`div::-webkit-scrollbar { display: none; }`}</style>
          <button onClick={handleBack} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', cursor: 'pointer', background: 'none', border: 'none' }}>
            ← 返回列表
          </button>
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--neutral-900)' }}>{selectedRecord.topic}</h2>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)', marginTop: 'var(--space-2)' }}>暂无内容数据</p>
        </div>
      )
    }

    const platformTabs = selectedRecord.contents.reduce((acc, c) => {
      if (!c.platform) return acc
      if (!acc[c.platform]) acc[c.platform] = []
      acc[c.platform].push(c)
      return acc
    }, {} as Record<string, typeof selectedRecord.contents>)
    const platforms = Object.keys(platformTabs)
    const currentContents = activePlatform ? platformTabs[activePlatform] : []

    return (
      <>
        <div style={{ padding: 'var(--space-6)', maxWidth: 900, margin: '0 auto', height: 'calc(100vh - 80px)', overflowY: 'auto', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <style>{`div::-webkit-scrollbar { display: none; }`}</style>
          <button onClick={handleBack} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', cursor: 'pointer', background: 'none', border: 'none' }}>
            ← 返回列表
          </button>
          <div style={{ textAlign: 'center', marginBottom: 'var(--space-4)' }}>
            <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--neutral-900)', marginBottom: 'var(--space-1)' }}>{selectedRecord.topic}</h2>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)' }}>{new Date(selectedRecord.created_at).toLocaleString('zh-CN')}</p>
          </div>
          
          <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', borderBottom: '1px solid var(--border)', justifyContent: 'center' }}>
            {platforms.map((p) => (
              <button key={p} onClick={() => setActivePlatform(p)} style={{ padding: 'var(--space-3) var(--space-5)', fontSize: 'var(--text-sm)', fontWeight: activePlatform === p ? 600 : 400, color: activePlatform === p ? 'var(--primary-600)' : 'var(--neutral-500)', background: 'none', border: 'none', borderBottom: activePlatform === p ? '2px solid var(--primary-500)' : '2px solid transparent', cursor: 'pointer', marginBottom: '-1px' }}>
                {PLATFORM_LABELS[p as keyof typeof PLATFORM_LABELS] || p}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4" style={{ paddingBottom: 'var(--space-10)' }}>
            {currentContents.map((content) => (
              <div key={content.id} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-6)' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
                  <h3 style={{ fontWeight: 700, color: 'var(--neutral-900)', flex: 1 }}>{content.title}</h3>
                  {content.score && content.score.dimensions.length > 0 && (
                    <div onClick={() => openScoreDetail(content.score!)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 'var(--space-2) var(--space-3)', background: 'var(--primary-50)', borderRadius: 'var(--radius-md)', cursor: 'pointer', minWidth: 60 }}>
                      <span style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--primary-600)' }}>{content.score.total}</span>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--primary-500)' }}>{content.score.grade}级</span>
                      <span style={{ fontSize: '10px', color: 'var(--neutral-400)', marginTop: 2 }}>查看详情</span>
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-700)', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{content.body}</div>
                {content.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2" style={{ marginTop: 'var(--space-4)' }}>
                    {content.tags.map((t) => (<span key={t} style={{ fontSize: 'var(--text-xs)', padding: '2px 8px', borderRadius: 'var(--radius-sm)', background: 'var(--neutral-100)', color: 'var(--neutral-500)' }}>#{t}</span>))}
                  </div>
                )}
                {content.cta && (
                  <div style={{ marginTop: 'var(--space-4)', padding: 'var(--space-3)', background: 'var(--primary-50)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)', color: 'var(--primary-700)' }}>行动号召: {content.cta}</div>
                )}
              </div>
            ))}
            {(!currentContents[0]?.score || currentContents[0]?.score.dimensions.length === 0) && currentContents.length > 0 && (
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-6)', fontSize: 'var(--text-sm)', color: 'var(--neutral-400)' }}>暂无评分数据</div>
            )}
          </div>
        </div>

        {showRadar && radarScore && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }} onClick={closeScoreDetail}>
            <div style={{ background: 'white', borderRadius: 'var(--radius-xl)', padding: 'var(--space-6)', maxWidth: 600, width: '90%', maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
                <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--neutral-900)' }}>质量评分详情</h3>
                <button onClick={closeScoreDetail} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 'var(--space-1)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--neutral-400)" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 'var(--space-3) var(--space-5)', background: 'var(--primary-50)', borderRadius: 'var(--radius-lg)' }}>
                  <span style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--primary-600)' }}>{radarScore.total}</span>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)' }}>总分</span>
                </div>
                <span style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--neutral-800)' }}>等级: {radarScore.grade}</span>
              </div>
              <div style={{ width: '100%', height: 320, marginBottom: 'var(--space-5)' }}>
                <ResponsiveContainer width="100%" height={320}>
                  <RadarChart width={320} height={320} data={radarScore.dimensions.map(d => ({ subject: `${d.label}\n${d.score}/100`, score: d.score, fullMark: 10 }))}>
                    <PolarGrid stroke="var(--border)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 13, fill: 'var(--neutral-700)' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 10]} tick={{ fontSize: 10, fill: 'var(--neutral-400)' }} />
                    <Radar name="评分" dataKey="score" stroke="var(--primary-500)" fill="var(--primary-500)" fillOpacity={0.3} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              {radarScore.dimensions.some(d => d.suggestions && d.suggestions.length > 0) && (
                <div>
                  <h4 style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--neutral-800)', marginBottom: 'var(--space-3)' }}>改进建议</h4>
                  {radarScore.dimensions.filter(d => d.suggestions && d.suggestions.length > 0).map((d) => (
                    <div key={d.name} style={{ marginBottom: 'var(--space-3)', padding: 'var(--space-3)', background: 'var(--neutral-50)', borderRadius: 'var(--radius-md)' }}>
                      <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--neutral-700)', marginBottom: 'var(--space-1)' }}>{d.label} (得分: {d.score})</div>
                      <ul style={{ margin: 0, paddingLeft: 'var(--space-4)', fontSize: 'var(--text-xs)', color: 'var(--neutral-600)' }}>
                        {d.suggestions.map((s, i) => (<li key={i} style={{ marginBottom: 'var(--space-1)' }}>{s}</li>))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </>
    )
  }

  if (loading) {
    return (
      <div style={{ padding: 'var(--space-10)', maxWidth: 720, margin: '0 auto' }}>
        <h2 style={{ fontSize: 'var(--text-page-title)', fontWeight: 700, color: 'var(--neutral-900)', marginBottom: 'var(--space-8)' }}>历史记录</h2>
        <div className="flex items-center justify-center" style={{ paddingTop: 'var(--space-12)' }}>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
        </div>
      </div>
    )
  }

  if (history.length === 0) {
    return (
      <div style={{ padding: 'var(--space-10)', maxWidth: 720, margin: '0 auto' }}>
        <h2 style={{ fontSize: 'var(--text-page-title)', fontWeight: 700, color: 'var(--neutral-900)', marginBottom: 'var(--space-8)' }}>历史记录</h2>
        <div className="flex flex-col items-center justify-center" style={{ paddingTop: 'var(--space-12)', paddingBottom: 'var(--space-12)' }}>
          <div className="flex items-center justify-center" style={{ width: 64, height: 64, borderRadius: 'var(--radius-xl)', background: 'var(--neutral-100)', marginBottom: 'var(--space-5)' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--neutral-300)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
          <h3 style={{ fontSize: 'var(--text-section)', fontWeight: 600, color: 'var(--neutral-500)', marginBottom: 'var(--space-2)' }}>暂无生成记录</h3>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-400)' }}>生成内容后将自动保存到这里</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: 'var(--space-10)', maxWidth: 720, margin: '0 auto' }}>
      <h2 style={{ fontSize: 'var(--text-page-title)', fontWeight: 700, color: 'var(--neutral-900)', marginBottom: 'var(--space-8)' }}>历史记录</h2>
      <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
        <input type="text" placeholder="搜索标题..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} style={{ flex: 1, padding: 'var(--space-3) var(--space-4)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)', outline: 'none' }} />
        <button onClick={handleSearch} style={{ padding: 'var(--space-3) var(--space-5)', background: 'var(--primary-500)', color: 'white', border: 'none', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)', cursor: 'pointer' }}>搜索</button>
      </div>
      <div className="flex flex-col gap-3" style={{ position: 'relative' }}>
        {searching && (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(255,255,255,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500" />
          </div>
        )}
        {history.map((item) => (
          <div key={item.id} onClick={() => loadDetail(item.id)} style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, color: 'var(--neutral-900)', fontSize: 'var(--text-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.topic}</div>
                <div className="flex items-center gap-2" style={{ marginTop: 'var(--space-1)' }}>
                  {item.platforms.map((p) => (<span key={p} style={{ fontSize: 'var(--text-xs)', padding: '1px 6px', borderRadius: 'var(--radius-sm)', background: 'var(--primary-50)', color: 'var(--primary-600)' }}>{PLATFORM_LABELS[p as keyof typeof PLATFORM_LABELS] || p}</span>))}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexShrink: 0 }}>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)' }}>{new Date(item.created_at).toLocaleDateString('zh-CN')}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--neutral-300)" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
              </div>
            </div>
          </div>
        ))}
      </div>
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
          <button onClick={() => handlePageChange(page - 1)} disabled={page <= 1} style={{ padding: 'var(--space-2) var(--space-4)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: page <= 1 ? 'var(--neutral-100)' : 'white', color: page <= 1 ? 'var(--neutral-300)' : 'var(--neutral-700)', cursor: page <= 1 ? 'not-allowed' : 'pointer', fontSize: 'var(--text-sm)' }}>上一页</button>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)' }}>{page} / {totalPages}</span>
          <button onClick={() => handlePageChange(page + 1)} disabled={page >= totalPages} style={{ padding: 'var(--space-2) var(--space-4)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: page >= totalPages ? 'var(--neutral-100)' : 'white', color: page >= totalPages ? 'var(--neutral-300)' : 'var(--neutral-700)', cursor: page >= totalPages ? 'not-allowed' : 'pointer', fontSize: 'var(--text-sm)' }}>下一页</button>
        </div>
      )}
    </div>
  )
}