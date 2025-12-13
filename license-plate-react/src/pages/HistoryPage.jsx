import React, { useMemo, useState } from 'react'
import { Clock, Filter, ArrowUpDown, Camera, Upload, PenTool, ScanLine, Trash2 } from 'lucide-react'
import { useHistoryStore } from '../context/HistoryContext'
import { formatTime } from '../utils/timeFormat'

function HistoryPage() {
  const { entries, clearHistory } = useHistoryStore()
  const [sourceFilter, setSourceFilter] = useState('all')
  const [sortDir, setSortDir] = useState('desc')

  const filtered = useMemo(() => {
    let list = [...entries]
    if (sourceFilter !== 'all') {
      list = list.filter((e) => e.source === sourceFilter)
    }
    list.sort((a, b) =>
      sortDir === 'desc'
        ? b.timestamp.localeCompare(a.timestamp)
        : a.timestamp.localeCompare(b.timestamp),
    )
    return list
  }, [entries, sourceFilter, sortDir])

  const getSourceIcon = (source) => {
    switch (source) {
      case 'camera': return <Camera size={14} />
      case 'upload': return <Upload size={14} />
      case 'manual': return <PenTool size={14} />
      default: return null
    }
  }

  const handleClearHistory = () => {
    if (!window.confirm('Clear all detection history from this browser?')) return
    clearHistory()
  }

  return (
    <div className="space-y-6">
      <div className="card">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Clock size={24} />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-zinc-100">Detection History</h1>
              <p className="text-sm text-zinc-500">All detections stored in this browser</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="badge">
              {entries.length} record{entries.length !== 1 ? 's' : ''}
            </span>
            {entries.length > 0 && (
              <button
                type="button"
                className="btn-danger flex items-center gap-2"
                onClick={handleClearHistory}
              >
                <Trash2 size={16} />
                Clear History
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="w-40">
            <label className="label">Source</label>
            <select
              className="select"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
            >
              <option value="all">All Sources</option>
              <option value="camera">Camera</option>
              <option value="upload">Upload</option>
              <option value="manual">Manual</option>
            </select>
          </div>
          <div className="w-40">
            <label className="label">Sort Order</label>
            <select
              className="select"
              value={sortDir}
              onChange={(e) => setSortDir(e.target.value)}
            >
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Table */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mb-4">
              <ScanLine size={28} className="text-zinc-600" />
            </div>
            <p className="text-zinc-400 mb-1">No detection history</p>
            <p className="text-sm text-zinc-600">
              {sourceFilter !== 'all'
                ? 'No records match this filter. Try selecting "All Sources".'
                : 'Use the camera or upload page to scan licence plates.'}
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Plate</th>
                  <th>Confidence</th>
                  <th>Source</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <span className="badge">{e.plate}</span>
                    </td>
                    <td>
                      {e.confidence != null ? (
                        <span className={`font-medium ${
                          e.confidence >= 0.8 ? 'text-green-400' :
                          e.confidence >= 0.5 ? 'text-yellow-400' : 'text-red-400'
                        }`}>
                          {(e.confidence * 100).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-zinc-600">N/A</span>
                      )}
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${
                        e.source === 'camera' ? 'bg-blue-500/15 text-blue-400' :
                        e.source === 'upload' ? 'bg-purple-500/15 text-purple-400' :
                        e.source === 'manual' ? 'bg-zinc-700 text-zinc-400' :
                        'bg-zinc-800 text-zinc-500'
                      }`}>
                        {getSourceIcon(e.source)}
                        {e.source}
                      </span>
                    </td>
                    <td className="text-zinc-400 text-sm">
                      {formatTime(e.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default HistoryPage
