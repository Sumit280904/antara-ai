"""
Test the Antara scoring engine with complex emotional sentences.
Uses OpenRouter — much higher rate limits than Groq.
"""
import requests
import json
import time

API = "http://127.0.0.1:8000/analyze/full"

TESTS = [
    # (Category, Text, Expected score range)
    
    # 🧠 1. Multi-layered Emotion
    ("1. Multi-layered", "I finally achieved everything I worked for, and everyone is proud of me, but somehow I feel more lost than ever.", "3.5-5.0"),
    ("1. Multi-layered", "I should be happy because things are going exactly as planned, yet I can't shake this constant anxiety.", "3.5-5.0"),
    ("1. Multi-layered", "I'm exhausted from pushing myself so hard, but stopping now feels even worse.", "3.0-4.5"),

    # 🔥 2. Achievement + Emotional Void
    ("2. Achievement+Void", "I got everything I wanted, but none of it feels meaningful anymore.", "3.0-4.5"),
    ("2. Achievement+Void", "I succeeded in ways I never imagined, yet I don't feel any closer to being happy.", "3.0-4.5"),
    ("2. Achievement+Void", "I completed all my goals today, but I still feel like I've done nothing important.", "3.5-5.0"),

    # 🤯 3. Contradictions WITHOUT keywords
    ("3. No keywords", "I'm smiling, celebrating, and surrounded by people, yet inside I feel completely alone.", "2.5-4.0"),
    ("3. No keywords", "Everything is fine, everything is working, and still something feels deeply wrong.", "3.0-4.5"),
    ("3. No keywords", "I'm not sad, I'm not happy either, just existing.", "3.5-4.5"),

    # 😶 4. Emotional Suppression
    ("4. Suppression", "I keep telling everyone I'm okay, and maybe I am, but it feels like I'm just convincing myself.", "3.5-4.5"),
    ("4. Suppression", "I laughed the whole day, but none of it felt real.", "3.0-4.5"),
    ("4. Suppression", "I don't feel bad, I just don't feel anything at all.", "2.5-4.0"),

    # ⚡ 5. Future Anxiety + Present Success
    ("5. Future Anxiety", "I'm proud of what I achieved today, but I'm terrified I won't be able to keep it up tomorrow.", "4.5-6.0"),
    ("5. Future Anxiety", "Things are finally going my way, yet I can't stop worrying about losing it all.", "4.5-5.5"),
    ("5. Future Anxiety", "I reached my goal, and now I'm scared of what comes next.", "4.5-6.0"),

    # 😵 6. Burnout
    ("6. Burnout", "I'm doing everything right, hitting all my targets, but I feel completely drained and disconnected.", "3.0-4.5"),
    ("6. Burnout", "I've never been more productive, and never felt this exhausted.", "4.0-5.5"),
    ("6. Burnout", "I keep achieving more, but it's costing me more than I expected.", "3.5-5.0"),

    # 🧩 7. Philosophical
    ("7. Philosophical", "I don't know if I'm tired of trying or just tired of caring.", "2.5-4.0"),
    ("7. Philosophical", "Maybe I'm not unhappy, just not excited about anything anymore.", "3.5-4.5"),
    ("7. Philosophical", "I feel like I'm moving forward, but not going anywhere.", "3.0-4.5"),

    # 😏 8. Sarcasm
    ("8. Sarcasm", "Oh great, another perfect day where absolutely nothing went wrong… just like always.", "3.0-4.5"),
    ("8. Sarcasm", "I just love how everything keeps falling apart at the best possible time.", "2.5-4.0"),
    ("8. Sarcasm", "Yeah, I'm doing fantastic — if surviving counts as thriving.", "2.5-4.0"),

    # 🧠 9. Identity Conflict
    ("9. Identity", "I don't recognize the person I've become, even though I worked hard to be here.", "3.0-4.5"),
    ("9. Identity", "I got what I thought I wanted, but I'm not sure I wanted this version of my life.", "3.5-4.5"),

    # 🧪 10. Ultra Complex
    ("10. Ultra Complex", "I'm proud of how far I've come, and I know I've done well, but there's this quiet feeling that none of it really matters.", "3.5-5.0"),
    ("10. Ultra Complex", "Everything is finally stable and under control, yet I feel more restless than ever before.", "3.5-5.0"),
    ("10. Ultra Complex", "I achieved success, gained recognition, and proved myself, but I still feel like I'm missing something important.", "4.0-5.5"),
    ("10. Ultra Complex", "I don't feel like giving up, but I also don't feel like continuing.", "3.0-4.0"),

    # ✅ BONUS: Simple positive (the original bug)
    ("BONUS: Positive", "My day is hectic but it is a lot more productive. I have achieved my goals today, I am exhausted.", "6.0-8.0"),
]

