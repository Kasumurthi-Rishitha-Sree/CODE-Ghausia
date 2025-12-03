from fastapi import APIRouter, Body
from pydantic import BaseModel
from typing import Optional
from app.core.security import create_access_token
from app.core.config import get_firestore, APP_ID

router = APIRouter()

class Credentials(BaseModel):
    user_id: Optional[str] = "demo-user"
    email: Optional[str] = None
    password: Optional[str] = None

@router.post("/signup")
def signup(body: Credentials):
    db = get_firestore()
    if db:
        doc = db.collection("artifacts").document(APP_ID).collection("users").document(body.user_id or "demo-user")
        doc.set({"email": body.email or "", "created_at": int(__import__("time").time())}, merge=True)
    token = create_access_token(body.user_id or "demo-user")
    return {"access_token": token, "token_type": "bearer"}

@router.post("/login")
def login(body: Optional[Credentials] = Body(default=None)):
    user_id = (body.user_id if body else None) or "demo-user"
    token = create_access_token(user_id)
    return {"access_token": token, "token_type": "bearer"}
