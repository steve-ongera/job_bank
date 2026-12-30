// src/components/CvPreview.jsx
// Shows an applicant's CV inside the page: PDF and .docx preview, .doc download only.
// Requires: npm install docx-preview
import { useEffect, useRef, useState } from 'react'
import { renderAsync } from 'docx-preview'
import { api } from '../services/api'

// Read the first bytes to find the real file type
export async function typeOf(blob) {
  const head = new Uint8Array(await blob.slice(0, 4).arrayBuffer())
  if (head[0] === 0x25 && head[1] === 0x50) return 'pdf'    // %P(DF)
  if (head[0] === 0x50 && head[1] === 0x4b) return 'docx'   // PK (zip)
  return 'doc'
}

// base is 'applications' for admin, 'employer/applications' for employers
export default function CvPreview({ id, name, base = 'applications' }) {
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const frame = useRef(null)

  useEffect(() => {
    let url
    let cancelled = false
    setFile(null)
    setError('')

    async function load() {
      const blob = await api.downloadCv(id, base)
      const type = await typeOf(blob)
      if (cancelled) return
      const mime = type === 'pdf' ? 'application/pdf' : blob.type
      url = URL.createObjectURL(new Blob([blob], { type: mime }))
      setFile({ blob, type, url })
    }
    load().catch(err => !cancelled && setError(err.message))

    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [id, base])

  // Word files are drawn into a sandboxed frame, so nothing inside them can run scripts
  const drawWord = () => {
    const doc = frame.current.contentDocument
    renderAsync(file.blob, doc.body, doc.head, { renderAltChunks: false })
      .catch(() => setError('This Word file cannot be previewed. Please download it.'))
  }

  if (!file) return <p>{error || 'Loading CV...'}</p>

  const box = { width: '100%', height: '60vh', border: '1px solid #e6e8f0', borderRadius: 4 }

  return (
    <div>
      <p>
        <a className="btn" href={file.url} download={`CV-${name}.${file.type}`}>Download CV</a>
      </p>
      {error && <p role="alert">{error}</p>}
      {file.type === 'pdf' && <iframe title={`CV of ${name}`} src={file.url} style={box} />}
      {file.type === 'docx' && (
        <iframe key={file.url} ref={frame} title={`CV of ${name}`} sandbox="allow-same-origin"
          srcDoc="<!doctype html><html><head></head><body></body></html>" onLoad={drawWord} style={box} />
      )}
      {file.type === 'doc' && <p>Old .doc files cannot be previewed in the browser. Download to read it.</p>}
    </div>
  )
}
