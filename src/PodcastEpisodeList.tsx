import { useState, useEffect, useCallback } from 'react'

interface Episode {
  trackId: number
  trackName: string
  collectionName: string
  releaseDate: string
  artworkUrl60: string
  trackTimeMillis: number
  episodeUrl: string
  description: string
}

interface ITunesResponse {
  resultCount: number
  results: Episode[]
}

type SortOrder = 'desc' | 'asc'

const DEFAULT_TERM = 'javascript'

export default function PodcastEpisodeList() {
  const [episodes, setEpisodes] = useState<Episode[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState(DEFAULT_TERM)
  const [inputValue, setInputValue] = useState(DEFAULT_TERM)
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')

  const fetchEpisodes = useCallback(async (term: string) => {
    setLoading(true)
    setError(null)
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=podcast&entity=podcastEpisode&limit=30`
      const res = await fetch(url)
      if (!res.ok) {
        throw new Error(`请求失败 (HTTP ${res.status})`)
      }
      const data: ITunesResponse = await res.json()
      setEpisodes(data.results)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载播客剧集时出错')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchEpisodes(searchTerm)
  }, [searchTerm, fetchEpisodes])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = inputValue.trim()
    if (trimmed) {
      setSearchTerm(trimmed)
    }
  }

  const toggleSortOrder = () => {
    setSortOrder(prev => (prev === 'desc' ? 'asc' : 'desc'))
  }

  const sortedEpisodes = [...episodes].sort((a, b) => {
    const dateA = new Date(a.releaseDate).getTime()
    const dateB = new Date(b.releaseDate).getTime()
    return sortOrder === 'desc' ? dateB - dateA : dateA - dateB
  })

  const formatDuration = (ms: number) => {
    if (!ms) return '--'
    const minutes = Math.floor(ms / 60000)
    const seconds = Math.floor((ms % 60000) / 1000)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }

  return (
    <div>
      <h1 style={styles.title}>播客剧集列表</h1>

      {/* 搜索栏 */}
      <form onSubmit={handleSearch} style={styles.searchBar}>
        <input
          type="text"
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          placeholder="输入关键词搜索播客剧集..."
          style={styles.searchInput}
        />
        <button type="submit" style={styles.searchButton}>
          搜索
        </button>
      </form>

      {/* 排序控制 */}
      {!loading && !error && episodes.length > 0 && (
        <div style={styles.controls}>
          <span style={styles.resultCount}>
            共 {episodes.length} 条结果
          </span>
          <button onClick={toggleSortOrder} style={styles.sortButton}>
            按发布日期 {sortOrder === 'desc' ? '↓ 最新优先' : '↑ 最早优先'}
          </button>
        </div>
      )}

      {/* 加载中 */}
      {loading && (
        <div style={styles.stateContainer}>
          <div style={styles.spinner} />
          <p style={styles.stateText}>正在加载播客剧集...</p>
        </div>
      )}

      {/* 错误状态 */}
      {error && (
        <div style={{ ...styles.stateContainer, ...styles.errorBox }}>
          <p style={styles.errorText}>出错了: {error}</p>
          <button
            onClick={() => fetchEpisodes(searchTerm)}
            style={styles.retryButton}
          >
            重试
          </button>
        </div>
      )}

      {/* 空结果 */}
      {!loading && !error && episodes.length === 0 && (
        <div style={styles.stateContainer}>
          <p style={styles.emptyIcon}>🔍</p>
          <p style={styles.stateText}>
            没有找到与 "{searchTerm}" 相关的播客剧集
          </p>
          <p style={styles.emptyHint}>请尝试其他关键词</p>
        </div>
      )}

      {/* 剧集列表 */}
      {!loading && !error && sortedEpisodes.length > 0 && (
        <ul style={styles.list}>
          {sortedEpisodes.map(ep => (
            <li key={ep.trackId} style={styles.card}>
              <img
                src={ep.artworkUrl60}
                alt={ep.trackName}
                style={styles.artwork}
              />
              <div style={styles.cardContent}>
                <h3 style={styles.episodeTitle}>{ep.trackName}</h3>
                <p style={styles.collectionName}>{ep.collectionName}</p>
                <div style={styles.meta}>
                  <span>{formatDate(ep.releaseDate)}</span>
                  <span>{formatDuration(ep.trackTimeMillis)}</span>
                </div>
                {ep.description && (
                  <p style={styles.description}>
                    {ep.description.length > 150
                      ? ep.description.slice(0, 150) + '...'
                      : ep.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <style>{spinnerKeyframes}</style>
    </div>
  )
}

const spinnerKeyframes = `
@keyframes spin {
  to { transform: rotate(360deg); }
}
`

const styles: Record<string, React.CSSProperties> = {
  title: {
    fontSize: 24,
    fontWeight: 700,
    textAlign: 'center',
    margin: '0 0 20px',
    color: '#1a1a2e',
  },
  searchBar: {
    display: 'flex',
    gap: 8,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    padding: '10px 14px',
    fontSize: 15,
    border: '1px solid #d0d0d0',
    borderRadius: 8,
    outline: 'none',
  },
  searchButton: {
    padding: '10px 20px',
    fontSize: 15,
    backgroundColor: '#4361ee',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
  controls: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultCount: {
    fontSize: 14,
    color: '#666',
  },
  sortButton: {
    padding: '6px 14px',
    fontSize: 13,
    backgroundColor: '#f0f0f0',
    border: '1px solid #d0d0d0',
    borderRadius: 6,
    cursor: 'pointer',
  },
  stateContainer: {
    textAlign: 'center',
    padding: '40px 20px',
  },
  spinner: {
    width: 36,
    height: 36,
    border: '3px solid #e0e0e0',
    borderTopColor: '#4361ee',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    margin: '0 auto 16px',
  },
  stateText: {
    fontSize: 16,
    color: '#555',
  },
  errorBox: {
    backgroundColor: '#fff5f5',
    borderRadius: 8,
    border: '1px solid #fed7d7',
  },
  errorText: {
    fontSize: 15,
    color: '#c53030',
    marginBottom: 12,
  },
  retryButton: {
    padding: '8px 20px',
    fontSize: 14,
    backgroundColor: '#c53030',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  card: {
    display: 'flex',
    gap: 14,
    padding: 14,
    border: '1px solid #e8e8e8',
    borderRadius: 10,
    backgroundColor: '#fafafa',
  },
  artwork: {
    width: 60,
    height: 60,
    borderRadius: 8,
    objectFit: 'cover',
    flexShrink: 0,
  },
  cardContent: {
    flex: 1,
    minWidth: 0,
  },
  episodeTitle: {
    fontSize: 15,
    fontWeight: 600,
    margin: '0 0 4px',
    color: '#1a1a2e',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  collectionName: {
    fontSize: 13,
    color: '#888',
    margin: '0 0 6px',
  },
  meta: {
    display: 'flex',
    gap: 16,
    fontSize: 12,
    color: '#999',
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    color: '#666',
    lineHeight: 1.5,
    margin: 0,
  },
}
