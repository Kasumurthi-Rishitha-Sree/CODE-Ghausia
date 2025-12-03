// Simplified face detection using canvas analysis
// This works immediately without loading external models

export const detectFaceAndEmotion = async (videoElement, canvas) => {
  if (!videoElement || !canvas) return null

  try {
    const ctx = canvas.getContext('2d')
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height)
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    
    // Simple face detection: look for skin-tone regions (simplified)
    const faceBox = detectFaceRegion(data, canvas.width, canvas.height)
    
    if (!faceBox) {
      return null
    }

    // Analyze face region for emotion
    const faceImageData = ctx.getImageData(faceBox.x, faceBox.y, faceBox.width, faceBox.height)
    const emotion = analyzeEmotionFromFace(faceImageData, faceBox.width, faceBox.height)
    const stress = calculateStressFromFace(emotion, faceImageData, faceBox.width, faceBox.height)

    return {
      detected: true,
      box: faceBox,
      emotion: emotion.name,
      emotionScore: emotion.score,
      stressLevel: stress,
      allExpressions: { [emotion.name]: emotion.score / 100 }
    }
  } catch (error) {
    console.error('Face detection error:', error)
    return null
  }
}

// Detect face region using skin tone detection
const detectFaceRegion = (imageData, width, height) => {
  const data = imageData
  let facePixels = []
  
  // Sample center region (where face usually is)
  const centerX = width / 2
  const centerY = height / 2
  const searchWidth = width * 0.4
  const searchHeight = height * 0.4
  
  const startX = Math.max(0, centerX - searchWidth / 2)
  const endX = Math.min(width, centerX + searchWidth / 2)
  const startY = Math.max(0, centerY - searchHeight / 2)
  const endY = Math.min(height, centerY + searchHeight / 2)

  for (let y = startY; y < endY; y += 2) {
    for (let x = startX; x < endX; x += 2) {
      const idx = (y * width + x) * 4
      const r = data[idx]
      const g = data[idx + 1]
      const b = data[idx + 2]
      
      // Skin tone detection (simplified)
      if (isSkinTone(r, g, b)) {
        facePixels.push({ x, y })
      }
    }
  }

  if (facePixels.length < 100) {
    // Fallback: assume center face box
    return {
      x: centerX - searchWidth / 2,
      y: centerY - searchHeight / 2,
      width: searchWidth,
      height: searchHeight
    }
  }

  // Calculate bounding box
  const xs = facePixels.map(p => p.x)
  const ys = facePixels.map(p => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)

  return {
    x: minX - 20,
    y: minY - 20,
    width: (maxX - minX) + 40,
    height: (maxY - minY) + 40
  }
}

// Simple skin tone detection
const isSkinTone = (r, g, b) => {
  // Skin tones typically have: R > G > B and R > 95
  return r > 95 && g > 40 && b > 20 &&
         r > g && g > b &&
         Math.max(r, g, b) - Math.min(r, g, b) > 15
}

