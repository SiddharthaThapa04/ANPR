import React from 'react'
import { ScanLine, Percent, Hash, ChevronDown, Image as ImageIcon } from 'lucide-react'

function ResultPanel({ result }) {
  if (!result) {
    return (
      <div className="card h-full">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Detection Result</h2>
            <p className="text-sm text-zinc-500">Capture or upload an image to see results</p>
          </div>
          <div className="p-2 rounded-lg bg-zinc-800 text-zinc-500">
            <ScanLine size={20} />
          </div>
        </div>

        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-20 h-20 rounded-full bg-zinc-800/50 flex items-center justify-center mb-4">
            <ImageIcon size={32} className="text-zinc-600" />
          </div>
          <p className="text-zinc-400 mb-1">No detection data</p>
          <p className="text-sm text-zinc-600 max-w-[240px]">
            Use the camera or upload page to analyze licence plates
          </p>
        </div>
      </div>
    )
  }

  const plate = result.plate_text || result.plate || result.license || 'Unknown'
  const confidence =
    typeof result.confidence === 'number'
      ? (result.confidence * 100).toFixed(1)
      : null

  const list =
    Array.isArray(result.vehicles) && result.vehicles.length ? result.vehicles : plate !== 'Unknown' ? [plate] : []

  // Build image URLs
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
  const croppedPlateUrl = result.cropped_plate_url ? `${baseUrl}${result.cropped_plate_url}` : null
  const annotatedImageUrl = result.annotated_image_url ? `${baseUrl}${result.annotated_image_url}` : null
  const originalImageUrl = result.plate_image_url ? `${baseUrl}${result.plate_image_url}` : null
  const fullImageUrl = annotatedImageUrl || originalImageUrl

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Detection Result</h2>
          <p className="text-sm text-zinc-500">Parsed output from your model</p>
        </div>
        <div className="p-2 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
          <ScanLine size={20} />
        </div>
      </div>

      {/* Full image with detection */}
      {fullImageUrl && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
            {annotatedImageUrl ? 'Detection Preview' : 'Uploaded Image'}
          </p>
          <div className="relative rounded-xl overflow-hidden bg-zinc-900">
            <img
              src={fullImageUrl}
              alt="Detection"
              className="w-full max-h-[300px] object-contain"
            />
            {annotatedImageUrl && (
              <div className="absolute top-2 right-2 px-2 py-1 rounded-md bg-green-500/20 text-green-400 text-xs font-medium">
                Detected
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cropped plate */}
      {croppedPlateUrl && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
            Cropped Plate
          </p>
          <div className="flex justify-center p-4 rounded-xl bg-zinc-900">
            <img
              src={croppedPlateUrl}
              alt="Cropped plate"
              className="max-h-[80px] rounded-lg border-2 border-[var(--accent)]"
            />
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="p-3 rounded-xl bg-surface-elevated text-center">
          <p className="text-xs text-zinc-500 mb-1">Plate</p>
          <p className="text-sm font-bold text-[var(--accent)] truncate">{plate}</p>
        </div>
        <div className="p-3 rounded-xl bg-surface-elevated text-center">
          <p className="text-xs text-zinc-500 mb-1">Confidence</p>
          <p className="text-sm font-bold text-zinc-100">
            {confidence ? `${confidence}%` : 'N/A'}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-surface-elevated text-center">
          <p className="text-xs text-zinc-500 mb-1">Plates</p>
          <p className="text-sm font-bold text-zinc-100">{list.length}</p>
        </div>
      </div>

      {/* Detected plates list */}
      {list.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
            Detected Plates
          </p>
          <div className="space-y-2">
            {list.map((p, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-2 rounded-lg bg-surface-elevated"
              >
                <span className="w-6 h-6 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold">
                  {i + 1}
                </span>
                <span className="font-mono text-sm text-zinc-200">{p}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Raw JSON collapsible */}
      <details className="group">
        <summary className="flex items-center gap-2 cursor-pointer text-sm text-zinc-500 hover:text-zinc-300 transition-colors">
          <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
          Raw JSON (debug)
        </summary>
        <pre className="mt-2 p-3 rounded-lg bg-zinc-900 text-xs text-zinc-400 overflow-auto max-h-[200px] font-mono">
          {JSON.stringify(result, null, 2)}
        </pre>
      </details>
    </div>
  )
}

export default ResultPanel
