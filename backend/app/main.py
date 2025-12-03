from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Import the API router we just created
from app.api import analyze
from app.api import auth
from app.api import session as session_api

# Initialize App
app = FastAPI(
    title="Multimodal Sentiment Analysis Backend",
    description="Hackathon API for Video/Audio/Text Emotion Detection",
    version="1.0.0"
)

# 1. Enable CORS (Cross-Origin Resource Sharing)
# Critical for Hackathons: Allows your Frontend (running on port 3000 or 5500)
# to talk to this Backend (running on port 8000) without browser security blocking it.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows ALL origins. (Change this to specific domain in production)
    allow_credentials=True,
    allow_methods=["*"],  # Allows GET, POST, PUT, DELETE, etc.
    allow_headers=["*"],
)

# 2. Mount Static Folder
# This allows you to access uploaded files via URL if needed (e.g., http://localhost:8000/static/...)
app.mount("/static", StaticFiles(directory="static"), name="static")

# 3. Register Routes
# All endpoints in analyze.py will be prefixed with /api
# Example: http://localhost:8000/api/interaction
app.include_router(auth.router, prefix="/api", tags=["Auth"])
app.include_router(session_api.router, prefix="/api", tags=["Session"])
app.include_router(analyze.router, prefix="/api", tags=["Analysis"])

# 4. Root Endpoint (Health Check)
@app.get("/")
def root():
    return {
        "message": "System Online",
        "services": {
            "video": "active",
            "audio": "active",
            "gemini": "active"
        }
    }

# 5. Run Server (If file is run directly)
if __name__ == "__main__":
    import uvicorn
    print("Starting Server on Port 8000...")
    uvicorn.run(app, host="0.0.0.0", port=8000)
