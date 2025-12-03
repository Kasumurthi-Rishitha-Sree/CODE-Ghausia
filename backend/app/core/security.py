import time
import json
import base64
try:
    import jwt  # PyJWT
except Exception:
    jwt = None
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from .config import JWT_SECRET, JWT_ALGO

bearer = HTTPBearer(auto_error=False)

def create_access_token(user_id: str, expires_in: int = 3600) -> str:
    payload = {"sub": user_id, "exp": int(time.time()) + expires_in}
    if jwt:
        return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)
    raw = json.dumps(payload).encode()
    return base64.urlsafe_b64encode(raw).decode()

def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    if not creds or not creds.scheme.lower() == "bearer":
        raise HTTPException(status_code=401, detail="Unauthorized")
    token = creds.credentials
    try:
        if jwt:
            data = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
        else:
            data = json.loads(base64.urlsafe_b64decode(token.encode()).decode())
        return {"user_id": data.get("sub")}
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")
