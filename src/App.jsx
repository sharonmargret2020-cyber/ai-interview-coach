import Coach from './components/coach/Coach'

// The app is a single flow now: résumé + job description → adaptive interview →
// candidate report. Coach owns the phases and its own header; App is the shell.
export default function App() {
  return (
    <div className="min-h-full px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-5xl">
        <Coach />

        <footer className="mt-12 text-center text-xs text-white/25">
          Your résumé is sent to the AI for this interview only — nothing is stored.
        </footer>
      </div>
    </div>
  )
}
