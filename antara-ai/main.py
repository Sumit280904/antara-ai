from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
import spacy
import joblib
import pandas as pd
import numpy as np
import re
import time
import math
from typing import Optional, List, Dict, Any
from logic_engine import AntaraLogicEngine
import sys
import os
import json
import traceback
from openai import OpenAI

# Groq as fallback
try:
    from groq import Groq
except ImportError:
    Groq = None

# Auto-load .env file (so user can put GROQ_API_KEY there)
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    # Manual .env loading if python-dotenv not installed
    env_path = os.path.join(os.path.dirname(__file__), ".env")
    if os.path.exists(env_path):
        with open(env_path) as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, val = line.split("=", 1)
                    os.environ.setdefault(key.strip(), val.strip())

app = FastAPI(title="Antara ML Engine", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ================================================================
#  MODEL LOADING
# ================================================================

services_status = {
    "logic_engine": False,
    "random_forest": False,
    "emotion_classifier": False,
    "sentiment_analyzer": False,
    "spacy_nlp": False,
    "embedding_model": False,
    "groq_recommendations": False,
}

# 1. Logic Engine
try:
    logic_engine = AntaraLogicEngine()
    services_status["logic_engine"] = True
    print("[OK] Logic Engine")
except Exception as e:
    logic_engine = None
    print("[FAIL] Logic Engine:", e)

# 2. Random Forest
rf_classifier = None
try:
    rf_classifier = joblib.load("models/cognitive_classifier.pkl")
    services_status["random_forest"] = True
    print("[OK] Random Forest")
except Exception as e:
    print("[WARN] Random Forest:", e)

# 3. RoBERTa Emotion Classifier
emotion_classifier = None
try:
    print("Loading RoBERTa Emotion Classifier...")
    from transformers import pipeline as hf_pipeline
    emotion_classifier = hf_pipeline(
        "text-classification",
        model="SamLowe/roberta-base-go_emotions",
        top_k=None
    )
    services_status["emotion_classifier"] = True
    print("[OK] Emotion Classifier (28 emotions)")
except Exception as e:
    print("[FAIL] Emotion Classifier:", e)

# 3b. Sentiment Analyzer (Twitter-trained — handles slang, informal language)
sentiment_analyzer = None
try:
    print("Loading Sentiment Analyzer (Twitter RoBERTa)...")
    try:
        _hf = hf_pipeline
    except NameError:
        from transformers import pipeline as hf_pipeline
        _hf = hf_pipeline
    sentiment_analyzer = _hf(
        "sentiment-analysis",
        model="cardiffnlp/twitter-roberta-base-sentiment-latest",
        top_k=None
    )
    services_status["sentiment_analyzer"] = True
    print("[OK] Sentiment Analyzer (trained on 124M tweets)")
except Exception as e:
    print("[FAIL] Sentiment Analyzer:", e)

# 4. Spacy NLP
nlp = None
try:
    nlp = spacy.load("en_core_web_sm")
    services_status["spacy_nlp"] = True
    print("[OK] Spacy NLP")
except OSError:
    try:
        import subprocess
        subprocess.run([sys.executable, "-m", "spacy", "download", "en_core_web_sm"], check=True)
        nlp = spacy.load("en_core_web_sm")
        services_status["spacy_nlp"] = True
        print("[OK] Spacy NLP (downloaded)")
    except Exception as e:
        print("[FAIL] Spacy:", e)

# 5. Embedding Model
embedding_model = None
try:
    print("Loading Embedding Model...")
    from sentence_transformers import SentenceTransformer
    embedding_model = SentenceTransformer("all-MiniLM-L6-v2")
    services_status["embedding_model"] = True
    print("[OK] Embedding Model")
except Exception as e:
    print("[FAIL] Embedding Model:", e)

# 6. LLM Provider — OpenRouter (primary) or Groq (fallback)
OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "")
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
llm_client = None
llm_model = "meta-llama/llama-3.3-70b-instruct"  # OpenRouter model ID
llm_provider = None

if OPENROUTER_API_KEY:
    try:
        llm_client = OpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=OPENROUTER_API_KEY,
        )
        llm_provider = "openrouter"
        llm_model = "meta-llama/llama-3.3-70b-instruct"
        services_status["llm_reasoning"] = True
        print("[OK] OpenRouter (LLM reasoning + recommendations)")
    except Exception as e:
        print("[FAIL] OpenRouter:", e)

if llm_client is None and GROQ_API_KEY and Groq:
    try:
        llm_client = Groq(api_key=GROQ_API_KEY)
        llm_provider = "groq"
        llm_model = "llama-3.3-70b-versatile"
        services_status["llm_reasoning"] = True
        print("[OK] Groq (LLM reasoning + recommendations — fallback)")
    except Exception as e:
        print("[FAIL] Groq:", e)

if llm_client is None:
    print("[WARN] No LLM API key set (OPENROUTER_API_KEY or GROQ_API_KEY) — reasoning will fail")

# Keep backward compat alias
groq_client = llm_client

print("\n" + "=" * 55)
print("  ANTARA ML ENGINE v2.0")
print("  Analysis: PURE ML | Recommendations: AI-personalized")
print("=" * 55)
for svc, ok in services_status.items():
    print("  " + ("[OK]" if ok else "[--]") + " " + svc)
print("=" * 55 + "\n")


# ================================================================
#  EMOTION TAXONOMY
# ================================================================
POSITIVE_EMOTIONS = {
    "joy", "love", "admiration", "approval", "caring", "excitement",
    "gratitude", "optimism", "pride", "relief", "amusement", "desire"
}
NEGATIVE_EMOTIONS = {
    "sadness", "anger", "annoyance", "disappointment", "disapproval",
    "disgust", "embarrassment", "fear", "grief", "nervousness", "remorse"
}
NEUTRAL_EMOTIONS = {"neutral", "realization", "surprise", "curiosity", "confusion"}

AFFECT_AXIS_MAP = {
    "Joy": ["joy", "amusement", "excitement", "love", "desire", "relief", "optimism"],
    "Stress": ["nervousness", "fear", "annoyance", "anger", "disgust"],
    "Focus": ["realization", "curiosity", "approval", "admiration"],
    "Calm": ["relief", "neutral", "gratitude", "caring"],
    "Anxiety": ["nervousness", "fear", "embarrassment", "confusion", "grief"],
}


# ================================================================
#  REQUEST MODEL
# ================================================================
class FullAnalysisRequest(BaseModel):
    reflection_text: Optional[str] = ""
    journal_text: Optional[str] = ""
    questionnaire_data: Optional[Dict[str, Any]] = {}
    energy_level: int = 5
    sleep_quality: int = 5
    stress_level: int = 5
    social_active: int = 0
    historical_scores: List[float] = []
    historical_triggers: List[str] = []
    historical_logs: Optional[List[Dict[str, Any]]] = []
    user_profile: Optional[Dict[str, Any]] = {}


# ================================================================
#  ML PIPELINE FUNCTIONS
# ================================================================

# Common slang compounds that get split by spaces but mean one word
# Key: space-separated form → correct compound form
SLANG_COMPOUNDS = {
    "bad ass": "badass", "bad ass ": "badass ",
    "kick ass": "kickass", "kick ass ": "kickass ",
    "hard core": "hardcore",
    "break through": "breakthrough",
    "burnt out": "burnout", "burned out": "burnout",
    "freak out": "freaking out",
    "work out": "workout",
    "break down": "breakdown",
    "melt down": "meltdown",
    "fed up": "fed-up",
    "pissed off": "pissed-off",
    "stressed out": "stressed",
    "worn out": "exhausted",
    "wiped out": "exhausted",
}

# Common misspellings/typos → correct form
# Focus on emotion-critical words that MUST be understood correctly
TYPO_CORRECTIONS = {
    # Crisis-critical terms (must never be misunderstood)
    "sucidal": "suicidal", "suicde": "suicide", "suicdal": "suicidal",
    "sicidal": "suicidal", "sucide": "suicide", "sucidie": "suicide",
    "suiciadal": "suicidal", "suicidal": "suicidal", "suiside": "suicide",
    "selh harm": "self harm", "self har": "self harm", "selfharm": "self harm",
    "killl": "kill", "kil myself": "kill myself", "kms": "kill myself",
    # Strong emotion terms
    "depresed": "depressed", "depressd": "depressed", "deppressed": "depressed",
    "anxios": "anxious", "anixous": "anxious", "anxous": "anxious",
    "hopeles": "hopeless", "hopless": "hopeless", "hopelss": "hopeless",
    "worthles": "worthless", "wothless": "worthless", "worthlss": "worthless",
    "lonley": "lonely", "lonly": "lonely", "lonly": "lonely",
    "exhusted": "exhausted", "exausted": "exhausted", "exhaused": "exhausted",
    "panick": "panic", "pannick": "panic", "panik": "panic",
    "terible": "terrible", "teribble": "terrible", "terible": "terrible",
    "awfull": "awful", "aweful": "awful",
    "misrable": "miserable", "miserble": "miserable",
    "emtpy": "empty", "empyt": "empty",
    "scred": "scared", "scarred": "scared", "scareed": "scared",
    "angery": "angry", "anrgy": "angry",
    # Positive terms that could be misunderstood
    "gerat": "great", "graet": "great",
    "amazin": "amazing", "amzing": "amazing",
    "happpy": "happy", "hapy": "happy",
    "excitd": "excited", "exicted": "excited",
    "wonderfull": "wonderful", "wondeful": "wonderful",
    "fantasic": "fantastic", "fantatic": "fantastic",
}

