import { useRef, useState } from 'react'
import Avatar from '../Avatar'
import { useStagedMessage } from './useStagedMessage'

const MAX_BYTES = 5 * 1024 * 1024 // 5 MB — résumés are tiny; this is generous

// What the user sees while the model reads the application. Analysis is the
// longest wait in the app (~10-20s), so narrate it instead of showing a spinner.
const ANALYSIS_STAGES = [
  'Reading your résumé…',
  'Pulling the real requirements out of the job description…',
  'Comparing the two — what matches, what is missing…',
  'Planning questions for this exact role…',
  'Writing your opening question…',
]

// PDFs go to the model as base64 (it reads them natively, so we need no parser
// library). Text formats are read as plain text.
function readResume(file) {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_BYTES) {
      reject(new Error('That file is over 5 MB — please upload a smaller résumé.'))
      return
    }
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
    const isText = /\.(txt|md|markdown)$/i.test(file.name) || file.type.startsWith('text/')
    if (!isPdf && !isText) {
      reject(new Error('Upload a PDF, .txt or .md file — or paste the text instead.'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that file.'))

    if (isPdf) {
      reader.onload = () => {
        // readAsDataURL gives "data:application/pdf;base64,XXXX" — keep the tail.
        const base64 = String(reader.result).split(',')[1] || ''
        if (!base64) {
          reject(new Error('That PDF looks empty.'))
          return
        }
        resolve({ name: file.name, size: file.size, mimeType: 'application/pdf', data: base64, text: '' })
      }
      reader.readAsDataURL(file)
      return
    }

    reader.onload = () => {
      const content = String(reader.result || '').trim()
      if (!content) {
        reject(new Error('That file has no readable text.'))
        return
      }
      resolve({ name: file.name, size: file.size, mimeType: 'text/plain', data: '', text: content })
    }
    reader.readAsText(file)
  })
}

function Label({ children, hint }) {
  return (
    <div className="mb-2">
      <span className="text-sm font-semibold text-white/85">{children}</span>
      {hint && <span className="mt-0.5 block text-xs leading-snug text-white/35">{hint}</span>}
    </div>
  )
}

