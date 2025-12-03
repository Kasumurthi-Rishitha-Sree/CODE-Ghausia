from fastapi import APIRouter, Depends
import uuid
from app.core.security import get_current_user
from app.core.config import get_firestore, APP_ID

router = APIRouter()

@router.post("/session/start")
def start_session(user=Depends(get_current_user)):
    db = get_firestore()
    session_id = str(uuid.uuid4())
    if db:
        base = db.collection("artifacts").document(APP_ID).collection("users").document(user["user_id"]).collection("sessions").document(session_id)
        base.set({"session_id": session_id, "created_at": int(__import__("time").time())})
    return {"session_id": session_id}

@router.get("/session/history")
def session_history(user=Depends(get_current_user)):
    db = get_firestore()
    sessions = []
    if db:
        cols = db.collection("artifacts").document(APP_ID).collection("users").document(user["user_id"]).collection("sessions")
        for doc in cols.stream():
            d = doc.to_dict() or {}
            sessions.append({"session_id": doc.id, "created_at": d.get("created_at")})
        sessions.sort(key=lambda x: x.get("created_at") or 0, reverse=True)
    return {"sessions": sessions}