# Crisis keywords — used as a SAFETY NET only, not primary detection.
# These trigger immediate crisis flags even if models don't catch it
# (e.g., due to remaining typos or unusual phrasing).
CRISIS_KEYWORDS = [
    "suicide", "suicidal", "kill myself", "end my life", "end it all",
    "don't want to live", "dont want to live", "want to die",
    "wanna die", "rather be dead", "better off dead",
    "no reason to live", "not worth living", "can't go on",
    "self harm", "self-harm", "cut myself", "hurt myself",
    "overdose", "jump off", "hang myself",
]


def preprocess_user_text(text: str) -> str:
    """
    Normalize user text BEFORE model inference.
    Handles typos, slang compounds, and informal language
    so models receive cleaner input for better accuracy.
    """
    if not text or not text.strip():
        return text

    result = text.lower()

    # 1. Fix slang compounds ("bad ass" → "badass")
    for spaced, compound in SLANG_COMPOUNDS.items():
        result = result.replace(spaced, compound)

    # 2. Fix known typos ("sucidal" → "suicidal")
    # Use word boundaries to avoid partial replacements
    for typo, correction in TYPO_CORRECTIONS.items():
        # Simple replacement — these are unique enough to not cause false positives
        result = re.sub(r'\b' + re.escape(typo) + r'\b', correction, result)

    # 3. Preserve original casing for the corrected text
    #    (models handle both cases, but let's keep it natural)
    #    We lowercase for matching, but return mixed case by patching originals
    #    Actually, models work better with lowercase for informal text
    return result


def split_into_sentences(text: str) -> list:
    """Split text into individual sentences for per-sentence analysis."""
    if not text or not text.strip():
        return []
    # Use regex to split on sentence boundaries
    sentences = re.split(r'(?<=[.!?])\s+|\n+', text.strip())
    # Filter out empty/tiny fragments and clean up
    result = [s.strip() for s in sentences if s.strip() and len(s.strip()) > 3]
    # If no sentence boundaries found, treat entire text as one sentence
    if not result and text.strip():
        result = [text.strip()]
    return result


def build_user_text(reflection: str, journal: str, questionnaire: dict) -> str:
    """
    Combine all user-written text into one analysis string.
    Journal + reflection are PRIMARY inputs.
    Questionnaire VALUES (not keys) are secondary context.
    Applies text preprocessing to normalize typos and slang.
    """
    parts = []
    if journal and journal.strip():
        parts.append(journal.strip())
    if reflection and reflection.strip():
        parts.append(reflection.strip())

    # Only add questionnaire VALUES as context, not the field names
    q_context = []
    mood = questionnaire.get("mood", "")
    if mood:
        q_context.append("I am feeling " + str(mood).lower())
    energy = questionnaire.get("energy", "")
    if energy:
        q_context.append("my energy is " + str(energy).lower())
    sleep = questionnaire.get("sleep", "")
    if sleep:
        q_context.append("I slept " + str(sleep).lower())
    stress = questionnaire.get("stress", "")
    if stress:
        q_context.append("my stress is " + str(stress).lower())
    highlight = questionnaire.get("highlight", "")
    if highlight and highlight.lower() not in ["nothing", "nothing really", "n/a", ""]:
        q_context.append("today's highlight was " + str(highlight))

    if q_context:
        parts.append(". ".join(q_context) + ".")

    raw = " ".join(parts)

    # Preprocess: fix typos, normalize slang compounds
    return preprocess_user_text(raw)


def run_emotion_analysis(user_text: str) -> list:
    """RoBERTa — classifies the user's actual text into 28 emotions."""
    if emotion_classifier is None:
        raise RuntimeError("Emotion classifier not loaded")
    if not user_text.strip():
        return []

    output = emotion_classifier(user_text[:512])
    return sorted(output[0], key=lambda x: x["score"], reverse=True) if output else []


def run_sentence_level_emotion_analysis(user_text: str) -> dict:
    """
    Sentence-level emotion analysis with worst-sentence weighting.
    Uses BATCHED inference for ~3-5x speedup over per-sentence loops.
    Analyzes each sentence independently so extreme negatives in one sentence
    aren't diluted by positives in another.
    Returns: combined emotions, per-sentence results, worst_sentence info.
    """
    if emotion_classifier is None:
        raise RuntimeError("Emotion classifier not loaded")
    if not user_text.strip():
        return {"combined_emotions": [], "sentence_results": [], "worst_score": 5.0}

    sentences = split_into_sentences(user_text)
    if not sentences:
        sentences = [user_text]

    # Filter valid sentences
    valid_sents = [s for s in sentences if s.strip() and len(s.strip()) >= 3]
    if not valid_sents:
        valid_sents = [user_text] if user_text.strip() else []

    if not valid_sents:
        return {"combined_emotions": [], "sentence_results": [], "worst_score": 5.0}

    # BATCHED inference — process all sentences at once instead of one-by-one
    truncated = [s[:512] for s in valid_sents]
    try:
        batch_output = emotion_classifier(truncated, batch_size=len(truncated))
    except Exception:
        # Fallback to single-text analysis if batching fails
        batch_output = [emotion_classifier(t)[0] if emotion_classifier(t) else [] for t in truncated]

    sentence_results = []
    for sent, output in zip(valid_sents, batch_output):
        if output:
            emotions = sorted(output, key=lambda x: x["score"], reverse=True)
            pos = sum(e["score"] for e in emotions if e["label"] in POSITIVE_EMOTIONS)
            neg = sum(e["score"] for e in emotions if e["label"] in NEGATIVE_EMOTIONS)
            valence = (pos - neg) / max(pos + neg, 0.001)
            sentence_results.append({
                "sentence": sent,
                "emotions": emotions,
                "pos": pos,
                "neg": neg,
                "valence": valence,
            })

    if not sentence_results:
        # Fallback to whole-text analysis
        emotions = run_emotion_analysis(user_text)
        pos = sum(e["score"] for e in emotions if e["label"] in POSITIVE_EMOTIONS)
        neg = sum(e["score"] for e in emotions if e["label"] in NEGATIVE_EMOTIONS)
        valence = (pos - neg) / max(pos + neg, 0.001)
        return {
            "combined_emotions": emotions,
            "sentence_results": [{"sentence": user_text, "emotions": emotions, "pos": pos, "neg": neg, "valence": valence}],
            "worst_score": valence,
        }

    # Worst-sentence weighting: the most negative sentence gets 2x weight
    # This prevents "I had pizza. I want to die." from averaging to neutral
    worst_idx = min(range(len(sentence_results)), key=lambda i: sentence_results[i]["valence"])
    worst_valence = sentence_results[worst_idx]["valence"]

    # Weighted combination of all sentence emotions
    # Each sentence contributes equally, except worst sentence gets 2x weight
    emotion_accum = {}
    total_weight = 0
    for i, sr in enumerate(sentence_results):
        weight = 2.0 if i == worst_idx else 1.0
        total_weight += weight
        for e in sr["emotions"]:
            if e["label"] not in emotion_accum:
                emotion_accum[e["label"]] = 0.0
            emotion_accum[e["label"]] += e["score"] * weight

    # Normalize
    combined = [{"label": k, "score": v / total_weight} for k, v in emotion_accum.items()]
    combined = sorted(combined, key=lambda x: x["score"], reverse=True)

    return {
        "combined_emotions": combined,
        "sentence_results": sentence_results,
        "worst_score": worst_valence,
        "num_sentences": len(sentence_results),
        "worst_sentence": sentence_results[worst_idx]["sentence"],
    }


def run_sentiment_analysis(user_text: str) -> dict:
    """
    Twitter-trained sentiment model — understands slang, informal language.
    Uses BATCHED inference for ~3-5x speedup over per-sentence loops.
    Returns per-sentence and overall sentiment scores.
    Handles words like 'badass', 'sick', 'fire' correctly because it was
    trained on 124M tweets where those words are used positively.
    """
    if sentiment_analyzer is None:
        # Fallback: no sentiment model available
        return {"positive": 0.33, "negative": 0.33, "neutral": 0.34, "sentence_sentiments": []}

    sentences = split_into_sentences(user_text)
    if not sentences:
        sentences = [user_text] if user_text.strip() else []

    # Filter valid sentences
    valid_sents = [s for s in sentences if s.strip() and len(s.strip()) >= 3]
    if not valid_sents:
        return {"positive": 0.33, "negative": 0.33, "neutral": 0.34, "sentence_sentiments": []}

    # BATCHED inference — process all sentences at once
    truncated = [s[:512] for s in valid_sents]
    try:
        batch_output = sentiment_analyzer(truncated, batch_size=len(truncated))
    except Exception:
        # Fallback to sequential if batching fails
        batch_output = []
        for t in truncated:
            try:
                out = sentiment_analyzer(t)
                batch_output.append(out[0] if out else [])
            except Exception:
                batch_output.append([])

    sentence_sentiments = []
    for sent, output in zip(valid_sents, batch_output):
        if output:
            scores = {item["label"].lower(): item["score"] for item in output}
            sentence_sentiments.append({
                "sentence": sent,
                "positive": scores.get("positive", 0),
                "negative": scores.get("negative", 0),
                "neutral": scores.get("neutral", 0),
            })

    if not sentence_sentiments:
        return {"positive": 0.33, "negative": 0.33, "neutral": 0.34, "sentence_sentiments": []}

    # Overall sentiment: average across sentences, but worst sentence gets 2x weight
    worst_idx = max(range(len(sentence_sentiments)), key=lambda i: sentence_sentiments[i]["negative"])
    total_weight = 0
    pos_sum, neg_sum, neu_sum = 0.0, 0.0, 0.0
    for i, ss in enumerate(sentence_sentiments):
        weight = 2.0 if i == worst_idx else 1.0
        total_weight += weight
        pos_sum += ss["positive"] * weight
        neg_sum += ss["negative"] * weight
        neu_sum += ss["neutral"] * weight

    return {
        "positive": round(pos_sum / total_weight, 4),
        "negative": round(neg_sum / total_weight, 4),
        "neutral": round(neu_sum / total_weight, 4),
        "sentence_sentiments": sentence_sentiments,
        "worst_sentence_negative": sentence_sentiments[worst_idx]["negative"],
        "num_negative_sentences": sum(1 for ss in sentence_sentiments if ss["negative"] > 0.5),
        "num_sentences": len(sentence_sentiments),
    }


