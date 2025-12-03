import { useState, useEffect } from 'react'
import Landing from './pages/Landing'
import Chat from './pages/Chat'
import Analysis from './pages/Analysis'
import './styles/App.css'

function App() {
  const [currentView, setCurrentView] = useState('landing')
  const [sessionId, setSessionId] = useState(null)
  const [chatHistory, setChatHistory] = useState([])
  const [interactions, setInteractions] = useState([])

  return (
    <div className="app">
      {currentView === 'landing' && (
        <Landing 
          onStartChat={() => setCurrentView('chat')}
          setSessionId={setSessionId}
        />
      )}
      {currentView === 'chat' && (
        <Chat
          sessionId={sessionId}
          chatHistory={chatHistory}
          setChatHistory={setChatHistory}
          interactions={interactions}
          setInteractions={setInteractions}
          onViewAnalysis={() => setCurrentView('analysis')}
          onBack={() => setCurrentView('landing')}
        />
      )}
      {currentView === 'analysis' && (
        <Analysis
          sessionId={sessionId}
          interactions={interactions}
          onBack={() => setCurrentView('chat')}
        />
      )}
    </div>
  )
}

export default App

