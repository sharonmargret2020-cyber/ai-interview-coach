import { useEffect, useRef, useState, useCallback } from 'react'

// Wraps the browser's Web Speech API (SpeechRecognition). Chrome/Edge expose it
// as webkitSpeechRecognition. Returns live transcript + start/stop controls.
//
// Usage:
//   const { supported, listening, transcript, start, stop, reset } = useSpeechRecognition()
//
// `transcript` accumulates finalized speech; interim words stream into `interim`.
export function useSpeechRecognition() {
  const recognitionRef = useRef(null)
  const [supported, setSupported] = useState(false)
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setSupported(false)
      return
    }
    setSupported(true)

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onresult = (event) => {
      let finalChunk = ''
      let interimChunk = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) finalChunk += result[0].transcript
        else interimChunk += result[0].transcript
      }
      if (finalChunk) {
        setTranscript((prev) => (prev ? prev + ' ' : '') + finalChunk.trim())
      }
      setInterim(interimChunk)
    }

    recognition.onerror = (event) => {
      setError(event.error)
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setListening(false)
      }
    }

    recognition.onend = () => {
      setInterim('')
      setListening(false)
    }

    recognitionRef.current = recognition
    return () => {
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      try {
        recognition.stop()
      } catch {
        /* already stopped */
      }
    }
  }, [])

  const start = useCallback(() => {
    if (!recognitionRef.current || listening) return
    setError(null)
    try {
      recognitionRef.current.start()
      setListening(true)
    } catch {
      /* start() throws if called while already running — ignore */
    }
  }, [listening])

  const stop = useCallback(() => {
    if (!recognitionRef.current) return
    recognitionRef.current.stop()
    setListening(false)
  }, [])

  const reset = useCallback(() => {
    setTranscript('')
    setInterim('')
  }, [])

  return { supported, listening, transcript, interim, error, start, stop, reset }
}