def detect_crisis_keywords(user_text: str) -> list:
    """
    SAFETY NET ONLY — scans for crisis keywords in preprocessed text.
    Returns a list of matched keywords as RAW SIGNALS.
    Does NOT assign crisis levels or scores — that's the LLM's job.
    """
    if not user_text:
        return []
    text_lower = user_text.lower()
    matched = []
    for keyword in CRISIS_KEYWORDS:
        if keyword in text_lower:
            matched.append(keyword)
    return matched


# ================================================================
#  CONTEXT-AWARE PRE-SCORING ENGINE
#  Uses REAL ML model outputs — no keyword guessing.
# ================================================================

CONTRAST_WORDS = {"but", "however", "yet", "although", "though", "still", "nevertheless"}


def compute_context_score(
    user_text: str,
    emotion_result: dict,
    sentiment_result: dict,
) -> dict:
    """
    Compute a context-aware wellbeing score using actual ML model outputs.

    KEY INSIGHT: Detects 3 patterns:
    1. "Positive + but + MORE positive" → genuine good day (score high)
    2. "Negative + but + positive" → overcoming / resilience (score moderate-high)
    3. "Positive + but + NEGATIVE" → emotional rejection / dissonance (score LOW)
       This is the critical pattern: "I achieved everything but feel empty"
       Achievement words HURT the score here because they create cognitive dissonance.
    """
    if not user_text or not user_text.strip():
        return {
            "anchor_score": 5.0,
            "analysis_notes": "No text provided — defaulting to neutral.",
            "dominant_clause": "neutral",
        }

    text_lower = user_text.lower()
    notes = []

    # ── Step 1: Get per-sentence ML outputs ──────────────────────
    sentence_sentiments = sentiment_result.get("sentence_sentiments", [])
    sentence_emotions = emotion_result.get("sentence_results", [])

    if not sentence_sentiments:
        pos = sentiment_result.get("positive", 0.33)
        neg = sentiment_result.get("negative", 0.33)
        overall = 1.0 + 4.5 * (pos - neg + 1.0)  # maps [-1,1] → [1,10]
        return {
            "anchor_score": round(max(0.5, min(10.0, overall)), 1),
            "analysis_notes": "Single-sentence analysis from sentiment model.",
            "dominant_clause": "positive" if pos > neg else "negative" if neg > pos else "neutral",
        }

    # ── Step 2: Detect contrast structure ────────────────────────
    has_contrast = False
    contrast_indices = set()

    for i, ss in enumerate(sentence_sentiments):
        sent = ss.get("sentence", "").lower()
        words_in_sent = set(sent.split())
        if words_in_sent & CONTRAST_WORDS:
            has_contrast = True
            contrast_indices.add(i)
            if i + 1 < len(sentence_sentiments):
                contrast_indices.add(i + 1)

    # ── Step 3: Classify the contrast pattern ────────────────────
    # Determine if pre-contrast is positive and post-contrast is negative
    # This is the KEY to detecting "achievement → rejection"
    pre_contrast_positive = False
    post_contrast_negative = False
    is_rejection_pattern = False

    if has_contrast and len(sentence_sentiments) >= 2:
        # Compute average sentiment for pre-contrast and post-contrast clauses
        pre_pos_total = 0.0
        pre_neg_total = 0.0
        pre_count = 0
        post_pos_total = 0.0
        post_neg_total = 0.0
        post_count = 0

        for i, ss in enumerate(sentence_sentiments):
            if i in contrast_indices:
                post_pos_total += ss.get("positive", 0)
                post_neg_total += ss.get("negative", 0)
                post_count += 1
            else:
                pre_pos_total += ss.get("positive", 0)
                pre_neg_total += ss.get("negative", 0)
                pre_count += 1

        pre_pos_avg = pre_pos_total / max(1, pre_count)
        pre_neg_avg = pre_neg_total / max(1, pre_count)
        post_pos_avg = post_pos_total / max(1, post_count)
        post_neg_avg = post_neg_total / max(1, post_count)

        pre_contrast_positive = pre_pos_avg > pre_neg_avg
        post_contrast_negative = post_neg_avg > post_pos_avg

        # REJECTION PATTERN: positive before + negative after
        # "I achieved X but it means nothing" / "I should be happy but I'm not"
        if pre_contrast_positive and post_contrast_negative:
            is_rejection_pattern = True
            notes.append("⚠️ REJECTION PATTERN: positive expectation → emotional negation.")

        # RESILIENCE PATTERN: negative before + positive after
        # "Day was tough but I pushed through"
        elif not pre_contrast_positive and not post_contrast_negative:
            notes.append("RESILIENCE PATTERN: negative context → positive outcome.")

    # ── Step 4: Compute per-sentence scores ──────────────────────
    weighted_scores = []
    weights = []

    for i, ss in enumerate(sentence_sentiments):
        pos = ss.get("positive", 0)
        neg = ss.get("negative", 0)

        # Convert model output to 1-10 score
        # RoBERTa outputs pos+neg+neu=1.0, so (pos-neg) ∈ [-1,1]
        # Map to [1,10]: score = 1 + 4.5 * (pos - neg + 1)
        sent_score = 1.0 + 4.5 * (pos - neg + 1.0)
        sent_score = max(1.0, min(10.0, sent_score))

        # COMPRESS extreme scores toward center (sqrt dampening)
        # This prevents "pure positive" from always hitting 10.0
        # and "pure negative" from always hitting 1.0
        center = 5.5
        deviation = sent_score - center
        if abs(deviation) > 2.0:
            sign = 1 if deviation > 0 else -1
            compressed = 2.0 + math.sqrt(abs(deviation) - 2.0) * 1.5
            sent_score = center + sign * compressed
        sent_score = max(1.0, min(10.0, sent_score))

        # Check if this sentence has achievement/pride emotions
        achievement_boost = 0.0
        if i < len(sentence_emotions):
            se = sentence_emotions[i]
            emos = {e["label"]: e["score"] for e in se.get("emotions", [])}
            achievement_signal = (
                emos.get("pride", 0) + emos.get("admiration", 0) +
                emos.get("approval", 0) + emos.get("optimism", 0) +
                emos.get("excitement", 0)
            )
            if achievement_signal > 0.15:
                achievement_boost = min(1.2, achievement_signal * 3.0)

        # CRITICAL: How to apply achievement boost depends on the pattern
        if is_rejection_pattern:
            if i not in contrast_indices and achievement_boost > 0:
                notes.append(
                    "Sentence " + str(i+1) + ": achievement suppressed (rejected by later clause)"
                )
            elif i in contrast_indices and achievement_boost > 0:
                sent_score = min(10.0, sent_score + achievement_boost)
                notes.append("Sentence " + str(i+1) + ": post-contrast achievement (+{:.1f})".format(achievement_boost))
        else:
            if achievement_boost > 0:
                sent_score = min(10.0, sent_score + achievement_boost)
                notes.append("Sentence " + str(i+1) + ": achievement emotions (+{:.1f})".format(achievement_boost))

        # Weight: post-contrast sentences get 70% weight
        if has_contrast and i in contrast_indices:
            w = 0.7 / max(1, len(contrast_indices))
        elif has_contrast:
            w = 0.3 / max(1, len(sentence_sentiments) - len(contrast_indices))
        else:
            w = 1.0 / len(sentence_sentiments)

        weighted_scores.append(sent_score * w)
        weights.append(w)

    # ── Step 5: Compute final anchor ─────────────────────────────
    total_weight = sum(weights)
    if total_weight > 0:
        anchor = sum(weighted_scores) / total_weight
    else:
        anchor = 5.0

    # Mild dissonance adjustment for rejection pattern
    if is_rejection_pattern:
        anchor -= 0.5
        notes.append("Dissonance adjustment: -0.5 (achievement + rejection)")

    anchor = round(max(0.5, min(10.0, anchor)), 1)

    # Determine dominant sentiment
    if anchor >= 6.0:
        dominant = "positive"
    elif anchor <= 4.0:
        dominant = "negative"
    else:
        dominant = "mixed"

    if has_contrast and not is_rejection_pattern:
        notes.insert(0, "Contrast structure detected — later clauses weighted at 70%.")

    # ── Step 6: Crisis override ──────────────────────────────────
    crisis_hits = [kw for kw in CRISIS_KEYWORDS if kw in text_lower]
    if crisis_hits:
        anchor = min(anchor, 1.5)
        notes.append("CRISIS OVERRIDE: keywords " + str(crisis_hits) + " → score capped at 1.5")
        dominant = "negative"

    return {
        "anchor_score": anchor,
        "analysis_notes": " | ".join(notes) if notes else "Standard ML-driven analysis.",
        "dominant_clause": dominant,
    }



