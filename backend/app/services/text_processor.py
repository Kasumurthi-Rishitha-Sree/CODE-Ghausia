# app/services/text_processor.py

def analyze_text_sentiment(text: str) -> dict:
    """
    DUMMY IMPLEMENTATION (For Hackathon/Testing)
    
    In the final version, this would use a BERT or RoBERTa model 
    to analyze the sentiment of the transcript.
    
    For now, it returns a 'neutral' placeholder so it doesn't impact 
    the Fusion Engine's weighted averages.
    """
    # We return 0.0 for everything. 
    # Since the Fusion Engine weight for text is 0.0, these values will be ignored.
    return {
        "happy": 0.0,
        "sad": 0.0,
        "angry": 0.0,
        "neutral": 100.0 # Defaulting to neutral is safer than all zeros
    }

if __name__ == "__main__":
    print("--- Dummy Text Processor ---")
    print(analyze_text_sentiment("I am so happy today"))