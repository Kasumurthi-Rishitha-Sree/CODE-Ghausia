# MindWell AI - Frontend

Modern React frontend for the MindWell AI Mental Wellness Platform.

## Features

- 🎥 Video recording with real-time transcription
- 🎤 Audio analysis and stress detection
- 📝 Text sentiment analysis
- 📊 Comprehensive analysis dashboard with:
  - Emotion analysis (pie chart)
  - Stress level trends (line chart with baseline comparison)
  - Support & contacts directory
- 🤖 AI-powered follow-up questions via Gemini
- 💬 Interactive chat interface

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start development server:
```bash
npm run dev
```

3. Build for production:
```bash
npm run build
```

## Environment Variables

Create a `.env` file:
```
VITE_API_BASE=http://localhost:8000
```

## Backend Integration

The frontend connects to the backend API at `http://localhost:8000` by default.

Make sure the backend is running before starting the frontend.