def run_intelligent_reasoning(
    user_text: str,
    emotion_result: dict,
    sentiment_result: dict,
    proprietary: dict,
    triggers: list,
    trigger_clusters: dict,
    crisis_keywords: list,
    user_profile: dict,
    historical_logs: list,
    historical_scores: list,
    questionnaire: dict,
    context_analysis: dict = None,
) -> dict:
    """
    CORE INTELLIGENCE — Groq LLM reasons about ALL raw ML signals
    AND generates recommendations in a SINGLE call.

    This function is the BRAIN of the system. It receives raw numbers from
    ML models and interprets them in context of the user's profile, history,
    and current state.

    NO hardcoded thresholds, NO fixed weights, NO rigid scoring formulas.
    The LLM decides what the numbers mean for THIS specific user.

    Input: ALL raw ML signal numbers + user context + precomputed context_analysis
    Output: wellbeing_score, crisis_level, severity, affect_spectrum,
            intelligence_report, emotions, personalized analysis,
            AND recommendations (merged in one LLM call for speed)
    """
    if llm_client is None:
        raise RuntimeError(
            "Groq reasoning engine is required but not available. "
            "Set GROQ_API_KEY environment variable to enable intelligent analysis."
        )

    # ── Use precomputed context analysis (avoid duplicate computation) ────────
    if context_analysis is None:
        context_analysis = compute_context_score(user_text, emotion_result, sentiment_result)
    anchor_score = context_analysis["anchor_score"]
    print("      -> Context anchor score: " + str(anchor_score) + "/10")
    print("         Notes: " + context_analysis["analysis_notes"])

    # ── Build raw ML signals summary ─────────────────────────────
    emotions = emotion_result.get("combined_emotions", [])
    top10 = emotions[:10] if emotions else []
    emo_str = "\n".join([
        "  " + e["label"] + ": " + str(round(e["score"] * 100, 2)) + "%"
        for e in top10
    ])

    # Per-sentence emotion breakdown
    sentence_emo_str = ""
    for sr in emotion_result.get("sentence_results", []):
        sent = sr.get("sentence", "")
        top3 = sorted(sr.get("emotions", []), key=lambda x: x["score"], reverse=True)[:3]
        top3_str = ", ".join([e["label"] + "=" + str(round(e["score"]*100, 1)) + "%" for e in top3])
        sentence_emo_str += '  "' + sent[:80] + '" → ' + top3_str + "\n"

    # Per-sentence sentiment breakdown
    sentence_sent_str = ""
    for ss in sentiment_result.get("sentence_sentiments", []):
        sent = ss.get("sentence", "")
        sentence_sent_str += (
            '  "' + sent[:80] + '" → pos=' + str(round(ss["positive"]*100, 1))
            + "%, neg=" + str(round(ss["negative"]*100, 1))
            + "%, neu=" + str(round(ss["neutral"]*100, 1)) + "%\n"
        )

    # Positive/negative emotion totals
    pos_total = sum(e["score"] for e in emotions if e["label"] in POSITIVE_EMOTIONS)
    neg_total = sum(e["score"] for e in emotions if e["label"] in NEGATIVE_EMOTIONS)
    neu_total = sum(e["score"] for e in emotions if e["label"] in NEUTRAL_EMOTIONS)

    # RF + Logic Engine
    rf_label = proprietary.get("risk_label", "Unknown")
    rf_proba = proprietary.get("risk_probabilities", {})
    vol = proprietary.get("volatility", {})

    # ── Build user profile summary ───────────────────────────────
    profile_str = "No profile data available (new user)."
    if user_profile:
        extras = user_profile.get("onboardingExtras", {}) or {}
        goals = user_profile.get("trackingGoals", []) or []
        parts = []
        if goals:
            parts.append("Tracking goals: " + ", ".join(goals))
        if extras.get("copingActivities"):
            parts.append("Coping activities: " + ", ".join(extras["copingActivities"]))
        if extras.get("personalityTraits"):
            parts.append("Personality: " + ", ".join(extras["personalityTraits"]))
        if extras.get("stressors"):
            parts.append("Known stressors: " + ", ".join(extras["stressors"]))
        if extras.get("supportNetwork"):
            parts.append("Support network: " + str(extras["supportNetwork"]))
        if parts:
            profile_str = ". ".join(parts) + "."

    # ── Build historical context ─────────────────────────────────
    history_str = "No historical data available (new user — treat as unknown baseline)."
    most_recent_alert = ""
    duplicate_alert = ""
    if historical_logs and len(historical_logs) > 0:
        entries = []
        for log in historical_logs[-14:]:
            s = log.get("wellbeingScore", 5)
            mood = (log.get("questionnaireData", {}) or {}).get("mood", "N/A")
            date = str(log.get("date", "?"))[:10]
            log_triggers = log.get("extractedTriggers", [])
            crisis = log.get("crisisLevel", "unknown")
            sev = log.get("severityScore", None)
            entry = "Date: " + date + ", Score: " + str(s) + "/10"
            if crisis and crisis not in ("unknown", "none", "low"):
                entry += ", Crisis: " + str(crisis)
            if sev is not None:
                entry += ", Severity: " + str(sev) + "/100"
            if mood != "N/A":
                entry += ", Mood: " + str(mood)
            if log_triggers:
                entry += ", Triggers: " + ", ".join(log_triggers[:3])
            entries.append(entry)

        scores = [log.get("wellbeingScore", 5) for log in historical_logs[-14:]]
        avg = round(sum(scores) / len(scores), 1) if scores else 5.0
        recent_avg = round(sum(scores[-3:]) / len(scores[-3:]), 1) if len(scores) >= 3 else avg
        history_str = (
            str(len(entries)) + " days tracked. "
            + "Overall avg score: " + str(avg) + "/10. "
            + "Recent 3-day avg: " + str(recent_avg) + "/10.\n"
            + "Recent entries:\n" + "\n".join(entries[-7:])
        )

        # Build MOST RECENT ENTRY alert — critical for emotional inertia
        last = historical_logs[-1]
        last_score = last.get("wellbeingScore", 5)
        last_crisis = last.get("crisisLevel", "unknown")
        last_sev = last.get("severityScore", None)
        last_date = str(last.get("date", "?"))[:16]
        most_recent_alert = (
            "\n⚠️ MOST RECENT ENTRY (" + last_date + "):\n"
            "   Score: " + str(last_score) + "/10"
            + (", Crisis: " + str(last_crisis) if last_crisis not in ("unknown", "none", "low") else "")
            + (", Severity: " + str(last_sev) + "/100" if last_sev else "") + "\n"
            "   This is the entry IMMEDIATELY before the current one.\n"
            "   If this entry was a crisis (score < 3 or crisis=critical/severe),\n"
            "   the current entry's score should be HEAVILY influenced by this.\n"
            "   Emotional states don't flip dramatically in a short time."
        )

        # ── Detect DUPLICATE TEXT — prevents score drift ─────────
        duplicate_alert = ""
        if historical_logs and user_text.strip():
            current_clean = user_text.strip().lower()
            for prev_log in reversed(historical_logs[-5:]):
                prev_text = (prev_log.get("reflectionText", "") or "").strip().lower()
                prev_journal = (prev_log.get("journalText", "") or "").strip().lower()
                prev_combined = (prev_text + " " + prev_journal).strip()
                prev_score = prev_log.get("wellbeingScore", 5)

                # Check if texts are identical or very similar
                if not prev_combined:
                    continue

                # Exact match or near-match (one is substring of other)
                is_duplicate = (
                    current_clean == prev_combined
                    or current_clean == prev_text
                    or current_clean == prev_journal
                    or (len(current_clean) > 10 and current_clean in prev_combined)
                    or (len(prev_combined) > 10 and prev_combined in current_clean)
                )

                # Fuzzy match — same words in any order
                if not is_duplicate and len(current_clean) > 15:
                    current_words = set(current_clean.split())
                    prev_words = set(prev_combined.split())
                    if len(current_words) > 3 and len(prev_words) > 3:
                        overlap = len(current_words & prev_words) / max(len(current_words), len(prev_words))
                        is_duplicate = overlap > 0.85

                if is_duplicate:
                    duplicate_alert = (
                        "\n🚨 DUPLICATE TEXT DETECTED 🚨\n"
                        "   The user has submitted the SAME or nearly identical text as a recent entry.\n"
                        "   Previous score for this text: " + str(prev_score) + "/10\n"
                        "   YOUR SCORE MUST BE WITHIN ±0.5 OF " + str(prev_score) + ".\n"
                        "   Same input = same emotional state = same score.\n"
                        "   The score should NOT drift upward or downward for identical text.\n"
                        "   DO NOT interpret repeated text as 'stable and improving' — it is the SAME state.\n"
                    )
                    print("[DUPLICATE] Same text detected. Anchoring score to " + str(prev_score))
                    break

    elif historical_scores and len(historical_scores) > 1:
        avg = round(sum(historical_scores) / len(historical_scores), 1)
        recent_avg = round(sum(historical_scores[-3:]) / len(historical_scores[-3:]), 1) if len(historical_scores) >= 3 else avg
        history_str = (
            str(len(historical_scores)) + " days of scores available. "
            + "Overall avg: " + str(avg) + "/10. Recent 3-day avg: " + str(recent_avg) + "/10. "
            + "Recent scores: " + str(historical_scores[-7:])
        )

    # ── Build the reasoning prompt ───────────────────────────────
    prompt = (
        "You are the reasoning intelligence for Antara, a mental wellness platform.\n\n"
        "Your job: Receive RAW signals from multiple ML models, then REASON about what they mean "
        "for THIS specific user. You are the ONLY interpreter — there are NO hardcoded rules "
        "after you. Your output IS the final analysis.\n\n"

        "═══════════════════════════════════════════════\n"
        "RAW ML SIGNALS (these are facts — use them)\n"
        "═══════════════════════════════════════════════\n\n"

        "1. RoBERTa EMOTION MODEL (GoEmotions, 28 emotions):\n"
        "   Total positive emotion weight: " + str(round(pos_total * 100, 2)) + "%\n"
        "   Total negative emotion weight: " + str(round(neg_total * 100, 2)) + "%\n"
        "   Total neutral emotion weight: " + str(round(neu_total * 100, 2)) + "%\n"
        "   Top emotions:\n" + emo_str + "\n"
        "   Per-sentence breakdown:\n" + (sentence_emo_str or "   (single sentence input)\n") + "\n"

        "2. TWITTER RoBERTa SENTIMENT MODEL (trained on 124M tweets):\n"
        "   Overall — positive: " + str(round(sentiment_result.get("positive", 0) * 100, 1))
        + "%, negative: " + str(round(sentiment_result.get("negative", 0) * 100, 1))
        + "%, neutral: " + str(round(sentiment_result.get("neutral", 0) * 100, 1)) + "%\n"
        "   Per-sentence breakdown:\n" + (sentence_sent_str or "   (single sentence input)\n") + "\n"

        "3. RANDOM FOREST RISK CLASSIFIER (biometric signals):\n"
        "   Prediction: " + rf_label + "\n"
        "   Probabilities — Stable: " + str(round(rf_proba.get("stable", 0) * 100)) + "%, "
        "Monitor: " + str(round(rf_proba.get("monitor", 0) * 100)) + "%, "
        "Intervention: " + str(round(rf_proba.get("intervention", 0) * 100)) + "%\n"
        "   Input biometrics — Energy: " + str(questionnaire.get("energy", "N/A"))
        + ", Sleep: " + str(questionnaire.get("sleep", "N/A"))
        + ", Stress: " + str(questionnaire.get("stress", "N/A")) + "\n\n"

        "4. LOGIC ENGINE (trajectory analysis):\n"
        "   Volatility score: " + str(vol.get("volatility_score", 0)) + "\n"
        "   Momentum slope: " + str(vol.get("momentum_slope", 0)) + "\n"
        "   Risk status: " + str(vol.get("risk_status", "N/A")) + "\n\n"

        "5. SPACY NLP TRIGGERS: " + (", ".join(triggers[:8]) if triggers else "none detected") + "\n"
        "   Trigger clusters: " + (json.dumps(trigger_clusters) if trigger_clusters else "none") + "\n\n"

        "6. SAFETY NET — Crisis keywords found in text: "
        + (", ".join(crisis_keywords) if crisis_keywords else "NONE") + "\n"
        "   ⚠️ If ANY crisis keywords are present, this is a STRONG signal that must heavily "
        "influence your crisis_level and severity_score assessment.\n\n"

        "7. CONTEXT-AWARE ANCHOR SCORE (computed from per-sentence ML analysis):\n"
        "   Anchor score: " + str(anchor_score) + "/10\n"
        "   Reasoning: " + context_analysis["analysis_notes"] + "\n"
        "   Dominant sentiment: " + context_analysis["dominant_clause"] + "\n"
        "   ⚠️ This score was computed from per-sentence RoBERTa sentiment + emotion analysis.\n"
        "   It accounts for contrast words (but/however) and achievement emotions.\n"
        "   Your wellbeing_score MUST be within ±1.5 of this anchor ("
        + str(max(0.5, anchor_score - 1.5)) + " to " + str(min(10.0, anchor_score + 1.5)) + ").\n"
        "   You may only exceed this range if you have a VERY strong reason (explain in 'explanation').\n\n"

        "═══════════════════════════════════════════════\n"
        "USER CONTEXT\n"
        "═══════════════════════════════════════════════\n\n"

        "USER PROFILE:\n" + profile_str + "\n\n"
        "HISTORICAL DATA:\n" + history_str + "\n"
        + (most_recent_alert + "\n\n" if most_recent_alert else "\n")
        + (duplicate_alert + "\n" if duplicate_alert else "")
        + "CURRENT TEXT (preprocessed):\n"
        "\"" + (user_text[:500] if user_text else "No text provided") + "\"\n\n"
        "QUESTIONNAIRE DATA:\n" + json.dumps(questionnaire) + "\n\n"

        "═══════════════════════════════════════════════\n"
        "YOUR TASK\n"
        "═══════════════════════════════════════════════\n\n"

        "Reason through these signals step by step:\n"
        "1. What do the EMOTION model numbers tell you about this person's state?\n"
        "2. Does the SENTIMENT model agree or disagree? Why might they differ?\n"
        "3. What does the user's HISTORY tell you about their baseline?\n"
        "4. How unusual is today's state compared to their normal patterns?\n"
        "5. Are there crisis signals? How serious are they in context?\n"
        "6. What is the overall wellbeing score for THIS user TODAY?\n\n"

        "═══════════════════════════════════════════════\n"
        "SEMANTIC CONTEXT ANALYSIS (CRITICAL)\n"
        "═══════════════════════════════════════════════\n\n"

        "You MUST analyze the OVERALL MEANING of the text, not just individual words.\n"
        "The ML models detect emotions per-word — but YOU must understand the full sentence.\n\n"

        "STEP 1: Break the text into emotional components.\n"
        "  - Identify which parts are positive, negative, and achievement-related.\n"
        "  - Example: 'My day is hectic (negative) BUT it is a lot more productive (positive/achievement). "
        "I have achieved my goals today (strong achievement), I am exhausted (temporary physical state).'\n\n"

        "STEP 2: Handle CONTRAST WORDS (but, however, yet, although, though, still).\n"
        "  - When a sentence has a contrast word, the clause AFTER it carries MORE weight (~70%).\n"
        "  - 'I'm tired BUT I feel accomplished' → dominant feeling is ACCOMPLISHED (score higher)\n"
        "  - 'I had fun BUT now I feel empty' → dominant feeling is EMPTY (score lower)\n"
        "  - The LATER clause reveals what the user ACTUALLY feels — the earlier clause is context.\n\n"

        "STEP 3: Recognize COMPOUND emotional states.\n"
        "  - 'Productive exhaustion' = positive state (fulfilled + tired). Score: 6.5-8.0\n"
        "  - 'Anxious excitement' = mixed but leaning positive. Score: 5.5-7.0\n"
        "  - 'Numb sadness' = negative state (disengaged + sad). Score: 2.0-3.5\n"
        "  - 'Angry determination' = complex but productive. Score: 5.0-6.5\n\n"

        "STEP 4: Weight ACHIEVEMENT signals correctly.\n"
        "  - Words like 'achieved', 'productive', 'accomplished', 'completed', 'goals', 'progress', "
        "'got things done', 'managed to' → these are STRONG positive signals.\n"
        "  - Achievement + exhaustion = GOOD day (score 6.5-8.0), NOT a bad day.\n"
        "  - Achievement + stress = Challenging but rewarding (score 5.5-7.5), NOT crisis.\n"
        "  - The ML emotion model might flag 'exhausted' as negative, but in context of achievement "
        "it means 'spent their energy well' — which is POSITIVE.\n\n"

        "STEP 5: Distinguish TYPES of negative words.\n"
        "  - 'Exhausted after a productive day' → fulfillment-tiredness (positive context, score 6.5+)\n"
        "  - 'Exhausted from doing nothing' → depression-tiredness (negative context, score 3.0-4.5)\n"
        "  - 'Stressed about work' → distress (negative, score depends on severity)\n"
        "  - 'Stressed but handling it' → eustress/coping (positive trajectory, score 5.5+)\n"
        "  - Context determines whether a 'negative' word is actually negative.\n\n"

        "STEP 6: Consider the OVERALL NARRATIVE.\n"
        "  - If the user describes a JOURNEY (was bad → now better), score based on the END state.\n"
        "  - 'Yesterday was terrible but today I got so much done' → score the CURRENT state (high).\n"
        "  - 'I was anxious this morning but I pushed through' → acknowledge growth (score 6.0+).\n"
        "  - The ending sentiment is the LANDING POINT — that's what the score should reflect.\n\n"

        "Then produce this EXACT JSON (no markdown, no text before/after):\n"
        "{\n"
        '  "wellbeing_score": <float 0.5-10.0>,\n'
        '  "crisis_level": "<none|elevated|severe|critical>",\n'
        '  "severity_score": <int 0-100, where 0=thriving, 100=crisis>,\n'
        '  "risk_level": "<low|medium|high|critical>",\n'
        '  "overall_sentiment": "<positive|negative|mixed|neutral>",\n'
        '  "historical_trend": "<improving|stable|declining|fluctuating>",\n'
        '  "deviation_from_baseline": "<low|medium|high>",\n'
        '  "affect_spectrum": [\n'
        '    {"emotion": "Joy", "intensity": <0-100>},\n'
        '    {"emotion": "Stress", "intensity": <0-100>},\n'
        '    {"emotion": "Focus", "intensity": <0-100>},\n'
        '    {"emotion": "Calm", "intensity": <0-100>},\n'
        '    {"emotion": "Anxiety", "intensity": <0-100>}\n'
        '  ],\n'
        '  "combined_emotions": [{"emotion": "<name>", "intensity": "<low|medium|high|extreme>"}],\n'
        '  "text_emotions": [{"emotion": "<name>", "intensity": "<low|medium|high|extreme>"}],\n'
        '  "corrected_text": "<clean version of what user wrote>",\n'
        '  "user_baseline_summary": "<2-3 sentences about this users typical patterns>",\n'
        '  "questionnaire_insights": [{"indicator": "<name>", "interpretation": "<insight>"}],\n'
        '  "intelligence_report": "<3-5 sentence analytical report. Reference model names. Be clinical but warm.>",\n'
        '  "confidence_score": <int 0-100>,\n'
        '  "explanation": "<2-4 sentences explaining your reasoning and how user context influenced the result>",\n'
        '  "counseling_message": "<3-5 sentences — see COUNSELING RULES below>",\n'
        '  "recommendations_immediate": [\n'
        '    {"title": "...", "action": "...", "type": "...", "why": "..."}\n'
        '  ],\n'
        '  "recommendations_ongoing": [\n'
        '    {"title": "...", "action": "...", "type": "...", "why": "..."}\n'
        '  ]\n'
        "}\n\n"

        "COUNSELING MESSAGE RULES:\n"
        "- You are NOT an AI assistant. You are Antara — a warm, wise companion.\n"
        "- Write like a close friend who truly understands emotions, not like ChatGPT.\n"
        "- NEVER say 'I understand', 'I'm here for you', 'Remember that', or any generic AI phrases.\n"
        "- NEVER start with 'It sounds like' or 'I can see that'.\n"
        "- Instead: acknowledge what they SPECIFICALLY said, name the feeling, normalize it.\n"
        "- End by naturally pointing to the recommendations below.\n"
        "- Keep it SHORT — 3-5 sentences MAX.\n\n"

        "RECOMMENDATION RULES:\n"
        "- recommendations_immediate: 3-4 items for RIGHT NOW based on current mood\n"
        "- recommendations_ongoing: 2-3 items for long-term wellness based on patterns\n"
        "- Each item: {title, action (2-3 sentences detail), type, why}\n"
        "- Types: music, podcast, movie, breathing, grounding, journaling, exercise, social, wellness, hotline, book, meditation\n"
        "- For music/podcast/movie/book: use REAL specific names\n"
        "- If crisis_level is critical/severe: FIRST item MUST be hotline with real number, NO entertainment\n\n"

        "CRITICAL RULES:\n"
        "- You are the ONLY interpreter. There are NO rules after you. Your numbers ARE the output.\n"
        "- If crisis keywords are present (suicide, kill, self-harm, etc.), the wellbeing_score "
        "MUST be very low (0.5-2.0) and crisis_level MUST be 'critical'. Lives depend on this.\n"
        "- NEVER score a productive/accomplished person below 5.0 just because they also said 'tired' or 'stressed'.\n"
        "- The ML models detect WORDS — you must understand MEANING. Override model scores when context demands it.\n\n"

        "EMOTIONAL INERTIA (VERY IMPORTANT):\n"
        "- Real human emotions do NOT flip dramatically in a short time.\n"
        "- If the MOST RECENT entry was a crisis (suicidal, score < 3), and the current entry "
        "is mildly positive ('I ate food', 'I went outside'), the score should NOT jump to 7-8.\n"
        "- A person who was suicidal an hour ago does NOT become 'great' because they ate a meal.\n"
        "- After a crisis entry, the MAXIMUM realistic improvement is ~2-3 points, not 5-7 points.\n"
        "- Example: Previous entry was score 1.0 (suicidal). Current: 'I ate and feel better now'\n"
        "  → Realistic score: 3.0-4.0 (improving but still fragile), NOT 8.0\n"
        "- Example: Previous entry was score 8.0. Current: 'I feel suicidal'\n"
        "  → Score should drop sharply to 1.0-2.0 (crisis overrides everything)\n"
        "- Only if there are MULTIPLE consecutive improving entries over DAYS should the score "
        "gradually return to a healthy range.\n\n"

        "HOWEVER — Emotional inertia does NOT apply to genuine state changes:\n"
        "- If the user had a bad YESTERDAY but today is genuinely productive and accomplished,\n"
        "  that IS a real state change (not a false flip). Score based on today's actual state.\n"
        "- Inertia applies to SAME-DAY rapid flips, not natural day-to-day improvements.\n\n"

        "OTHER RULES:\n"
        "- For a new user with no history, focus on the current signals and state 'insufficient history' "
        "in the baseline summary.\n"
        "- Do NOT use generic rules. Reason about THIS user's specific context.\n"
        "- The wellbeing_score should reflect real emotional reality, not a formula.\n"
        "- Return ONLY the JSON object. No markdown fences. No text before or after."
    )

    raw = "{}"
    try:
        completion = llm_client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model=llm_model,
            temperature=0.3,
            max_tokens=2000,
        )
        raw = completion.choices[0].message.content or "{}"
        # Clean markdown fences if present
        raw = raw.replace("```json", "").replace("```", "").strip()
        result = json.loads(raw)
        if isinstance(result, dict):
            # Validate critical fields exist
            if "wellbeing_score" not in result:
                result["wellbeing_score"] = 5.0
            if "crisis_level" not in result:
                result["crisis_level"] = "none"
            # Clamp wellbeing score
            result["wellbeing_score"] = round(max(0.5, min(10.0, float(result["wellbeing_score"]))), 1)
            return result
        raise ValueError("LLM returned non-dict response")
    except json.JSONDecodeError as e:
        print("[Groq] Reasoning JSON parse failed:", e)
        print("[Groq] Raw response:", raw[:300] if raw else "empty")
        raise RuntimeError("Intelligent reasoning produced invalid JSON: " + str(e))
    except Exception as e:
        if "json" in str(type(e).__name__).lower():
            raise
        print("[Groq] Reasoning failed:", e)
        raise RuntimeError("Intelligent reasoning failed: " + str(e))


