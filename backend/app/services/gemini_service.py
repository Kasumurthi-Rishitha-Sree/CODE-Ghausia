import os
import google.generativeai as genai
from dotenv import load_dotenv

# ... inside app/services/gemini_service.py ...

#load_dotenv(override=True)
#api_key = os.getenv("GEMINI_API_KEY")
# 1. Force reload
load_dotenv(override=True)

# 2. Get Key and CLEAN it (remove hidden spaces)
raw_key = os.getenv("GEMINI_API_KEY")
if raw_key:
    api_key = raw_key.strip().replace('"', '').replace("'", "")
else:
    api_key = None

# 3. Debug Print (Hide the middle for security)
if api_key:
    masked_key = f"{api_key[:5]}...{api_key[-5:]}"
    print(f"DEBUG: Using API Key: [{masked_key}] (Length: {len(api_key)})")
else:
    print("DEBUG: No API Key found.")

genai.configure(api_key=api_key)
# ... rest of your code ...


'''# --- DEBUG PRINT ---
if api_key:
    print(f"DEBUG: Key length: {len(api_key)}")
    print(f"DEBUG: First 4 chars: '{api_key[:4]}'")
    print(f"DEBUG: Last 4 chars:  '{api_key[-4:]}'")
else:
    print("DEBUG: No key found.")
# -------------------

genai.configure(api_key=api_key)'''

def generate_ai_response(transcript: str, video_emotions: dict, audio_emotions: dict, stress_score: float, chat_history: list = []) -> dict:
    
    # --- 1. MEMORY: Format Previous Context ---
    # We turn the list of previous chats into a string so Gemini remembers the conversation flow.
    # format: "User: ..., Assistant: ..."
    history_str = ""
    # We take the last 3 exchanges to keep the context fresh but not overload tokens
    for turn in chat_history[-3:]: 
        role = "User" if turn["role"] == "user" else "Assistant"
        history_str += f"{role}: {turn['content']}\n"

    # --- 2. COMPLEX STATE DETECTION (The "Cognition") ---
    
    # Get dominant raw emotions
    vid_mood = max(video_emotions, key=video_emotions.get) if video_emotions else "neutral"
    aud_mood = max(audio_emotions, key=audio_emotions.get) if audio_emotions else "neutral"
    
    vid_score = video_emotions.get(vid_mood, 0)
    aud_score = audio_emotions.get(aud_mood, 0)

    # default state
    user_state = "stable"
    instruction_override = ""

    # A. DETECT LAUGHING / EUPHORIA
    if vid_mood == "happy" and aud_mood == "happy" and (vid_score > 75 or aud_score > 75):
        user_state = "euphoric"
        instruction_override = """
        [SENSITIVITY: HIGH POSITIVITY]
        The user is laughing or extremely happy. 
        - Match their energy! Be enthusiastic.
        - Ask what specifically caused this joy (evaluate the positive trigger).
        - Do not be serious or clinical.
        """

    # B. DETECT SCREAMING / RAGE
    elif (aud_mood == "angry" or vid_mood == "angry") and stress_score > 80:
        user_state = "enraged"
        instruction_override = """
        [SENSITIVITY: AGGRESSION/SCREAMING]
        The user is shouting or expressing rage.
        - Do NOT argue.
        - Validate their feelings immediately ("I hear how angry you are").
        - Ask a grounding question to help them de-escalate.
        - Your goal is to find the root cause of this anger.
        """

    # C. DETECT CRYING / DISTRESS
    elif (aud_mood == "sad" or vid_mood == "sad") and stress_score > 60:
        user_state = "distressed"
        instruction_override = """
        [SENSITIVITY: CRYING/DISTRESS]
        The user appears to be crying or in deep pain.
        - Be extremely soft and gentle.
        - Use short, comforting phrases.
        - Do not ask them to 'explain' logically yet; just offer support.
        """
        
    # D. DETECT APATHY (Dangerous Neutrality)
    elif vid_mood == "neutral" and aud_mood == "neutral" and stress_score < 15:
        user_state = "numb"
        instruction_override = """
        [SENSITIVITY: DISSOCIATION]
        The user is showing very little emotion (flat affect).
        - This can be a sign of shutting down.
        - Probe gently: "You seem very quiet/still right now, how are you feeling on the inside?"
        """

    # --- 3. CONSTRUCT THE PROMPT ---
    system_instruction = """
    You are an advanced AI Analyst conducting a psychological evaluation.
    Your Goal: Understand the user's mental state by asking follow-up questions based on their reactions.
    
    Rules:
    1. Acknowledge their emotion *before* asking the next question.
    2. If they ignore a question, gently bring them back to it.
    3. Keep responses conversational (1-2 sentences).
    """

    full_prompt = f"""
    {system_instruction}

    [CURRENT BIOMETRICS]
    - Detected State: {user_state.upper()}
    - Visual: {vid_mood} ({vid_score}%)
    - Audio: {aud_mood} ({aud_score}%)
    - Stress Level: {stress_score}/100 (Volume/Jitter)

    [CONVERSATION HISTORY]
    {history_str}

    [CURRENT INPUT]
    User: "{transcript}"

    {instruction_override}

    Generate the next response:
    """

    # --- 4. CALL GEMINI ---
    try:
        model = genai.GenerativeModel('gemini-2.5-flash')
        response = model.generate_content(full_prompt)
        reply = response.text.strip()

        return {
            "reply": reply,
            "status": "success",
            "meta": {
                "user_state": user_state,
                "history_used": len(chat_history)
            }
        }
    # ... inside generate_ai_response ...

    except Exception as e:
        # PRINT THE ACTUAL ERROR to the console so we know what is wrong
        print(f"\n[!] Gemini Logic Error: {e}")
        
        # Return a safe dictionary that includes 'meta' to prevent crashes
        return {
            "reply": "I'm having trouble connecting to my brain right now.",
            "status": "error",
            "meta": {
                "user_state": "error_state",
                "error_message": str(e)
            }
        }
    
