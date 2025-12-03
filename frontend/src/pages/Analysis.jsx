import { useState, useEffect } from 'react'
import { getSessionAnalysis } from '../services/api'
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import './Analysis.css'

const COLORS = ['#0ea5e9', '#14b8a6', '#f97316', '#a855f7', '#ef4444', '#10b981']
const BASELINE_STRESS = 35

const SUPPORT_CONTACTS = [
  { name: 'Dr. Aisha Khan', role: 'Psychiatrist', phone: '+1 555-3010', email: 'dr.khan@mindwell.com' },
  { name: 'Rahul Mehta', role: 'Counselor', phone: '+1 555-4422', email: 'r.mehta@mindwell.com' },
  { name: 'Sarah Johnson', role: 'Therapist', phone: '+1 555-7890', email: 's.johnson@mindwell.com' },
  { name: '24/7 Crisis Hotline', role: 'Emergency Support', phone: '+1 800-0000', email: 'crisis@mindwell.com' },
  { name: 'Dr. Michael Chen', role: 'Clinical Psychologist', phone: '+1 555-1234', email: 'm.chen@mindwell.com' },
  { name: 'Emma Williams', role: 'Mental Health Counselor', phone: '+1 555-5678', email: 'e.williams@mindwell.com' }
]

export default function Analysis({ sessionId, interactions, onBack }) {
  const [activeTab, setActiveTab] = useState('emotions')
  const [sessionData, setSessionData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (sessionId) {
      loadAnalysis()
    }
  }, [sessionId])

  const loadAnalysis = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getSessionAnalysis(sessionId)
      setSessionData(data)
    } catch (err) {
      console.error('Failed to load analysis:', err)
      setError('Failed to load analysis. Using local data.')
      // Use local interactions data as fallback
      if (interactions.length > 0) {
        const pieData = {}
        const stressTrend = interactions.map((inter, idx) => ({
          index: idx,
          score: inter.stress || 0
        }))
        
        interactions.forEach(inter => {
          if (inter.pie) {
            Object.keys(inter.pie).forEach(emotion => {
              pieData[emotion] = (pieData[emotion] || 0) + inter.pie[emotion]
            })
          }
        })

        const total = Object.values(pieData).reduce((a, b) => a + b, 0) || 1
        const pieChart = {}
        Object.keys(pieData).forEach(key => {
          pieChart[key] = (pieData[key] / total) * 100
        })

        setSessionData({
          sentiment_pie_chart: pieChart,
          stress_trend: stressTrend
        })
      }
    } finally {
      setLoading(false)
    }
  }

  // Prepare pie chart data
  const pieData = sessionData?.sentiment_pie_chart 
    ? Object.entries(sessionData.sentiment_pie_chart).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: Math.round(value)
      }))
    : []

  // Prepare stress trend data with baseline
  const stressData = sessionData?.stress_trend 
    ? sessionData.stress_trend.map((point, idx) => ({
        interaction: `Interaction ${idx + 1}`,
        yourStress: Math.round(point.score * 100),
        baseline: BASELINE_STRESS
      }))
    : []

  // Calculate emotional summary percentages
  const emotionalSummary = {
    calm: pieData.find(d => d.name.toLowerCase().includes('calm') || d.name.toLowerCase().includes('neutral'))?.value || 0,
    anxious: pieData.find(d => d.name.toLowerCase().includes('anxious') || d.name.toLowerCase().includes('stress'))?.value || 0,
    positive: pieData.find(d => d.name.toLowerCase().includes('happy') || d.name.toLowerCase().includes('positive'))?.value || 0
  }

  return (
    <div className="analysis-page">
      <header className="analysis-header">
        <button className="btn btn-secondary" onClick={onBack}>
          ← Back to Chat
        </button>
        <h1 className="analysis-title">Analysis Dashboard</h1>
        <div className="interactions-badge">
          {interactions.length} Interaction{interactions.length !== 1 ? 's' : ''}
        </div>
      </header>

      <main className="analysis-main">
        {loading && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading analysis...</p>
          </div>
        )}

        {error && (
          <div className="error-banner">{error}</div>
        )}

        {!loading && (
          <>
            {/* Daily Emotional Summary */}
            <div className="emotional-summary">
              <div className="summary-card">
                <div className="summary-label">CALM</div>
                <div className="summary-value">{emotionalSummary.calm}%</div>
                <div className="summary-bar">
                  <div 
                    className="summary-bar-fill" 
                    style={{ width: `${emotionalSummary.calm}%`, background: '#14b8a6' }}
                  ></div>
                </div>
              </div>
              <div className="summary-card">
                <div className="summary-label">ANXIOUS</div>
                <div className="summary-value">{emotionalSummary.anxious}%</div>
                <div className="summary-bar">
                  <div 
                    className="summary-bar-fill" 
                    style={{ width: `${emotionalSummary.anxious}%`, background: '#f97316' }}
                  ></div>
                </div>
              </div>
              <div className="summary-card">
                <div className="summary-label">POSITIVE</div>
                <div className="summary-value">{emotionalSummary.positive}%</div>
                <div className="summary-bar">
                  <div 
                    className="summary-bar-fill" 
                    style={{ width: `${emotionalSummary.positive}%`, background: '#a855f7' }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="tabs">
              <button
                className={`tab ${activeTab === 'emotions' ? 'active' : ''}`}
                onClick={() => setActiveTab('emotions')}
              >
                Emotion Analysis
              </button>
              <button
                className={`tab ${activeTab === 'stress' ? 'active' : ''}`}
                onClick={() => setActiveTab('stress')}
              >
                Stress Trends
              </button>
              <button
                className={`tab ${activeTab === 'support' ? 'active' : ''}`}
                onClick={() => setActiveTab('support')}
              >
                Support & Contacts
              </button>
            </div>

            {/* Tab Content */}
            <div className="tab-content">
              {activeTab === 'emotions' && (
                <div className="tab-panel card">
                  <h2 className="panel-heading">Emotional Profile</h2>
                  {pieData.length > 0 ? (
                    <div className="chart-container">
                      <ResponsiveContainer width="100%" height={400}>
                        <PieChart>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                            outerRadius={120}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="chart-legend">
                        {pieData.map((entry, index) => (
                          <div key={entry.name} className="legend-item">
                            <div 
                              className="legend-color" 
                              style={{ background: COLORS[index % COLORS.length] }}
                            ></div>
                            <span>{entry.name}: {entry.value}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="no-data">No emotion data available yet</div>
                  )}
                </div>
              )}

              {activeTab === 'stress' && (
                <div className="tab-panel card">
                  <h2 className="panel-heading">Stress Level Trends</h2>
                  {stressData.length > 0 ? (
                    <div className="chart-container">
                      <ResponsiveContainer width="100%" height={400}>
                        <LineChart data={stressData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                          <XAxis 
                            dataKey="interaction" 
                            stroke="#94a3b8"
                            style={{ fontSize: '12px' }}
                          />
                          <YAxis 
                            stroke="#94a3b8"
                            domain={[0, 100]}
                            style={{ fontSize: '12px' }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              background: '#1e293b', 
                              border: '1px solid rgba(255,255,255,0.1)',
                              borderRadius: '8px'
                            }}
                          />
                          <Legend />
                          <Line 
                            type="monotone" 
                            dataKey="yourStress" 
                            stroke="#0ea5e9" 
                            strokeWidth={3}
                            name="Your Stress Level"
                            dot={{ fill: '#0ea5e9', r: 5 }}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="baseline" 
                            stroke="#64748b" 
                            strokeWidth={2}
                            strokeDasharray="5 5"
                            name="Normal Baseline"
                            dot={{ fill: '#64748b', r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                      <div className="baseline-note">
                        Baseline: {BASELINE_STRESS} (Normal stress level for comparison)
                      </div>
                    </div>
                  ) : (
                    <div className="no-data">No stress trend data available yet</div>
                  )}
                </div>
              )}

              {activeTab === 'support' && (
                <div className="tab-panel card">
                  <h2 className="panel-heading">Support & Contacts</h2>
                  <p className="support-intro">
                    If you're experiencing urgent mental health concerns, please reach out to one of our professionals:
                  </p>
                  <div className="contacts-grid">
                    {SUPPORT_CONTACTS.map((contact, idx) => (
                      <div key={idx} className="contact-card">
                        <div className="contact-header">
                          <div className="contact-icon">👤</div>
                          <div>
                            <h3 className="contact-name">{contact.name}</h3>
                            <p className="contact-role">{contact.role}</p>
                          </div>
                        </div>
                        <div className="contact-info">
                          <div className="contact-item">
                            <span className="contact-label">📞 Phone:</span>
                            <a href={`tel:${contact.phone}`} className="contact-link">
                              {contact.phone}
                            </a>
                          </div>
                          <div className="contact-item">
                            <span className="contact-label">✉️ Email:</span>
                            <a href={`mailto:${contact.email}`} className="contact-link">
                              {contact.email}
                            </a>
                          </div>
                        </div>
                        <button className="btn btn-primary contact-btn">
                          Contact Now
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