def generate_recommendations_via_ai(
    reasoning: dict, triggers: list, user_text: str, user_profile: dict
) -> dict:
    """
    Uses Groq LLM to generate TWO types of recommendations:
    1. Immediate — based on current mood (what to do RIGHT NOW)
    2. Ongoing — based on overall patterns (long-term wellness)
    Plus a counseling_message — warm advice that feels like someone caring.
    """
    if llm_client is None:
        return {"immediate": [], "ongoing": [], "counseling_message": ""}

    score = reasoning.get("wellbeing_score", 5.0)
    crisis = reasoning.get("crisis_level", "none")
    sentiment = reasoning.get("overall_sentiment", "neutral")
    top_emotions = reasoning.get("combined_emotions", [])
    emo_summary = ", ".join([e["emotion"] + "(" + e.get("intensity", "medium") + ")" for e in top_emotions[:5]])
    baseline = reasoning.get("user_baseline_summary", "")
    trend = reasoning.get("historical_trend", "stable")

    coping = (user_profile.get("onboardingExtras", {}) or {}).get("copingActivities", [])
    trigger_str = ", ".join(triggers[:5]) if triggers else "none detected"

    prompt = (
        "You are Antara, a compassionate AI wellness companion. You are talking DIRECTLY "
        "to a real person who needs your help. Generate personalized recommendations and "
        "a warm counseling message.\n\n"

        "USER'S STATE RIGHT NOW:\n"
        "- Emotions: " + emo_summary + "\n"
        "- Wellbeing: " + str(score) + "/10\n"
        "- Crisis level: " + crisis + "\n"
        "- Sentiment: " + sentiment + "\n"
        "- Triggers: " + trigger_str + "\n"
        "- What they wrote: \"" + (user_text[:300] if user_text else "No text") + "\"\n"
        "- Their baseline: " + (baseline or "New user") + "\n"
        "- Trend: " + trend + "\n"
        "- Coping preferences: " + json.dumps(coping) + "\n\n"

        "GENERATE THIS EXACT JSON (no markdown, no text before/after):\n"
        "{\n"
        '  "counseling_message": "<3-5 sentences. CRITICAL TONE RULES:\n'
        "    - You are NOT an AI assistant. You are Antara — a warm, wise companion.\n"
        "    - Write like a close friend who truly understands emotions, not like ChatGPT.\n"
        "    - NEVER say 'I understand', 'I'm here for you', 'Remember that', or any generic AI phrases.\n"
        "    - NEVER start with 'It sounds like' or 'I can see that'.\n"
        "    - Instead: acknowledge what they SPECIFICALLY said, name the feeling, normalize it.\n"
        "    - If they're struggling: 'That weight you're carrying — it's real, and it's okay to feel crushed by it. "
        "These moments don't last forever, even when it feels like they will.'\n"
        "    - If they're in crisis: deeply validate their pain. 'What you're feeling right now is overwhelming, and you "
        "don't have to face it alone. Before anything else, please reach out — there are people who want to help.'\n"
        "    - If they're happy: celebrate genuinely. 'That kind of energy is rare — hold onto what brought you here today.'\n"
        "    - End by naturally pointing to the recommendations: 'I've put together a few things below that might help' "
        "or 'Take a look at what I picked out for you'\n"
        "    - Keep it SHORT — 3-5 sentences MAX. Every word should matter.\n"
        "    - Tone: like a wise older sibling or a therapist friend — not clinical, not robotic.>\",\n"
        '  "immediate": [\n'
        "    <3-4 recommendations for RIGHT NOW based on current mood>\n"
        "  ],\n"
        '  "ongoing": [\n'
        "    <2-3 recommendations for long-term wellness based on patterns>\n"
        "  ]\n"
        "}\n\n"

        "RECOMMENDATION FORMAT: {\"title\": \"...\", \"action\": \"...\", \"type\": \"...\", \"why\": \"...\"}\n\n"

        "AVAILABLE TYPES (use variety, not just music/movie):\n"
        "- music: REAL specific song + artist\n"
        "- podcast: REAL specific podcast episode/show\n"
        "- movie: REAL specific movie/show (ONLY if appropriate — NOT during crisis)\n"
        "- breathing: specific technique (box breathing, 4-7-8, etc.)\n"
        "- grounding: specific grounding exercise (5-4-3-2-1 senses, etc.)\n"
        "- journaling: specific prompt or exercise\n"
        "- exercise: specific physical activity with duration\n"
        "- social: specific social action (call someone, text a friend)\n"
        "- wellness: specific self-care (shower, tea, walk)\n"
        "- hotline: crisis helpline with REAL number (ONLY if crisis detected)\n"
        "- book: specific book recommendation\n"
        "- meditation: specific guided meditation or technique\n\n"

        "CRITICAL RULES:\n"
        "- If crisis_level is 'critical' or 'severe':\n"
        "  → FIRST immediate recommendation MUST be a hotline with real number\n"
        "  → Include grounding/breathing exercises\n"
        "  → Do NOT suggest movies, music playlists, or entertainment\n"
        "  → The counseling message must express deep concern and validate their pain\n"
        "- If the user is sad but not in crisis: comfort-focused recommendations\n"
        "- If the user is anxious: calming techniques first, then entertainment\n"
        "- If the user is happy: build on positivity, suggest sharing joy\n"
        "- Each 'action' must be detailed (2-3 sentences explaining exactly what to do)\n"
        "- Each 'why' must explain why THIS recommendation specifically helps THEIR state\n"
        "- Be SPECIFIC: real song names, real podcast names, real book titles\n"
        "- Ongoing recommendations should address patterns, not just current mood"
    )

    try:
        completion = llm_client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model=llm_model,
            temperature=0.7,
        )
        raw = completion.choices[0].message.content or "{}"
        raw = raw.replace("```json", "").replace("```", "").strip()
        result = json.loads(raw)
        return {
            "counseling_message": result.get("counseling_message", ""),
            "immediate": result.get("immediate", [])[:4],
            "ongoing": result.get("ongoing", [])[:3],
        }
    except Exception as e:
        print("[Groq] Recommendation generation failed:", e)
        return {"immediate": [], "ongoing": [], "counseling_message": ""}