export default function CoachSetup({ onStart, loading, providerName, cooldown = 0 }) {
  const [name, setName] = useState('')
  const [level, setLevel] = useState('fresher')
  const [resumeFile, setResumeFile] = useState(null) // { name, size, mimeType, data }
  const [resumeText, setResumeText] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [questionCount, setQuestionCount] = useState(6)
  const [fileError, setFileError] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef(null)

  const stage = useStagedMessage(loading, ANALYSIS_STAGES, 3500)
  const hasResume = Boolean(resumeFile || resumeText.trim())
  const jdWords = jobDescription.trim().split(/\s+/).filter(Boolean).length
  const jdReady = jobDescription.trim().length > 40
  const canStart = hasResume && jdReady && !loading && cooldown === 0

  async function ingest(file) {
    if (!file) return
    setFileError('')
    try {
      const parsed = await readResume(file)
      if (parsed.data) {
        setResumeFile(parsed) // PDF: keep base64, show a chip
      } else {
        setResumeFile(null) // text file: show it so it can be edited
        setResumeText(parsed.text)
      }
    } catch (err) {
      setFileError(err.message)
    }
  }

  async function handlePick(event) {
    await ingest(event.target.files?.[0])
    if (fileInput.current) fileInput.current.value = ''
  }

  function handleDrop(event) {
    event.preventDefault()
    setDragging(false)
    ingest(event.dataTransfer.files?.[0])
  }

  function submit() {
    if (!canStart) return
    onStart({
      name: name.trim(),
      level,
      jobDescription: jobDescription.trim(),
      resumeText: resumeText.trim(),
      // Only PDFs travel as a file; everything else is already text.
      resumeFile: resumeFile?.data
        ? { mimeType: resumeFile.mimeType, data: resumeFile.data }
        : null,
      questionCount,
    })
  }

  return (
    <div className="space-y-6">
      {/* ---- Hero ---- */}
      <div className="grid items-center gap-6 sm:grid-cols-[auto,1fr]">
        <div className="halo mx-auto sm:mx-0">
          <Avatar state={loading ? 'thinking' : 'idle'} size={112} />
        </div>
        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Practise the interview for{' '}
            <span className="text-brand">the job you actually want</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/55 sm:mx-0">
            Give it your résumé and a real job posting. It finds your gaps, asks questions
            written for that role, adapts each one to your last answer, and hands you a
            scored report at the end.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
            <span className="chip-violet">Gap analysis</span>
            <span className="chip-fuchsia">Adaptive questions</span>
            <span className="chip-violet">5-dimension scoring</span>
            <span className="chip-fuchsia">Candidate report</span>
          </div>
        </div>
      </div>

      {/* ---- Form ---- */}
      <div className="glass-lift space-y-7 p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label hint="So the interviewer can address you by name.">Your first name</Label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Priya"
              className="input"
            />
          </div>
          <div>
            <Label hint="Sets how hard the questions get.">Experience level</Label>
            <div className="flex gap-2">
              {[
                { id: 'fresher', label: '🌱 Fresher' },
                { id: 'experienced', label: '🚀 Experienced' },
              ].map((option) => (
                <button
                  key={option.id}
                  onClick={() => setLevel(option.id)}
                  className={`btn flex-1 text-sm ${
                    level === option.id ? 'btn-primary' : 'btn-ghost'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Résumé */}
          <div>
            <Label hint="PDF is read directly by the AI. .txt / .md also work — or just paste.">
              📄 Your résumé
            </Label>

            {resumeFile ? (
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/[0.08] px-4 py-3">
                <span className="text-xl">📎</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-emerald-100">
                    {resumeFile.name}
                  </span>
                  <span className="block text-xs text-emerald-200/60">
                    {Math.max(1, Math.round(resumeFile.size / 1024))} KB · ready
                  </span>
                </span>
                <button
                  onClick={() => setResumeFile(null)}
                  className="text-emerald-200/60 transition hover:text-white"
                  title="Remove file"
                >
                  ✕
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`dropzone ${dragging ? 'dropzone-active' : ''}`}
              >
                <span className="text-2xl">{dragging ? '📥' : '⬆'}</span>
                <span className="text-sm font-semibold text-white/80">
                  {dragging ? 'Drop it here' : 'Drop your résumé, or click to choose'}
                </span>
                <span className="text-xs text-white/35">PDF, TXT or MD · up to 5 MB</span>
              </div>
            )}

            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.txt,.md,.markdown,text/plain,application/pdf"
              onChange={handlePick}
              className="hidden"
            />

            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              rows={5}
              placeholder="…or paste your résumé text here (skills, experience, projects, education)."
              className="input mt-3 resize-y leading-relaxed"
            />
            {fileError && <p className="mt-2 text-xs text-rose-300">{fileError}</p>}
          </div>

          {/* Job description */}
          <div>
            <Label hint="Paste the whole posting — requirements, responsibilities, everything.">
              📋 Job description
            </Label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={11}
              placeholder="Paste the job description here…"
              className="input resize-y leading-relaxed"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className={jdReady ? 'text-emerald-300/70' : 'text-white/30'}>
                {jdReady ? '✓ looks good' : 'a bit more, please'}
              </span>
              <span className="text-white/30">{jdWords} words</span>
            </div>
          </div>
        </div>

        <div>
          <Label hint="6 is a realistic first round. More questions means a richer report.">
            How many questions?
          </Label>
          <div className="flex gap-2">
            {[4, 6, 8, 10].map((count) => (
              <button
                key={count}
                onClick={() => setQuestionCount(count)}
                className={`btn flex-1 text-sm ${
                  questionCount === count ? 'btn-primary' : 'btn-ghost'
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        </div>

        {/* ---- Action ---- */}
        <div className="border-t border-white/10 pt-6">
          {loading ? (
            <div className="space-y-3">
              <div className="loading-bar" />
              <p className="text-center text-sm text-violet-100/80">{stage}</p>
              <p className="text-center text-xs text-white/30">
                This one takes a few seconds — it is reading both documents properly.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <p className="flex-1 text-xs leading-relaxed text-white/40">
                {providerName === 'demo'
                  ? '⚠ No AI key found — you will get placeholder data. Add a free GEMINI_API_KEY to .env.'
                  : !hasResume
                    ? 'Add your résumé to continue.'
                    : !jdReady
                      ? 'Paste a bit more of the job description to continue.'
                      : 'Ready when you are — good luck.'}
              </p>
              <button className="btn-primary sm:w-auto" disabled={!canStart} onClick={submit}>
                {cooldown > 0 ? `Ready in ${cooldown}s` : 'Analyse & start interview →'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
