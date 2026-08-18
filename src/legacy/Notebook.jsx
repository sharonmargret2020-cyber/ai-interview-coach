import { useEffect, useRef, useState } from 'react'
import { getNotes } from '../data/roleNotes'
import { CATEGORIES } from '../data/categories'

// A page-turning notebook: flip fixed pages, annotate with pen/highlighter/
// eraser, type notes, add blank pages, download as PDF.

const CANVAS_W = 680
const CANVAS_H = 900

// --- Drawing layer for one page (remounts per page via `key`) ---------------
// Each stroke is drawn in ONE pass over a snapshot of the page, so highlighter
// strokes don't darken where the path overlaps itself.
function DrawLayer({ tool, color, saved, onChange }) {
  const ref = useRef(null)
  const base = useRef(null) // offscreen snapshot taken when a stroke starts
  const pts = useRef([])
  const drawing = useRef(false)
  const active = tool === 'pen' || tool === 'highlighter' || tool === 'eraser'

  useEffect(() => {
    const c = ref.current
    const ctx = c.getContext('2d')
    ctx.clearRect(0, 0, c.width, c.height)
    if (saved) {
      const img = new Image()
      img.onload = () => ctx.drawImage(img, 0, 0, c.width, c.height)
      img.src = saved
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function pos(e) {
    const rect = ref.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) * CANVAS_W) / rect.width,
      y: ((e.clientY - rect.top) * CANVAS_H) / rect.height,
    }
  }

  function style(ctx) {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (tool === 'pen') {
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.strokeStyle = color
      ctx.lineWidth = 2.5
    } else if (tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 0.35
      ctx.strokeStyle = '#fde047'
      ctx.lineWidth = 22
    } else if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.globalAlpha = 1
      ctx.lineWidth = 30
    }
  }

  function redraw() {
    const ctx = ref.current.getContext('2d')
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)
    if (base.current) ctx.drawImage(base.current, 0, 0)
    const p = pts.current
    if (p.length) {
      style(ctx)
      ctx.beginPath()
      ctx.moveTo(p[0].x, p[0].y)
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y)
      if (p.length === 1) ctx.lineTo(p[0].x + 0.1, p[0].y + 0.1)
      ctx.stroke()
    }
  }

  function down(e) {
    if (!active) return
    const c = ref.current
    const off = document.createElement('canvas')
    off.width = c.width
    off.height = c.height
    off.getContext('2d').drawImage(c, 0, 0)
    base.current = off
    pts.current = [pos(e)]
    drawing.current = true
    c.setPointerCapture?.(e.pointerId)
    redraw()
  }
  function move(e) {
    if (!drawing.current) return
    pts.current.push(pos(e))
    redraw()
  }
  function up() {
    if (!drawing.current) return
    drawing.current = false
    onChange(ref.current.toDataURL())
    base.current = null
    pts.current = []
  }

  return (
    <canvas
      ref={ref}
      width={CANVAS_W}
      height={CANVAS_H}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerLeave={up}
      className="nb-canvas"
      style={{
        pointerEvents: active ? 'auto' : 'none',
        cursor: active ? 'crosshair' : 'default',
      }}
    />
  )
}