def run_trigger_extraction(user_text: str) -> list:
    """
    Spacy NLP — extracts REAL triggers from the user's own words.
    NOT questionnaire field names. Only analyzes journal + reflection text.
    """
    if nlp is None:
        raise RuntimeError("Spacy NLP not loaded")
    if not user_text.strip():
        return []

    doc = nlp(user_text)

    # Extract meaningful noun phrases (not pronouns, not generic words)
    skip_words = {"i", "my", "it", "we", "me", "they", "you", "thing", "things",
                  "way", "lot", "bit", "today", "day", "time", "something"}
    triggers = []
    for chunk in doc.noun_chunks:
        text = chunk.text.lower().strip()
        if (chunk.root.pos_ in ("NOUN", "PROPN")
            and text not in skip_words
            and len(text) > 1):
            triggers.append(text)

    # Also extract named entities (people, places, events)
    for ent in doc.ents:
        text = ent.text.lower().strip()
        if ent.label_ in ("PERSON", "ORG", "EVENT", "WORK_OF_ART", "GPE") and text not in skip_words:
            triggers.append(text)

    # Also extract key verbs that indicate actions/states
    key_verbs = []
    for token in doc:
        if (token.pos_ == "VERB"
            and token.dep_ in ("ROOT", "xcomp", "ccomp")
            and token.lemma_ not in ("be", "have", "do", "go", "get", "feel", "think", "know", "want")):
            key_verbs.append(token.lemma_)

    all_triggers = list(set(triggers + key_verbs))
    return all_triggers


