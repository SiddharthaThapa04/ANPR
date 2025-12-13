import React, { useEffect, useState } from 'react'
import { ScanLine, CalendarDays, Car, Clock, Camera, Upload, PenTool, Wifi, ScanLine as ScanIcon } from 'lucide-react'
import CameraScanner from '../components/CameraScanner'
import RealtimeCameraScanner from '../components/RealtimeCameraScanner'
import ResultPanel from '../components/ResultPanel'
import { DetectionAPI } from '../api/client'
import { formatTime } from '../utils/timeFormat'

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="stat-card group">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">{label}</p>
          <p className="text-3xl font-bold text-zinc-100">{value}</p>
          <p className="text-sm text-zinc-500 mt-1">{sub}</p>
        </div>
        <div className="p-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] group-hover:scale-110 transition-transform">
          <Icon size={24} />
        </div>
      </div>
    </div>
  )
}

function DashboardPage() {
  const [result, setResult] = useState(null)
  const [records, setRecords] = useState([])
  const [stats, setStats] = useState({ total: 0, today: 0, unique: 0 })
  const [loading, setLoading] = useState(true)
  const [scanMode, setScanMode] = useState('realtime') // 'manual' or 'realtime'

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      const data = await DetectionAPI.list({ page: 1, pageSize: 100 })
      const items = data.items || []
      setRecords(items)

      // Calculate stats
      const todayStr = new Date().toISOString().slice(0, 10)
      const today = items.filter((e) => e.timestamp?.slice(0, 10) === todayStr).length
      const unique = new Set(items.map((e) => e.plate)).size

      setStats({
        total: data.total || items.length,
        today,
        unique
      })
    } catch (err) {
      console.error('Failed to load dashboard data', err)
    } finally {
      setLoading(false)
    }
  }

  const latest = records.slice(0, 5)

  const getSourceIcon = (source) => {
    switch (source) {
      case 'camera': return <Camera size={18} className="text-zinc-400" />
      case 'upload': return <Upload size={18} className="text-zinc-400" />
      case 'manual': return <PenTool size={18} className="text-zinc-400" />
      case 'realtime': return <Wifi size={18} className="text-green-400" />
      default: return <ScanLine size={18} className="text-zinc-400" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          icon={ScanLine}
          label="Total Scans"
          value={stats.total}
          sub="All-time detections"
        />
        <StatCard
          icon={CalendarDays}
          label="Today"
          value={stats.today}
          sub="Last 24 hours"
        />
        <StatCard
          icon={Car}
          label="Unique Plates"
          value={stats.unique}
          sub="Distinct plates"
        />
      </div>

      {/* Mode Toggle */}
      <div className="flex items-center justify-center gap-2 p-1 bg-zinc-800/50 rounded-xl w-fit mx-auto">
        <button
          onClick={() => setScanMode('realtime')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            scanMode === 'realtime'
              ? 'bg-[var(--accent)] text-white shadow-lg'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Wifi size={16} />
          Real-Time
        </button>
        <button
          onClick={() => setScanMode('manual')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            scanMode === 'manual'
              ? 'bg-[var(--accent)] text-white shadow-lg'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <ScanIcon size={16} />
          Manual
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Camera Scanner Card - Conditional */}
        {scanMode === 'realtime' ? (
          <RealtimeCameraScanner onResult={setResult} />
        ) : (
          <CameraScanner onResult={setResult} />
        )}

        {/* Result Panel Card */}
        <ResultPanel result={result} />
      </div>

      {/* Recent Detections Card */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Recent Detections</h2>
            <p className="text-sm text-zinc-500">Latest licence plates from database</p>
          </div>
          <div className="p-2 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <Clock size={20} />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--accent)]"></div>
          </div>
        ) : latest.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mb-4">
              <ScanLine size={28} className="text-zinc-600" />
            </div>
            <p className="text-zinc-400 mb-1">No detections yet</p>
            <p className="text-sm text-zinc-600">Use the camera or upload an image to get started</p>
          </div>
        ) : (
          <div className="space-y-2">
            {latest.map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between p-3 rounded-lg bg-surface-elevated hover:bg-surface-hover transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center">
                    {getSourceIcon(e.source)}
                  </div>
                  <div>
                    <p className="font-medium text-zinc-200">{e.plate}</p>
                    <p className="text-xs text-zinc-500">
                      {formatTime(e.timestamp)}
                    </p>
                  </div>
                </div>
                <span className={`badge ${
                  e.source === 'camera' ? 'bg-blue-500/15 text-blue-400' :
                  e.source === 'upload' ? 'bg-purple-500/15 text-purple-400' :
                  e.source === 'manual' ? 'bg-zinc-700 text-zinc-400' :
                  e.source === 'realtime' ? 'bg-green-500/15 text-green-400' :
                  ''
                }`}>
                  {e.source || 'unknown'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default DashboardPage
