import React from 'react'

// Catches render-time crashes and shows the error on screen instead of a blank
// white page — so problems are always visible and debuggable.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('App crashed:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            padding: 24,
            fontFamily: 'monospace',
            color: '#fca5a5',
            background: '#150f1c',
            minHeight: '100vh',
          }}
        >
          <h2 style={{ marginTop: 0 }}>⚠ Something crashed while rendering.</h2>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>
            {String(this.state.error?.stack || this.state.error)}
          </pre>
        </div>
      )
    }
    return this.props.children
  }
}