def test_sentence(category, text, expected):
    for attempt in range(3):
        try:
            payload = {
                "reflection_text": text,
                "journal_text": "",
                "questionnaire_data": {},
                "energy_level": 5,
                "sleep_quality": 5,
                "stress_level": 5,
                "social_active": 0,
                "historical_scores": [5, 5, 5],
                "historical_triggers": [],
                "historical_logs": [],
                "user_profile": {},
            }
            resp = requests.post(API, json=payload, timeout=60)
            if resp.status_code in (503, 429):
                print(f"      [Retry {attempt+1}] {resp.status_code} — waiting 10s...")
                time.sleep(10)
                continue
            if resp.status_code != 200:
                return category, text[:60], f"ERR {resp.status_code}", expected, "❌", "?"
            
            data = resp.json()
            score = data.get("wellbeingScore", "?")
            sentiment = data.get("personalizedAnalysis", {}).get("overall_sentiment", "?")
            explanation = data.get("personalizedAnalysis", {}).get("explanation", "")[:120]
            
            lo, hi = expected.split("-")
            lo, hi = float(lo), float(hi)
            
            in_range = lo <= float(score) <= hi
            status = "✅" if in_range else ("⚠️" if abs(float(score) - (lo+hi)/2) < 1.5 else "❌")
            
            return category, text[:60], score, expected, status, sentiment, explanation
        except Exception as e:
            if attempt < 2:
                time.sleep(8)
                continue
            return category, text[:60], "FAIL", expected, "❌", "?", str(e)[:60]
    return category, text[:60], "TIMEOUT", expected, "❌", "?", ""

if __name__ == "__main__":
    print("\n" + "=" * 120)
    print("  ANTARA SCORING ENGINE — FULL EVALUATION (31 sentences)")
    print("=" * 120)
    
    results = []
    passed = 0
    close = 0
    failed = 0
    
    for i, (cat, text, expected) in enumerate(TESTS):
        print(f"\n[{i+1}/{len(TESTS)}] {text[:75]}...")
        result = test_sentence(cat, text, expected)
        results.append(result)
        
        score_str = str(result[2])
        print(f"  → Score: {score_str}  |  Expected: {expected}  |  {result[4]}")
        
        if result[4] == "✅":
            passed += 1
        elif result[4] == "⚠️":
            close += 1
        else:
            failed += 1
        
        time.sleep(3)
    
    # Print results table
    print("\n\n" + "=" * 120)
    print(f"{'Category':<22} {'Score':>6} {'Expected':>10} {'OK':>4}  {'Sentiment':<10}  Text")
    print("-" * 120)
    
    current_cat = ""
    for r in results:
        cat = r[0]
        text = r[1]
        score = str(r[2])
        expected = r[3]
        status = r[4]
        sentiment = str(r[5]) if len(r) > 5 else "?"
        
        if cat != current_cat:
            if current_cat:
                print("-" * 120)
            current_cat = cat
        print(f"{cat:<22} {score:>6} {expected:>10} {status:>4}  {sentiment:<10}  {text}")
    
    print("=" * 120)
    total = len(TESTS)
    print(f"\n  ✅ {passed} passed  |  ⚠️ {close} close  |  ❌ {failed} failed  |  {total} total")
    print(f"  Accuracy: {round(passed/total*100)}% exact  |  {round((passed+close)/total*100)}% within range")
    print("=" * 120 + "\n")