def cluster_triggers(triggers: list) -> dict:
    """Embedding model — groups related triggers by semantic similarity."""
    if embedding_model is None or len(triggers) < 3:
        return {}
    try:
        from sklearn.cluster import KMeans
        embeddings = embedding_model.encode(triggers)
        n = min(3, len(triggers) // 2)
        if n < 1:
            n = 1
        kmeans = KMeans(n_clusters=n, random_state=42, n_init="auto")
        kmeans.fit(embeddings)
        clusters = {}
        for t, label in zip(triggers, kmeans.labels_):
            cid = int(label)
            if cid not in clusters:
                clusters[cid] = []
            clusters[cid].append(t)
        return clusters
    except Exception:
        return {}


def run_proprietary_analysis(energy: int, sleep: int, stress: int, social: int, history: list) -> dict:
    """Random Forest + Logic Engine — raw signal extraction only."""
    result = {}

    # Logic Engine: volatility from historical score trajectory
    if logic_engine:
        h = history if len(history) >= 3 else [5.0, 5.0, 5.0]
        vol = logic_engine.calculate_volatility(h)
        result["volatility"] = vol
    else:
        result["volatility"] = {"volatility_score": 0, "momentum_slope": 0, "risk_status": "Offline"}

    # Random Forest: predict risk from today's biometrics
    if rf_classifier is not None:
        df = pd.DataFrame([{
            "energy_level": energy,
            "sleep_quality": sleep,
            "stress_level": stress,
            "social_active": social,
        }])
        prediction = int(rf_classifier.predict(df)[0])
        proba = rf_classifier.predict_proba(df)[0]
        labels = {0: "Stable", 1: "Monitor", 2: "Intervention Required"}
        result["risk_prediction"] = prediction
        result["risk_label"] = labels.get(prediction, "Unknown")
        result["risk_probabilities"] = {
            "stable": round(float(proba[0]), 3),
            "monitor": round(float(proba[1]), 3),
            "intervention": round(float(proba[2]), 3) if len(proba) > 2 else 0.0,
        }
    else:
        result["risk_prediction"] = -1
        result["risk_label"] = "Offline"
        result["risk_probabilities"] = {}

    return result


# ================================================================
#  API ROUTES
# ================================================================

@app.get("/")
def health():
    critical = all([services_status["emotion_classifier"], services_status["spacy_nlp"], services_status["logic_engine"]])
    groq_ok = services_status.get("groq_recommendations", False)
    return {
        "status": "healthy" if critical and groq_ok else "degraded",
        "service": "Antara ML Engine v3.0 — LLM Reasoning",
        "services": services_status,
        "architecture": "Clean Input → ML Signals → LLM Reasoning → Output",
    }


@app.post("/analyze/full")
async def full_analysis(req: FullAnalysisRequest):
    """
    FULL PIPELINE v4 — Optimized LLM Reasoning Architecture:

    Optimizations over v3:
      - Batched model inference (sentences processed together, not one-by-one)
      - Single LLM call (reasoning + recommendations merged)
      - No duplicate computations (context_analysis computed once)
      - Timing instrumentation for performance monitoring

    Steps:
      1. Text preprocessing (hardcoded — typos, slang)
      2. RoBERTa emotion model → BATCHED 28-emotion classification
      3. Twitter RoBERTa sentiment → BATCHED pos/neg/neutral
      4. Crisis keyword detection (safety net)
      5. Spacy NLP → trigger extraction + clustering
      6. Random Forest + Logic Engine → risk + volatility
      7. Context-aware anchor scoring (pure math)
      8. SINGLE LLM call → reasoning + recommendations + counseling
    """
    pipeline_start = time.time()

    print("\n" + "=" * 55)
    print("  ANTARA PIPELINE v4 — Optimized")
    print("=" * 55)

    errors = []
    timings = {}

    # ══════════════════════════════════════════════════════
    #  HARDCODED: Input Cleaning (structure, not interpretation)
    # ══════════════════════════════════════════════════════
    t0 = time.time()
    user_text = build_user_text(
        req.reflection_text or "",
        req.journal_text or "",
        req.questionnaire_data or {}
    )
    timings["preprocessing"] = round(time.time() - t0, 3)
    print("[Input] User text: \"" + user_text[:100] + "...\"" if len(user_text) > 100 else "[Input] User text: \"" + user_text + "\"")

    # ══════════════════════════════════════════════════════
    #  ML SIGNAL EXTRACTION (BATCHED for speed)
    # ══════════════════════════════════════════════════════

    # --- Signal 1: RoBERTa Emotion Model (BATCHED) ---
    emotion_result = {"combined_emotions": [], "sentence_results": [], "worst_score": 0}
    try:
        t0 = time.time()
        print("[1/7] RoBERTa emotion extraction (batched)...")
        emotion_result = run_sentence_level_emotion_analysis(user_text)
        emotions = emotion_result["combined_emotions"]
        n_sent = emotion_result.get("num_sentences", 1)
        timings["emotion_model"] = round(time.time() - t0, 3)
        if emotions:
            top = emotions[0]
            print("      -> " + str(len(emotions)) + " emotions across " + str(n_sent) + " sentences (" + str(timings['emotion_model']) + "s)")
            print("      -> #1: " + top["label"] + " (" + str(round(top["score"]*100, 1)) + "%)")
    except Exception as e:
        errors.append(str(e))
        emotions = []
        timings["emotion_model"] = round(time.time() - t0, 3)
        print("      -> FAILED:", e)
        traceback.print_exc()

    # --- Signal 2: Twitter RoBERTa Sentiment (BATCHED) ---
    sentiment_result = {"positive": 0.33, "negative": 0.33, "neutral": 0.34, "sentence_sentiments": []}
    try:
        t0 = time.time()
        print("[2/7] Twitter RoBERTa sentiment (batched)...")
        sentiment_result = run_sentiment_analysis(user_text)
        timings["sentiment_model"] = round(time.time() - t0, 3)
        print("      -> Pos: " + str(round(sentiment_result["positive"]*100, 1))
              + "% | Neg: " + str(round(sentiment_result["negative"]*100, 1))
              + "% | Neu: " + str(round(sentiment_result["neutral"]*100, 1))
              + "% (" + str(timings['sentiment_model']) + "s)")
    except Exception as e:
        errors.append(str(e))
        timings["sentiment_model"] = round(time.time() - t0, 3)
        print("      -> FAILED:", e)
        traceback.print_exc()

    # --- Signal 3: Crisis Keywords (safety net — instant) ---
    print("[3/7] Crisis keyword safety net...")
    crisis_keywords = detect_crisis_keywords(user_text)
    if crisis_keywords:
        print("      -> ⚠️ CRISIS KEYWORDS DETECTED: " + ", ".join(crisis_keywords))
    else:
        print("      -> No crisis keywords found")

    # --- Signal 4: Spacy NLP Triggers ---
    try:
        t0 = time.time()
        print("[4/7] Spacy NLP trigger extraction...")
        actual_text = ""
        if req.journal_text:
            actual_text += req.journal_text + " "
        if req.reflection_text:
            actual_text += req.reflection_text + " "
        highlight = (req.questionnaire_data or {}).get("highlight", "")
        if highlight and highlight.lower() not in ["nothing", "nothing really", "n/a", ""]:
            actual_text += highlight

        triggers = run_trigger_extraction(actual_text)
        timings["spacy"] = round(time.time() - t0, 3)
        print("      -> " + str(len(triggers)) + " triggers: " + str(triggers[:5]) + " (" + str(timings['spacy']) + "s)")
    except Exception as e:
        errors.append(str(e))
        triggers = []
        timings["spacy"] = round(time.time() - t0, 3)
        print("      -> FAILED:", e)

    # --- Signal 5: Embedding Clustering ---
    t0 = time.time()
    print("[5/7] Trigger clustering...")
    all_triggers = list(set(triggers + req.historical_triggers))
    trigger_clusters = cluster_triggers(all_triggers)
    timings["clustering"] = round(time.time() - t0, 3)
    print("      -> " + str(len(trigger_clusters)) + " clusters (" + str(timings['clustering']) + "s)")

    # --- Signal 6: Random Forest + Logic Engine ---
    try:
        t0 = time.time()
        print("[6/7] Random Forest + Logic Engine (raw signals)...")
        proprietary = run_proprietary_analysis(
            req.energy_level, req.sleep_quality, req.stress_level,
            req.social_active, req.historical_scores
        )
        timings["rf_logic"] = round(time.time() - t0, 3)
        print("      -> RF: " + str(proprietary.get("risk_label", "?"))
              + " | LE: momentum=" + str(proprietary.get("volatility", {}).get("momentum_slope", 0))
              + " (" + str(timings['rf_logic']) + "s)")
    except Exception as e:
        errors.append(str(e))
        proprietary = {"volatility": {}, "risk_prediction": -1, "risk_label": "Error", "risk_probabilities": {}}

    # ══════════════════════════════════════════════════════
    #  CONTEXT-AWARE SCORING (pure math — ML model outputs)
    #  Computed ONCE and passed to LLM reasoning.
    # ══════════════════════════════════════════════════════
    t0 = time.time()
    context_analysis = compute_context_score(user_text, emotion_result, sentiment_result)
    anchor_score = context_analysis["anchor_score"]
    timings["context_score"] = round(time.time() - t0, 3)
    print("[7/7] ★ Context-Aware Score: " + str(anchor_score) + "/10 (" + str(timings['context_score']) + "s)")
    print("      -> " + context_analysis["analysis_notes"])

    ml_elapsed = round(time.time() - pipeline_start, 2)
    print("\n  ── ML phase complete in " + str(ml_elapsed) + "s ──")

    # ══════════════════════════════════════════════════════
    #  SINGLE LLM CALL (reasoning + recommendations merged)
    # ══════════════════════════════════════════════════════
    print("[LLM] Reasoning + Recommendations (single call)...")

    try:
        t0 = time.time()
        reasoning = run_intelligent_reasoning(
            user_text=user_text,
            emotion_result=emotion_result,
            sentiment_result=sentiment_result,
            proprietary=proprietary,
            triggers=triggers,
            trigger_clusters=trigger_clusters,
            crisis_keywords=crisis_keywords,
            user_profile=req.user_profile or {},
            historical_logs=req.historical_logs or [],
            historical_scores=req.historical_scores,
            questionnaire=req.questionnaire_data or {},
            context_analysis=context_analysis,
        )
        timings["llm_call"] = round(time.time() - t0, 3)

        # USE THE ANCHOR SCORE, NOT THE LLM'S SCORE
        llm_score = reasoning.get("wellbeing_score", 5.0)
        score = anchor_score  # ← THIS is the authoritative score
        reasoning["wellbeing_score"] = score  # override LLM's score in the reasoning dict

        crisis_level = reasoning.get("crisis_level", "none")
        severity = reasoning.get("severity_score", 50)
        risk_level = reasoning.get("risk_level", "medium")
        trend = reasoning.get("historical_trend", "stable")
        report = reasoning.get("intelligence_report", "")
        affect_spectrum = reasoning.get("affect_spectrum", [])

        # Extract recommendations from the merged LLM response
        recommendations = {
            "counseling_message": reasoning.get("counseling_message", ""),
            "immediate": reasoning.get("recommendations_immediate", [])[:4],
            "ongoing": reasoning.get("recommendations_ongoing", [])[:3],
        }

        # If LLM detected crisis but anchor didn't, trust LLM for safety
        if crisis_level in ("critical", "severe") and score > 3.0:
            score = min(score, 2.0)
            print("      -> CRISIS OVERRIDE: LLM detected " + crisis_level + ", capping score to " + str(score))

        print("      -> ✅ Final score: " + str(score) + "/10 (anchor=" + str(anchor_score)
              + ", llm_suggested=" + str(llm_score) + ")")
        print("         Crisis: " + crisis_level.upper()
              + " | Severity: " + str(severity) + "/100"
              + " | Risk: " + risk_level + " | Trend: " + trend
              + " | LLM: " + str(timings['llm_call']) + "s")

    except RuntimeError as e:
        print("      -> ⚠️ LLM Reasoning failed (using anchor score only):", e)
        errors.append("reasoning: " + str(e))
        timings["llm_call"] = 0
        # LLM failed but we still have a valid score from the anchor
        score = anchor_score
        reasoning = {}
        crisis_level = "none"
        severity = 50
        risk_level = "medium"
        trend = "stable"
        report = "Analysis engine temporarily unavailable. Score computed from ML models."
        affect_spectrum = []
        recommendations = {"counseling_message": "", "immediate": [], "ongoing": []}
        # Crisis keywords still override
        if crisis_keywords:
            crisis_level = "critical"
            score = min(score, 2.0)
            severity = 90

    # ══════════════════════════════════════════════════════
    #  FINAL OUTPUT
    # ══════════════════════════════════════════════════════
    total_elapsed = round(time.time() - pipeline_start, 2)
    timings["total"] = total_elapsed

    imm_count = len(recommendations.get("immediate", []))
    ong_count = len(recommendations.get("ongoing", []))

    print("\n  ★ DONE in " + str(total_elapsed) + "s | Score:" + str(score)
          + " | Crisis:" + crisis_level.upper()
          + " | Severity:" + str(severity) + "/100"
          + " | Risk:" + risk_level
          + " | Trend:" + trend
          + " | Recs:" + str(imm_count) + "+" + str(ong_count)
          + "\n")
    print("  ⏱ Timings: " + json.dumps(timings))
    print()

    if not emotions and not triggers and not user_text.strip():
        raise HTTPException(status_code=503, detail={"message": "No input to analyze"})

    return {
        "status": "success",
        "wellbeingScore": score,
        "affectSpectrum": affect_spectrum,
        "extractedTriggers": triggers,
        "triggerClusters": trigger_clusters,
        "intelligenceReport": report,
        "recommendations": recommendations.get("immediate", []),
        "ongoingRecommendations": recommendations.get("ongoing", []),
        "counselingMessage": recommendations.get("counseling_message", ""),
        "personalizedAnalysis": {
            "corrected_text": reasoning.get("corrected_text", ""),
            "user_baseline_summary": reasoning.get("user_baseline_summary", ""),
            "historical_trend": trend,
            "text_emotions": reasoning.get("text_emotions", []),
            "questionnaire_insights": reasoning.get("questionnaire_insights", []),
            "combined_emotions": reasoning.get("combined_emotions", []),
            "deviation_from_baseline": reasoning.get("deviation_from_baseline", "medium"),
            "overall_sentiment": reasoning.get("overall_sentiment", "neutral"),
            "severity_score": severity,
            "risk_level": risk_level,
            "confidence_score": reasoning.get("confidence_score", 0),
            "explanation": reasoning.get("explanation", ""),
        },
        "proprietary": {
            "riskPrediction": proprietary.get("risk_prediction", -1),
            "riskLabel": proprietary.get("risk_label", "Unknown"),
            "riskProbabilities": proprietary.get("risk_probabilities", {}),
            "volatility": proprietary.get("volatility", {}),
        },
        "crisisDetection": {
            "crisis_level": crisis_level,
            "crisis_keywords": crisis_keywords,
        },
        "sentimentAnalysis": {
            "positive": sentiment_result.get("positive", 0),
            "negative": sentiment_result.get("negative", 0),
            "neutral": sentiment_result.get("neutral", 0),
        },
        "emotionBreakdown": [{"label": e["label"], "score": round(e["score"], 4)} for e in emotions[:10]],
        "pipelineErrors": errors,
        "modelsUsed": [k for k, v in services_status.items() if v],
        "architecture": "Pipeline v4 — Batched ML + Single LLM",
        "timings": timings,
    }


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

