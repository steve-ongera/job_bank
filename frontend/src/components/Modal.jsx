// src/components/Modal.jsx  (use inside portal pages)
import { useEffect, useRef, useState } from 'react'

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

export default function Modal({ open, ...props }) {
  // Mounted only while open, so each new modal starts in the centre
  return open ? <Dialog {...props} /> : null
}

function Dialog({ title, size = '', onClose, footer, children }) {
  const box = useRef(null)
  const drag = useRef(null)
  const [position, setPosition] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const key = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  const startDrag = e => {
    // Left button or touch only; no dragging on the close button or the phone bottom sheet
    if (e.button !== 0 || e.target.closest('button') || window.matchMedia('(max-width: 640px)').matches) return
    const rect = box.current.getBoundingClientRect()
    // The portal is zoomed on desktop, so convert screen pixels to CSS pixels
    const scale = rect.width / box.current.offsetWidth || 1
    drag.current = { startX: e.clientX, startY: e.clientY, origin: position, rect, scale }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const move = e => {
    const d = drag.current
    if (!d) return
    // Keep part of the top bar on screen so the modal can always be grabbed again
    const dx = clamp(e.clientX - d.startX, 80 - d.rect.right, window.innerWidth - 80 - d.rect.left)
    const dy = clamp(e.clientY - d.startY, -d.rect.top, window.innerHeight - 40 - d.rect.top)
    setPosition({ x: d.origin.x + dx / d.scale, y: d.origin.y + dy / d.scale })
  }

  const stopDrag = () => { drag.current = null }

  return <div className="modal" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div
      ref={box}
      className={`modal__box${size ? ` modal__box--${size}` : ''}`}
      style={{ translate: `${position.x}px ${position.y}px` }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="modal__head modal__head--drag"
        onPointerDown={startDrag}
        onPointerMove={move}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onLostPointerCapture={stopDrag}
        onDoubleClick={() => setPosition({ x: 0, y: 0 })}
      >
        <h2 className="modal__title">{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose}><i className="bi bi-x-lg" /></button>
      </div>
      <div className="modal__body">{children}</div>
      {footer && <div className="modal__foot">{footer}</div>}
    </div>
  </div>
}