# ... (All your imports and functions should be above this) ...

# ==========================================
# TEST BLOCK: TEXT-ONLY VERIFICATION
# ==========================================
if __name__ == "__main__":
    print("\n--- Testing Gemini Service (Cognition Layer) ---")
    
    # Check if API Key is detected
    if not os.getenv("GEMINI_API_KEY"):
        print("ERROR: GEMINI_API_KEY is missing in .env file!")
        exit()
    else:
        print("API Key detected.")

    # --- Scenario 1: Normal Conversation ---
    print("\n[Scenario 1]: User is calm/neutral.")
    transcript_1 = "I am ready to start the interview."
    
    # We pass 'fake' neutral biometric data just to satisfy the function arguments
    response_1 = generate_ai_response(
        transcript=transcript_1,
        video_emotions={"neutral": 90.0, "happy": 10.0},
        audio_emotions={"neutral": 90.0},
        stress_score=10.0, # Low stress
        chat_history=[]
    )
    print(f"User said: '{transcript_1}'")
    print(f"AI Reply:  {response_1['reply']}")
    print(f"Detected State: {response_1['meta'].get('user_state')}")

    # --- Scenario 2: Testing the "Screaming/Rage" Logic ---
    print("\n[Scenario 2]: User is screaming (Simulating High Stress/Anger).")
    transcript_2 = "I told you I don't want to talk about that!!"
    
    # We pass 'fake' angry data to see if the AI detects the rage
    response_2 = generate_ai_response(
        transcript=transcript_2,
        video_emotions={"angry": 85.0, "neutral": 15.0},
        audio_emotions={"angry": 90.0},
        stress_score=88.0, # HIGH STRESS -> Should trigger 'enraged' logic
        chat_history=[{"role": "assistant", "content": "Can you tell me about your weakness?"}]
    )
    print(f"User said: '{transcript_2}'")
    print(f"AI Reply:  {response_2['reply']}")
    print(f"Detected State: {response_2['meta'].get('user_state')}")
    
    print("\n-------------------------------------------")
    if response_1['status'] == 'success':
        print("SUCCESS: Gemini is connected and responding!")
    else:
        print("FAILED: Check your API Key or Internet connection.")