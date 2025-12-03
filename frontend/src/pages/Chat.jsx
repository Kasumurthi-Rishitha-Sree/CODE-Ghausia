import { useState, useRef, useEffect } from 'react'
import { sendInteraction } from '../services/api'
import { detectFaceAndEmotion } from '../utils/faceDetection'
import './Chat.css'

export default function Chat({ 
  sessionId, 
  chatHistory, 
  setChatHistory, 
  interactions, 
  setInteractions,
  onViewAnalysis,
  onBack 
}) {
  const [recording, setRecording] = useState(false)
  const [videoBlob, setVideoBlob] = useState(null)
  const [transcript, setTranscript] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState('')
  const [currentQuestion, setCurrentQuestion] = useState('When you are ready, tell me how your day has been.')
  const [faceData, setFaceData] = useState(null)
  const emotionHistoryRef = useRef([]) // Store last few emotions for smoothing
  const [recommendations, setRecommendations] = useState([])
  const [lastAnalysis, setLastAnalysis] = useState(null)

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])
  const streamRef = useRef(null)
  const speechRecognitionRef = useRef(null)
  const transcriptRef = useRef('')
  const animationFrameRef = useRef(null)


  // Setup camera and microphone
  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then(stream => {
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
          startFaceDetection()
        }
      })
      .catch(err => {
        console.error('Failed to access camera/microphone:', err)
        setError('Please allow camera and microphone access')
      })

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
        streamRef.current = null
      }
    }
  }, [])

  // Real-time face detection and emotion recognition
  const startFaceDetection = () => {
    const detect = async () => {
      if (!videoRef.current || !canvasRef.current) {
        animationFrameRef.current = requestAnimationFrame(detect)
        return
      }

      const video = videoRef.current
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')

      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height)

        // Detect face and emotion
        const detection = await detectFaceAndEmotion(video, canvas)
        
        if (detection && detection.detected) {
          // Smooth emotion detection (average last 5 detections)
          emotionHistoryRef.current.push(detection.emotion)
          if (emotionHistoryRef.current.length > 5) {
            emotionHistoryRef.current.shift()
          }
          
          // Get most common emotion from recent history
          const emotionCounts = {}
          emotionHistoryRef.current.forEach(em => {
            emotionCounts[em] = (emotionCounts[em] || 0) + 1
          })
          const smoothedEmotion = Object.keys(emotionCounts).reduce((a, b) => 
            emotionCounts[a] > emotionCounts[b] ? a : b
          )
          
          // Update detection with smoothed emotion
          const smoothedDetection = {
            ...detection,
            emotion: smoothedEmotion
          }
          
          setFaceData(smoothedDetection)
          
          // Draw face detection box
          const box = detection.box
          ctx.strokeStyle = '#10b981'
          ctx.lineWidth = 3
          ctx.strokeRect(box.x, box.y, box.width, box.height)

          // Draw emotion label
          ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
          ctx.fillRect(box.x, box.y - 30, box.width, 25)
          ctx.fillStyle = '#fff'
          ctx.font = 'bold 14px Arial'
          ctx.textAlign = 'center'
          ctx.fillText(
            `${detection.emotion.toUpperCase()} ${detection.emotionScore}%`,
            box.x + box.width / 2,
            box.y - 8
          )
        } else {
          setFaceData(null)
        }
      }

      animationFrameRef.current = requestAnimationFrame(detect)
    }
    detect()
  }

  // Update current question from chat history
  useEffect(() => {
    if (chatHistory.length > 0) {
      const lastAssistant = chatHistory.filter(m => m.role === 'assistant').slice(-1)[0]
      if (lastAssistant) {
        setCurrentQuestion(lastAssistant.content)
      }
    }
  }, [chatHistory])

  // Generate recommendations based on analysis
  const generateRecommendations = (analysis) => {
    const recs = []
    const stress = analysis.stress_score || 0
    const emotions = analysis.sentiment_pie_chart || {}

    if (stress > 70) {
      recs.push({
        title: 'Immediate Stress Relief',
        description: 'Practice 4-7-8 breathing: Inhale 4s, hold 7s, exhale 8s. Repeat 4 times.',
        icon: '🧘',
        priority: 'high'
      })
      recs.push({
        title: 'Progressive Muscle Relaxation',
        description: 'Tense and release each muscle group for 5 seconds. Start from toes to head.',
        icon: '💆',
        priority: 'high'
      })
    }

    if (emotions.sad > 30 || emotions.angry > 30) {
      recs.push({
        title: 'Cognitive Reframing',
        description: 'Write down the situation, your thoughts, and challenge negative patterns.',
        icon: '📝',
        priority: 'medium'
      })
    }

    if (stress > 50) {
      recs.push({
        title: 'Physical Activity',
        description: 'Take a 10-minute walk or do light stretching to release tension.',
        icon: '🚶',
        priority: 'medium'
      })
    }

    recs.push({
      title: 'Professional Support',
      description: 'Consider scheduling a session with a mental health professional.',
      icon: '👨‍⚕️',
      priority: 'low'
    })

    return recs
  }

  const startRecording = () => {
    if (!streamRef.current || !sessionId) {
      setError('Session not initialized')
      return
    }

    setError('')
    setRecording(true)
    chunksRef.current = []
    transcriptRef.current = ''
    setTranscript('')

    // Setup MediaRecorder
    try {
      const options = { mimeType: 'video/webm;codecs=vp9,opus' }
      const recorder = new MediaRecorder(streamRef.current, options)
      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' })
        setVideoBlob(blob)
        setTranscript(transcriptRef.current.trim())
      }

      recorder.start(1000)
    } catch (err) {
      try {
        const recorder = new MediaRecorder(streamRef.current)
        mediaRecorderRef.current = recorder
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
        }
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: 'video/webm' })
          setVideoBlob(blob)
          setTranscript(transcriptRef.current.trim())
        }
        recorder.start(1000)
      } catch (e2) {
        setError('Failed to start recording')
        setRecording(false)
        return
      }
    }

    // Setup Speech Recognition
    try {
      const SpeechRecognition = window.SpeechRecognition || (window).webkitSpeechRecognition
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition()
        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = 'en-US'

        recognition.onresult = (e) => {
          let text = ''
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const result = e.results[i]
            if (result.isFinal) {
              text += result[0].transcript + ' '
            }
          }
          if (text) {
            transcriptRef.current += text
            setTranscript(transcriptRef.current.trim())
          }
        }

        recognition.onerror = (e) => {
          console.error('Speech recognition error:', e)
        }

        recognition.start()
        speechRecognitionRef.current = recognition
      }
    } catch (err) {
      console.warn('Speech recognition not available:', err)
    }
  }

  const stopRecording = () => {
    setRecording(false)
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop()
        speechRecognitionRef.current = null
      } catch (e) {
        // Ignore
      }
    }
  }

  const handleSend = async () => {
    if (!videoBlob || !transcript || !sessionId) {
      setError('Please record video and provide transcript before sending.')
      return
    }

    setIsProcessing(true)
    setError('')

    try {
      const response = await sendInteraction(
        videoBlob,
        transcript,
        sessionId,
        chatHistory
      )

      // Store analysis
      setLastAnalysis(response.analysis)
      const recs = generateRecommendations(response.analysis)
      setRecommendations(recs)

      // Update chat history
      const newHistory = [
        ...chatHistory,
        { role: 'user', content: transcript },
        { role: 'assistant', content: response.ai_response.reply }
      ]
      setChatHistory(newHistory)

      // Store interaction data
      setInteractions([
        ...interactions,
        {
          stress: response.analysis.stress_score || 0,
          pie: response.analysis.sentiment_pie_chart || {},
          raw_data: response.analysis.raw_data || {}
        }
      ])

      // Update question
      setCurrentQuestion(response.ai_response.reply)

      // Clear for next recording
      setTranscript('')
      setVideoBlob(null)
    } catch (err) {
      console.error('Failed to send interaction:', err)
      setError(err.message || 'Failed to send interaction. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  // Map face-api emotions to our system
  const getEmotionLabel = (emotion) => {
    const mapping = {
      'happy': 'happy',
      'sad': 'sad',
      'angry': 'angry',
      'fearful': 'stressed',
      'disgusted': 'stressed',
      'surprised': 'neutral',
      'neutral': 'neutral'
    }
    return mapping[emotion] || 'neutral'
  }

  return (
    <div className="chat-page medical-theme">
      <header className="chat-header medical-header">
        <button className="btn btn-secondary" onClick={onBack}>
          ← Back
        </button>
        <div className="header-center">
          <h1 className="chat-title">🧠 MindWell AI</h1>
          <p className="header-subtitle">CLINICAL MENTAL HEALTH ASSESSMENT</p>
        </div>
        <div className="interactions-count medical-badge">
          <span className="badge-label">SESSION:</span>
          <span className="badge-value">{interactions.length} Interaction{interactions.length !== 1 ? 's' : ''}</span>
        </div>
      </header>

      <main className="chat-main">
        <div className="chat-grid medical-grid">
          {/* Left Panel - Video with Face Detection */}
          <div className="chat-panel card medical-panel">
            <div className="panel-header-medical">
              <h2 className="panel-title">📹 Real-Time Biometric Analysis</h2>
              <div className="status-indicators">
                <div className={`status-indicator ${faceData?.detected ? 'active' : 'inactive'}`}>
                  <span className="status-dot"></span>
                  {faceData?.detected ? 'FACE DETECTED' : 'NO FACE DETECTED'}
                </div>
              </div>
            </div>
            
            <div className="video-container medical-video">
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className="video-preview"
              />
              <canvas
                ref={canvasRef}
                className="face-overlay"
              />
              
              {recording && (
                <div className="recording-indicator pulse medical-recording">
                  <span className="rec-dot"></span>
                  <span>RECORDING</span>
                </div>
              )}

              {/* Compact real-time metrics */}
              {recording && faceData?.detected && (
                <div className="realtime-metrics-compact">
                  <div className="metric-compact">
                    <span className="metric-label-small">EMOTION:</span>
                    <span className={`metric-value-small emotion-${getEmotionLabel(faceData.emotion)}`}>
                      {getEmotionLabel(faceData.emotion).toUpperCase()}
                    </span>
                  </div>
                  <div className="metric-compact">
                    <span className="metric-label-small">STRESS:</span>
                    <span className="metric-value-small stress-value">
                      {faceData.stressLevel}%
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="recording-controls medical-controls">
              {!recording ? (
                <button 
                  className="btn btn-primary medical-btn"
                  onClick={startRecording}
                  disabled={isProcessing}
                >
                  🎤 Start Recording
                </button>
              ) : (
                <button 
                  className="btn btn-danger medical-btn"
                  onClick={stopRecording}
                >
                  ⏹ Stop Recording
                </button>
              )}
              <button 
                className="btn btn-primary medical-btn"
                onClick={handleSend}
                disabled={!videoBlob || !transcript || isProcessing || recording}
              >
                {isProcessing ? '⏳ Analyzing...' : '📤 Send for Analysis'}
              </button>
            </div>

            {error && (
              <div className="error-message medical-error">{error}</div>
            )}
          </div>

          {/* Middle Panel - Question & Transcript */}
          <div className="chat-panel card medical-panel">
            <div className="panel-header-medical">
              <h2 className="panel-title">💬 Clinical Interview</h2>
            </div>
            
            <div className="question-box medical-question">
              <div className="question-icon-medical">👨‍⚕️</div>
              <p className="question-text">{currentQuestion}</p>
            </div>

            <div className="transcript-section medical-transcript">
              <label className="transcript-label medical-label">
                PATIENT RESPONSE:
              </label>
              <textarea
                className="textarea transcript-input medical-input"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Your transcribed response will appear here..."
                rows={6}
              />
            </div>

            <div className="chat-history medical-history">
              <h3 className="history-title">Session Notes</h3>
              <div className="history-messages">
                {chatHistory.map((msg, idx) => (
                  <div key={idx} className={`message medical-message ${msg.role}`}>
                    <span className="message-role">
                      {msg.role === 'user' ? 'Patient' : 'Clinician'}: 
                    </span>
                    <span className="message-content">{msg.content}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel - Recommendations */}
          <div className="chat-panel card medical-panel recommendations-panel">
            <div className="panel-header-medical">
              <h2 className="panel-title">💊 Clinical Recommendations</h2>
            </div>
            
            {lastAnalysis && (
              <div className="analysis-summary">
                <div className="summary-item">
                  <span className="summary-label">Stress Score:</span>
                  <span className={`summary-value ${lastAnalysis.stress_score > 70 ? 'high' : lastAnalysis.stress_score > 40 ? 'medium' : 'low'}`}>
                    {Math.round(lastAnalysis.stress_score || 0)}%
                  </span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Dominant Emotion:</span>
                  <span className="summary-value">
                    {Object.keys(lastAnalysis.sentiment_pie_chart || {})
                      .sort((a, b) => (lastAnalysis.sentiment_pie_chart[b] || 0) - (lastAnalysis.sentiment_pie_chart[a] || 0))[0] || 'Neutral'}
                  </span>
                </div>
              </div>
            )}

            <div className="recommendations-list">
              {recommendations.length > 0 ? (
                recommendations.map((rec, idx) => (
                  <div key={idx} className={`recommendation-card priority-${rec.priority}`}>
                    <div className="rec-icon">{rec.icon}</div>
                    <div className="rec-content">
                      <h4 className="rec-title">{rec.title}</h4>
                      <p className="rec-description">{rec.description}</p>
                      <span className={`rec-priority priority-${rec.priority}`}>
                        {rec.priority === 'high' ? '🔴 High Priority' : 
                         rec.priority === 'medium' ? '🟡 Medium Priority' : 
                         '🟢 Low Priority'}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-recommendations">
                  <p>Complete an interaction to receive personalized recommendations</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Panel - Load Analysis Button */}
        <div className="analysis-button-container">
          <button 
            className="btn btn-primary load-analysis-btn medical-btn-large"
            onClick={onViewAnalysis}
            disabled={interactions.length === 0}
          >
            📊 View Complete Analysis Report
          </button>
        </div>
      </main>
    </div>
  )
}
