import React, { useState } from 'react'
import ImageUpload from '../components/ImageUpload'
import ResultPanel from '../components/ResultPanel'

function UploadPage() {
  const [result, setResult] = useState(null)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <ImageUpload onResult={setResult} />
      <ResultPanel result={result} />
    </div>
  )
}

export default UploadPage
