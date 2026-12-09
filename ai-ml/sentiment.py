positive = {"good", "great", "love", "happy", "delicious", "excellent"}
negative = {"bad", "slow", "late", "cold", "hate", "angry", "disappointed"}

def analyze(text):
    words = set(text.lower().split())
    if words & positive:
        return "positive"
    if words & negative:
        return "negative"
    return "neutral"
