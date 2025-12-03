import os
from dotenv import load_dotenv

load_dotenv(override=True)

APP_ID = os.getenv("APP_ID", "hackathon-app")
JWT_SECRET = os.getenv("JWT_SECRET", "dev-secret")
JWT_ALGO = os.getenv("JWT_ALGO", "HS256")
FIRESTORE_PROJECT_ID = os.getenv("FIRESTORE_PROJECT_ID")

def get_firestore():
    try:
        from google.cloud import firestore
        if FIRESTORE_PROJECT_ID:
            return firestore.Client(project=FIRESTORE_PROJECT_ID)
        return firestore.Client()
    except Exception:
        return None
