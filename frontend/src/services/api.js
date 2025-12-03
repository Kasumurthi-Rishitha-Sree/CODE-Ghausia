const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

let authToken = null
let userId = 'demo-user'

export const setUserId = (id) => {
  userId = id
}

const ensureAuth = async () => {
  if (!authToken) {
    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId })
      })
      if (!res.ok) {
        const res2 = await fetch(`${API_BASE}/api/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        })
        const data2 = await res2.json()
        authToken = data2.access_token
      } else {
        const data = await res.json()
        authToken = data.access_token
      }
    } catch (err) {
      console.error('Auth error:', err)
      throw err
    }
  }
  return authToken
}

export const startSession = async () => {
  const token = await ensureAuth()
  const res = await fetch(`${API_BASE}/api/session/start`, {
    method: 'POST',
    headers: { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  })
  if (!res.ok) throw new Error('Failed to start session')
  const data = await res.json()
  return data.session_id
}

export const sendInteraction = async (videoBlob, transcript, sessionId, chatHistory) => {
  const token = await ensureAuth()
  const formData = new FormData()
  formData.append('file', videoBlob, 'interaction.webm')
  formData.append('transcript', transcript)
  formData.append('session_id', sessionId)
  formData.append('chat_history', JSON.stringify(chatHistory))

  const res = await fetch(`${API_BASE}/api/interaction`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData
  })

  if (!res.ok) {
    const error = await res.text()
    throw new Error(`Failed to send interaction: ${error}`)
  }

  return res.json()
}

export const getSessionAnalysis = async (sessionId) => {
  const token = await ensureAuth()
  const res = await fetch(`${API_BASE}/api/session/${sessionId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })

  if (!res.ok) {
    throw new Error('Failed to fetch session analysis')
  }

  return res.json()
}

