import React, { useState, useRef } from 'react'
import { Upload, Image as ImageIcon, X, Loader2, AlertCircle } from 'lucide-react'
import { useHistoryStore } from '../context/HistoryContext'

function ImageUpload({ onResult }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef(null)
  const { addEntry } = useHistoryStore()

  const handleFile = (selectedFile) => {
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      setFile(selectedFile)
      setError('')
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => setPreview(reader.result)
      reader.readAsDataURL(selectedFile)
    } else {
      setError('Please select a valid image file.')
    }
  }

  const handleFileChange = (e) => {
    handleFile(e.target.files?.[0])
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    handleFile(e.dataTransfer.files?.[0])
  }

  const clearFile = () => {
    setFile(null)
    setPreview(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) {
      setError('Please choose an image first.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('file', file)

      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000'
      const apiUrl = `${baseUrl}/analyze/image`
      const res = await fetch(apiUrl, { method: 'POST', body: formData })
      if (!res.ok) throw new Error('Status ' + res.status)
      const data = await res.json()

      if (Array.isArray(data) && data.length > 0) {
        data.forEach((det) => {
          const plate = det.plate_text || det.plate || det.license || 'Unknown'
          addEntry({
            plate,
            confidence: typeof det.confidence === 'number' ? det.confidence : null,
            source: 'upload',
          })
        })
        onResult?.(data[0])
      } else if (data && !Array.isArray(data)) {
        const plate = data.plate_text || data.plate || data.license || 'Unknown'
        addEntry({
          plate,
          confidence: typeof data.confidence === 'number' ? data.confidence : null,
          source: 'upload',
        })
        onResult?.(data)
      }
    } catch (err) {
      console.error(err)
      setError('Failed to upload image. Check backend API.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Upload Image</h2>
          <p className="text-sm text-zinc-500">Analyze a still image for licence plates</p>
        </div>
        <div className="p-2 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
          <Upload size={20} />
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Drop Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer
            ${isDragging
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-zinc-700 hover:border-zinc-600 hover:bg-zinc-800/30'
            }
            ${preview ? 'p-2' : 'p-8'}
          `}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          {preview ? (
            <div className="relative">
              <img
                src={preview}
                alt="Preview"
                className="w-full max-h-[200px] object-contain rounded-lg"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  clearFile()
                }}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-zinc-900/80 text-zinc-400 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
              <div className="absolute bottom-2 left-2 px-2 py-1 rounded-md bg-zinc-900/80 text-xs text-zinc-300">
                {file?.name}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-zinc-800 flex items-center justify-center mb-3">
                <ImageIcon size={24} className="text-zinc-500" />
              </div>
              <p className="text-zinc-300 font-medium mb-1">
                {isDragging ? 'Drop image here' : 'Click or drag image'}
              </p>
              <p className="text-sm text-zinc-500">
                PNG, JPG, GIF up to 10MB
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 mt-3 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <button
          type="submit"
          className="btn-primary w-full mt-4 flex items-center justify-center gap-2"
          disabled={loading || !file}
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Upload size={18} />
              Upload & Analyze
            </>
          )}
        </button>
      </form>
    </div>
  )
}

export default ImageUpload
