import { useState } from 'react'
import { startSession } from '../services/api'
import './Landing.css'

const greetings = [
  "How are you doing today?",
  "What's on your mind?",
  "How can I help you today?",
  "Tell me about your day",
  "What's been going on with you?"
]

export default function Landing({ onStartChat, setSessionId }) {
  const [greeting, setGreeting] = useState(greetings[0])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleStartChat = async () => {
    setLoading(true)
    setError('')
    try {
      const sessionId = await startSession()
      setSessionId(sessionId)
      onStartChat()
    } catch (err) {
      console.error('Failed to start session:', err)
      setError('Failed to start session. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="landing">
      <div className="landing-container">
        <header className="landing-header">
          <div className="logo-section">
            <div className="logo-icon">🧠</div>
            <div>
              <h1 className="logo-title">MindWell AI</h1>
              <p className="logo-subtitle">MENTAL WELLNESS PLATFORM</p>
            </div>
          </div>
        </header>

        <main className="landing-main">
          <div className="greeting-box card glow fade-in">
            <div className="greeting-icon">💬</div>
            <h2 className="greeting-text">{greeting}</h2>
            <p className="greeting-subtitle">
              Start a conversation and let our AI analyze your mental wellness through 
              video, audio, and text analysis.
            </p>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <button 
            className="btn btn-primary start-chat-btn fade-in"
            onClick={handleStartChat}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="pulse">⏳</span>
                Starting...
              </>
            ) : (
              <>
                <span>🚀</span>
                Start Chat
              </>
            )}
          </button>

          <div className="features">
            <div className="feature-card">
              <div className="feature-icon">🎥</div>
              <h3>Video Analysis</h3>
              <p>Facial expression and emotion detection</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🎤</div>
              <h3>Audio Analysis</h3>
              <p>Voice stress and emotion recognition</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📝</div>
              <h3>Text Analysis</h3>
              <p>Sentiment and emotional state analysis</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