export default function Notebook({ role, name, tutorMessages = [], onBack }) {
  const notes = getNotes(role)
  const meta = CATEGORIES.find((c) => c.name === role)

  const qa = []
  for (let i = 0; i < tutorMessages.length; i++) {
    if (tutorMessages[i].role === 'user') {
      qa.push({
        q: tutorMessages[i].text,
        a: tutorMessages[i + 1]?.role === 'model' ? tutorMessages[i + 1].text : '',
      })
    }
  }

  const contentPages = [
    {
      title: `${role} — Prep Notebook`,
      cover: true,
      body: (
        <>
          {name && <p className="nb-by">Prepared for {name}</p>}
          <h3 className="nb-h3">Overview</h3>
          <p className="nb-p">{notes.overview}</p>
        </>
      ),
    },
  ]
  notes.topics.forEach((t) => {
    contentPages.push({
      title: t.title,
      body: (
        <ul className="nb-list">
          {t.points.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      ),
    })
  })
  contentPages.push({
    title: 'Common Questions',
    body: (
      <ol className="nb-list nb-ol">
        {notes.questions.map((q, i) => (
          <li key={i}>{q}</li>
        ))}
      </ol>
    ),
  })
  contentPages.push({
    title: 'Quick Tips',
    body: (
      <ul className="nb-list">
        {notes.tips.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    ),
  })
  qa.forEach((item, idx) => {
    contentPages.push({
      title: `Tutor Q&A ${idx + 1}`,
      body: (
        <div className="nb-block">
          <p className="nb-q">Q: {item.q}</p>
          {item.a && <p className="nb-a">A: {item.a}</p>}
        </div>
      ),
    })
  })

  const [blankCount, setBlankCount] = useState(1)
  const [page, setPage] = useState(0)
  const [tool, setTool] = useState('type')
  const [penColor, setPenColor] = useState('#1d4ed8')
  const [drawings, setDrawings] = useState({})
  const [typed, setTyped] = useState({})

  const pages = [
    ...contentPages,
    ...Array.from({ length: blankCount }, (_, i) => ({ title: `My Notes ${i + 1}`, blank: true })),
  ]
  const last = pages.length - 1
  const go = (d) => setPage((p) => Math.min(last, Math.max(0, p + d)))

  function addPage() {
    setPage(pages.length)
    setBlankCount((c) => c + 1)
  }

  const tools = [
    { k: 'type', icon: '⌨️', label: 'Type' },
    { k: 'pen', icon: '✏️', label: 'Pen' },
    { k: 'highlighter', icon: '🖍️', label: 'Highlight' },
    { k: 'eraser', icon: '🧽', label: 'Eraser' },
  ]

  return (
    <div className="animate-fade-up space-y-4">
      {/* Top controls — Add page lives here */}
      <div className="no-print flex items-center justify-between gap-2">
        <button onClick={onBack} className="text-xs text-white/40 hover:text-white/70">
          ← Back
        </button>
        <div className="flex items-center gap-2">
          <button onClick={addPage} className="btn-ghost text-sm" title="Add a blank page">
            ➕ Add page
          </button>
          <button className="btn-primary" onClick={() => window.print()}>
            ⬇ Download PDF
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="no-print glass flex flex-wrap items-center gap-2 p-3">
        {tools.map((t) => (
          <button
            key={t.k}
            onClick={() => setTool(t.k)}
            className={`btn px-3 py-2 text-sm ${
              tool === t.k ? 'bg-violet-500/30 text-white' : 'btn-ghost'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
        {tool === 'pen' && (
          <span className="ml-1 flex items-center gap-1">
            {['#1d4ed8', '#dc2626', '#16a34a', '#111827'].map((c) => (
              <button
                key={c}
                onClick={() => setPenColor(c)}
                title="Pen color"
                style={{ background: c }}
                className={`h-6 w-6 rounded-full border-2 ${
                  penColor === c ? 'border-white' : 'border-white/30'
                }`}
              />
            ))}
          </span>
        )}
        <button
          onClick={() => setDrawings((d) => ({ ...d, [page]: null }))}
          className="btn-ghost ml-auto px-3 py-2 text-sm"
        >
          ✖ Clear marks
        </button>
      </div>

      {/* Previous (left) — Page — Next (right) */}
      <div className="flex items-center gap-2 sm:gap-4">
        <button
          onClick={() => go(-1)}
          disabled={page === 0}
          aria-label="Previous page"
          className="no-print glass grid h-12 w-12 shrink-0 place-items-center rounded-full text-xl transition hover:bg-white/10 disabled:opacity-25"
        >
          ◀
        </button>

        <div className="nb-stage flex-1">
          <div key={page} className="nb-sheet notebook-sheet">
            <h2 className="nb-title">
              {page === 0 ? (meta?.emoji || '📓') + ' ' : ''}
              {pages[page].title}
            </h2>
            <div className="nb-content">
              {pages[page].blank ? (
                <textarea
                  value={typed[page] || ''}
                  onChange={(e) => setTyped((t) => ({ ...t, [page]: e.target.value }))}
                  placeholder="Type your own notes here… (or pick Pen/Highlighter above)"
                  className="nb-textarea"
                />
              ) : (
                pages[page].body
              )}
            </div>
            <DrawLayer
              key={'draw-' + page}
              tool={tool}
              color={penColor}
              saved={drawings[page]}
              onChange={(url) => setDrawings((d) => ({ ...d, [page]: url }))}
            />
          </div>
        </div>

        <button
          onClick={() => go(1)}
          disabled={page === last}
          aria-label="Next page"
          className="no-print glass grid h-12 w-12 shrink-0 place-items-center rounded-full text-xl transition hover:bg-white/10 disabled:opacity-25"
        >
          ▶
        </button>
      </div>

      <p className="no-print text-center text-xs text-white/50">
        Page {page + 1} of {pages.length}
      </p>

      {/* Hidden print container: ALL pages with marks + typed notes */}
      <div className="notebook-print" aria-hidden="true">
        {pages.map((pg, i) => (
          <div key={i} className="nb-print-page notebook-sheet">
            <h2 className="nb-title">{pg.title}</h2>
            <div className="nb-content">
              {pg.blank ? <pre className="nb-typed">{typed[i] || ''}</pre> : pg.body}
            </div>
            {drawings[i] && <img src={drawings[i]} alt="" className="nb-mark-overlay" />}
          </div>
        ))}
      </div>
    </div>
  )
}