// Analyze emotion from face region with improved accuracy
const analyzeEmotionFromFace = (faceImageData, width, height) => {
  const data = faceImageData.data
  
  // Divide face into regions: upper (brow/eyes), middle (nose), lower (mouth/chin)
  const upperHeight = Math.floor(height * 0.35)  // Top 35% - brow/eyes
  const middleHeight = Math.floor(height * 0.25)  // Middle 25% - nose
  const lowerHeight = height - upperHeight - middleHeight  // Bottom 40% - mouth
  
  let upperBrightness = 0, upperCount = 0, upperVariance = 0
  let middleBrightness = 0, middleCount = 0
  let lowerBrightness = 0, lowerCount = 0, lowerVariance = 0
  let mouthCenterBrightness = 0, mouthCenterCount = 0
  let mouthEdgesBrightness = 0, mouthEdgesCount = 0

  // First pass: calculate means
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      const r = data[idx]
      const g = data[idx + 1]
      const b = data[idx + 2]
      const brightness = (r + g + b) / 3
      
      if (y < upperHeight) {
        upperBrightness += brightness
        upperCount++
      } else if (y < upperHeight + middleHeight) {
        middleBrightness += brightness
        middleCount++
      } else {
        lowerBrightness += brightness
        lowerCount++
        
        // Analyze mouth region specifically (center vs edges)
        const centerX = width / 2
        const centerY = height - lowerHeight / 2
        const distFromCenter = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2))
        const mouthRadius = Math.min(width, lowerHeight) * 0.3
        
        if (distFromCenter < mouthRadius) {
          mouthCenterBrightness += brightness
          mouthCenterCount++
        } else if (y > height - lowerHeight * 0.6) {
          mouthEdgesBrightness += brightness
          mouthEdgesCount++
        }
      }
    }
  }

  upperBrightness /= upperCount
  middleBrightness /= middleCount
  lowerBrightness /= lowerCount
  mouthCenterBrightness /= mouthCenterCount || 1
  mouthEdgesBrightness /= mouthEdgesCount || 1

  // Second pass: calculate variance
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3
      
      if (y < upperHeight) {
        upperVariance += Math.pow(brightness - upperBrightness, 2)
      } else if (y >= upperHeight + middleHeight) {
        lowerVariance += Math.pow(brightness - lowerBrightness, 2)
      }
    }
  }

  upperVariance /= upperCount
  lowerVariance /= lowerCount

  // Key indicators for different emotions
  const browTension = upperVariance / 800  // Normalized brow tension
  const mouthActivity = lowerVariance / 600  // Normalized mouth movement
  const mouthCurvature = mouthCenterBrightness - mouthEdgesBrightness  // Positive = smile (teeth visible)
  const overallBrightness = (upperBrightness + middleBrightness + lowerBrightness) / 3
  const brightnessDiff = Math.abs(upperBrightness - lowerBrightness)

  // Improved emotion detection logic - prioritize happy/smile detection
  let emotion = 'neutral'
  let score = 50

  // HAPPY: Smile detection - PRIORITY CHECK FIRST
  // When smiling: mouth center is brighter (teeth showing), mouth opens wider (higher activity)
  const isSmiling = mouthCurvature > 10 && mouthActivity > 0.35 && lowerBrightness > 95
  const strongSmile = mouthCurvature > 20 && mouthActivity > 0.5 && lowerBrightness > 110
  
  if (strongSmile) {
    emotion = 'happy'
    score = Math.min(98, 75 + mouthCurvature * 0.6 + mouthActivity * 15)
  } else if (isSmiling) {
    emotion = 'happy'
    score = Math.min(90, 60 + mouthCurvature * 0.5 + mouthActivity * 12)
  }
  // ANGRY: Very high brow tension - check before sad
  else if (browTension > 0.7 && upperVariance > 1000) {
    emotion = 'angry'
    score = Math.min(95, 65 + browTension * 25)
  }
  // STRESSED: High brow tension, but mouth not smiling
  else if (browTension > 0.5 && brightnessDiff > 20 && mouthCurvature <= 10) {
    emotion = 'stressed'
    score = Math.min(90, 55 + browTension * 35)
  }
  // SAD: Downward mouth (negative curvature), lower brightness, some brow tension
  else if (mouthCurvature < -8 && overallBrightness < 95 && browTension > 0.25) {
    emotion = 'sad'
    score = Math.min(85, 45 + Math.abs(mouthCurvature) * 0.4 + browTension * 25)
  }
  // NEUTRAL: Low variance, balanced brightness, no strong indicators
  else {
    emotion = 'neutral'
    score = Math.max(40, 50 - browTension * 8 - Math.abs(mouthCurvature) * 0.3)
  }

  return { name: emotion, score: Math.round(score) }
}

// Calculate stress from face analysis
const calculateStressFromFace = (emotion, faceImageData, width, height) => {
  const data = faceImageData.data
  
  // Base stress from emotion (improved logic)
  let stress = 0
  if (emotion.name === 'stressed' || emotion.name === 'angry') {
    stress = emotion.score * 0.9  // High stress for negative emotions
  } else if (emotion.name === 'sad') {
    stress = emotion.score * 0.6  // Moderate stress for sadness
  } else if (emotion.name === 'happy') {
    stress = Math.max(0, emotion.score * 0.2)  // Very low stress when happy
  } else {
    stress = 30  // Baseline for neutral
  }

  // Add stress based on facial tension (variance)
  let totalVariance = 0
  let meanBrightness = 0
  let count = 0

  for (let i = 0; i < data.length; i += 16) {
    const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3
    meanBrightness += brightness
    count++
  }
  meanBrightness /= count

  for (let i = 0; i < data.length; i += 16) {
    const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3
    totalVariance += Math.pow(brightness - meanBrightness, 2)
  }
  totalVariance /= count

  // Higher variance = more movement/tension = more stress
  const tensionStress = Math.min(30, totalVariance / 50)
  stress = Math.min(100, stress + tensionStress)

  return Math.round(stress)
}

// Dummy load function for compatibility
export const loadModels = async () => {
  return true // Always ready (using built-in detection)
}
