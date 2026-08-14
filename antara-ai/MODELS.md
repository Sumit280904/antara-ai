# 🧠 Antara AI Engine — Models & Architecture Reference

> **Version:** v3.0 — LLM Reasoning Architecture  
> **Server:** FastAPI on `localhost:8000`  
> **Entry point:** `main.py`  
> **Last updated:** April 2026

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Model 1 — RoBERTa GoEmotions (Emotion Classifier)](#model-1--roberta-goemotions)
4. [Model 2 — Twitter RoBERTa (Sentiment Analyzer)](#model-2--twitter-roberta-sentiment)
5. [Model 3 — Random Forest (Cognitive Risk Classifier)](#model-3--random-forest-cognitive-risk)
6. [Model 4 — spaCy NLP (Trigger Extractor)](#model-4--spacy-nlp)
7. [Model 5 — MiniLM Embeddings (Trigger Clustering)](#model-5--minilm-sentence-embeddings)
8. [Model 6 — LLaMA 3.3 70B via Groq (Reasoning Brain)](#model-6--llama-33-70b-via-groq)
9. [Full Pipeline Flow](#full-pipeline-flow)
10. [Text Preprocessing](#text-preprocessing)
11. [Crisis Detection](#crisis-detection)
12. [Affect Spectrum Mapping](#affect-spectrum-mapping)
13. [API Endpoint Reference](#api-endpoint-reference)
14. [Dependencies](#dependencies)
15. [Environment Variables](#environment-variables)

---

## Overview

`antara-ai` is the **Python intelligence backend** for the Antara mental wellness platform. It is a FastAPI server that receives user journal entries, check-in data, and historical logs from the Next.js frontend, runs them through a multi-model ML pipeline, and returns a comprehensive wellbeing analysis.

### Design Philosophy

```
ML Models → Extract RAW signals (numbers only, no interpretation)
LLM       → The ONLY interpreter of those signals
```

No hardcoded scoring formulas. No fixed weights. The LLM reasons about all signals in context of the user's history and profile to produce the final wellbeing score.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js Frontend                         │
│         (journal, check-in, history, profile)               │
└────────────────────────┬────────────────────────────────────┘
                         │  POST /analyze/full
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                 FastAPI Server (main.py)                     │
│                                                             │
│  Step 0 ── Text Preprocessing (typos, slang normalization)  │
│  Step 1 ── RoBERTa GoEmotions  → 28 emotion probabilities   │
│  Step 2 ── Twitter RoBERTa     → Pos/Neg/Neutral %          │
│  Step 3 ── Crisis Keyword Net  → Safety flag signals        │
│  Step 4 ── spaCy NLP           → Real-world triggers        │
│  Step 5 ── MiniLM + K-Means    → Trigger theme clusters     │
│  Step 6 ── Random Forest       → Cognitive risk prediction  │
│            Logic Engine        → Volatility + momentum      │
│  Step 7 ── ★ Groq LLM          → Contextual reasoning       │
│  Step 7b── ★ Groq LLM          → Personalized recs          │
└────────────────────────┬────────────────────────────────────┘
                         │  JSON Response
                         ▼
┌─────────────────────────────────────────────────────────────┐
│          Dashboard: Score, Affect Spectrum,                 │
│          Intelligence Report, Recommendations               │
└─────────────────────────────────────────────────────────────┘
```

---

## Model 1 — RoBERTa GoEmotions

| Property | Value |
|---|---|
| **HuggingFace ID** | `SamLowe/roberta-base-go_emotions` |
| **Type** | Transformer — Text Classification |
| **Base model** | RoBERTa-base |
| **Fine-tuned on** | Google GoEmotions dataset |
| **Output labels** | 28 distinct emotions |
| **Library** | `transformers.pipeline("text-classification", top_k=None)` |
| **Loaded at** | `main.py` line ~80 |

### What It Does

Classifies any input text into probabilities across 28 human emotions from the GoEmotions taxonomy. Unlike simple positive/negative sentiment, this model distinguishes between nuanced states like "nervousness vs fear" or "admiration vs approval".

### The 28 Emotions

```
POSITIVE:  joy, love, admiration, approval, caring, excitement,
           gratitude, optimism, pride, relief, amusement, desire

NEGATIVE:  sadness, anger, annoyance, disappointment, disapproval,
           disgust, embarrassment, fear, grief, nervousness, remorse

NEUTRAL:   neutral, realization, surprise, curiosity, confusion
```

### How It's Applied

- Input text is **split sentence-by-sentence** first
- Each sentence is analyzed independently (max 512 tokens per sentence)
- The **most negative sentence gets 2× weight** in the final combined result
- This prevents "I had pizza. I want to die." from averaging to a neutral output

### Code Reference

```python
emotion_classifier = hf_pipeline(
    "text-classification",
    model="SamLowe/roberta-base-go_emotions",
    top_k=None  # return all 28 labels, not just top-1
)
output = emotion_classifier(sentence[:512])
```

### Output Sent to LLM

- Total positive emotion weight (%)
- Total negative emotion weight (%)
- Top 10 emotions with scores
- Per-sentence breakdown with top-3 emotions each

---

## Model 2 — Twitter RoBERTa Sentiment

| Property | Value |
|---|---|
| **HuggingFace ID** | `cardiffnlp/twitter-roberta-base-sentiment-latest` |
| **Type** | Transformer — Sentiment Analysis |
| **Base model** | RoBERTa-base |
| **Trained on** | 124 million tweets |
| **Output labels** | `positive`, `negative`, `neutral` |
| **Library** | `transformers.pipeline("sentiment-analysis", top_k=None)` |
| **Loaded at** | `main.py` line ~99 |

### What It Does

Determines whether the user's text is overall positive, negative, or neutral. Critically, because it was trained on **Twitter data**, it understands how informal language actually works:

| Word/Phrase | Standard NLP | Twitter RoBERTa |
|---|---|---|
| "sick beats" | Negative (sick = illness) | Positive |
| "fire outfit" | Negative (fire = danger) | Positive |
| "badass move" | Negative | Positive |
| "lowkey stressed" | Misread | Correctly negative |
| "mid vibes" | Unknown | Negative |

### How It's Applied

- Same sentence-level analysis as Model 1
- Worst (most negative) sentence gets **2× weight**
- Tracks how many sentences are >50% negative

### Output Sent to LLM

```json
{
  "positive": 0.35,
  "negative": 0.55,
  "neutral":  0.10,
  "worst_sentence_negative": 0.89,
  "num_negative_sentences": 3,
  "num_sentences": 5
}
```

### Why Two Sentiment Models?

Model 1 (GoEmotions) was trained on Reddit comments — more formal English. Model 2 (Twitter) handles slang and casual language. Together they cross-validate each other. If they disagree, the Groq LLM is told about the discrepancy and reasons about why.

---

## Model 3 — Random Forest (Cognitive Risk)

| Property | Value |
|---|---|
| **Model file** | `models/cognitive_classifier.pkl` |
| **Algorithm** | `RandomForestClassifier` |
| **Trees** | 100 estimators |
| **Max depth** | 5 |
| **Training script** | `train_model.py` |
| **Training samples** | 1,500 synthetic samples |
| **Library** | `scikit-learn` + `joblib` |
| **Loaded at** | `main.py` line ~69 |

### What It Does

Predicts **cognitive risk level** based purely on the user's biometric check-in data. It does NOT read any text — it only looks at how the body and lifestyle are doing today.

### Input Features

| Feature | Type | Range | Description |
|---|---|---|---|
| `energy_level` | int | 1–10 | How energetic the user feels |
| `sleep_quality` | int | 1–10 | Quality of last night's sleep |
| `stress_level` | int | 1–10 | Perceived stress (10 = max stress) |
| `social_active` | int | 0 or 1 | Did they socialize today? |

### Output Classes

| Label | Code | Meaning |
|---|---|---|
| `Stable` | 0 | Biometrics indicate healthy state |
| `Monitor` | 1 | Moderate decline — watch closely |
| `Intervention Required` | 2 | High risk — immediate attention needed |

### How It Was Trained (`train_model.py`)

1. **Synthetic data generation** (1,500 rows) using this risk formula:
   ```
   risk_score = (stress × 1.5) - (energy × 1.2) - (sleep × 0.8) - (social × 2.0)
   
   score >  6  →  class 2 (Intervention)
   score >  0  →  class 1 (Monitor)
   score <= 0  →  class 0 (Stable)
   ```
2. **80/20 train-test split** with `random_state=42`
3. Saved to disk with `joblib.dump()`

### Output Sent to LLM

```json
{
  "risk_label": "Monitor",
  "risk_probabilities": {
    "stable": 0.24,
    "monitor": 0.61,
    "intervention": 0.15
  }
}
```

---

## Model 4 — spaCy NLP

| Property | Value |
|---|---|
| **Model name** | `en_core_web_sm` |
| **Type** | Small English NLP pipeline |
| **Library** | `spacy` |
| **Loaded at** | `main.py` line ~112 |

### What It Does

Reads the user's actual journal and reflection text and extracts **real-world triggers** — the concrete topics, people, places, and events that are affecting them. Unlike the sentiment models which produce scores, spaCy produces **vocabulary** — the actual words and phrases the user used.

### Extraction Strategy

**1. Noun phrases** (what things are they talking about?)
```
"my boss gave me an impossible deadline"
→ triggers: ["boss", "impossible deadline"]
```

**2. Named entities** (real-world specifics)
```
Labels extracted: PERSON, ORG, EVENT, WORK_OF_ART, GPE
"My professor John at Stanford failed me"
→ triggers: ["john", "stanford"]
```

**3. Key root verbs** (what actions/states are happening?)
```
Verbs extracted if: ROOT, xcomp, or ccomp dependency
NOT extracted: be, have, do, go, get, feel, think, know, want
"I failed the exam and cried"
→ triggers: ["fail", "cry"]
```

### Filter Words (skipped)

```python
skip_words = {"i", "my", "it", "we", "me", "they", "you",
              "thing", "things", "way", "lot", "bit",
              "today", "day", "time", "something"}
```

### Output

A flat list of strings:
```python
["boss", "deadline", "exam", "grades", "sleep", "fail"]
```

---

## Model 5 — MiniLM Sentence Embeddings

| Property | Value |
|---|---|
| **Model name** | `all-MiniLM-L6-v2` |
| **Type** | Sentence embedding model |
| **Dimensions** | 384 |
| **Library** | `sentence_transformers` + `sklearn.cluster.KMeans` |
| **Loaded at** | `main.py` line ~130 |

### What It Does

Takes the flat list of triggers from spaCy and groups them into **semantic theme clusters** — finding which triggers are talking about the same underlying life area.

### How It Works

```
1. Takes all triggers (current + historical)
2. Converts each trigger word into a 384-dim embedding vector
3. Runs K-Means clustering (n_clusters = min(3, len(triggers)//2))
4. Groups semantically-similar triggers together
```

### Example Clustering

```
Input triggers: ["exam", "grades", "professor", "mom", "argument", "dinner"]

Cluster 0: ["exam", "grades", "professor"]  → Academic stress
Cluster 1: ["mom", "argument", "dinner"]    → Family tension
```

### Why This Matters

Instead of showing the user a random list of 10 triggers, the dashboard shows 2–3 named **context patterns** — more understandable and actionable.

### Output Sent to LLM

```json
{
  "0": ["exam", "grades", "professor"],
  "1": ["mom", "argument"]
}
```

---

## Model 6 — LLaMA 3.3 70B via Groq

| Property | Value |
|---|---|
| **Model ID** | `llama-3.3-70b-versatile` |
| **Provider** | Groq API |
| **Parameters** | 70 billion |
| **Developer** | Meta AI |
| **Library** | `groq` Python SDK |
| **API Key** | `GROQ_API_KEY` in `.env` |
| **Loaded at** | `main.py` line ~141 |

### What It Does

This is **the brain**. It receives all raw signals from every model above and reasons about them contextually. It is the **only interpreter** in the system — there are no hardcoded rules or scoring formulas between the ML outputs and the final result.

### Two Separate Calls

#### Call A — Intelligent Reasoning (`temperature=0.3`)

**Input (sent as a structured prompt):**
- All GoEmotions scores + per-sentence breakdown
- All Twitter sentiment scores + per-sentence breakdown
- Random Forest risk label + probabilities
- Logic Engine volatility + momentum slope
- spaCy trigger list + semantic clusters
- Crisis keywords detected (if any)
- User profile (goals, coping activities, personality, stressors)
- Historical log entries (last 14 days) with scores, moods, crisis flags
- Most recent entry (special emphasis — emotional inertia)
- Current questionnaire answers (mood, energy, sleep, stress, highlight)
- Raw user text (first 500 chars)

**Reasoning questions the LLM answers:**
1. What do the emotion model numbers say about this person's state?
2. Does the sentiment model agree or disagree? Why might they differ?
3. What does the user's history tell about their baseline?
4. How unusual is today vs. their normal patterns?
5. Are there crisis signals? How serious in context?
6. What is the overall wellbeing score for THIS user TODAY?

**Output (strict JSON):**
```json
{
  "wellbeing_score": 6.2,
  "crisis_level": "none",
  "severity_score": 35,
  "risk_level": "medium",
  "overall_sentiment": "mixed",
  "historical_trend": "stable",
  "deviation_from_baseline": "low",
  "affect_spectrum": [
    {"emotion": "Joy",     "intensity": 45},
    {"emotion": "Stress",  "intensity": 60},
    {"emotion": "Focus",   "intensity": 50},
    {"emotion": "Calm",    "intensity": 35},
    {"emotion": "Anxiety", "intensity": 55}
  ],
  "combined_emotions": [{"emotion": "nervousness", "intensity": "high"}],
  "text_emotions": [{"emotion": "anxiety", "intensity": "medium"}],
  "corrected_text": "...",
  "user_baseline_summary": "...",
  "questionnaire_insights": [{"indicator": "sleep", "interpretation": "..."}],
  "intelligence_report": "...",
  "confidence_score": 78,
  "explanation": "..."
}
```

#### Call B — Personalized Recommendations (`temperature=0.7`)

**Input:** Reasoning output + triggers + user profile + raw text (first 300 chars)

**Rules enforced:**
- Must suggest REAL song names + artist
- Must suggest REAL movie/show names
- Activities must be specific (what, how long, why)
- Must explain why the recommendation fits this emotional state

**Output:**
```json
[
  {
    "title": "Listen: Weightless by Marconi Union",
    "action": "Put on headphones and listen to Weightless by Marconi Union for 10 minutes. Clinically shown to reduce anxiety by 65% — especially effective when nervousness is the dominant emotion.",
    "type": "music"
  },
  ...
]
```

### Critical LLM Rules (enforced in prompt)

**Crisis Override:**
```
If crisis keywords are present (suicide, self-harm, kill myself, etc.):
→ wellbeing_score MUST be 0.5–2.0
→ crisis_level MUST be "critical"
```

**Emotional Inertia:**
```
Real emotions do NOT flip dramatically in a short time.
If previous entry: score=1.0 (suicidal)
Current entry: "I ate food and feel a bit better"
→ Score must be 3.0–4.0, NOT 8.0

Rule: After a crisis, max realistic improvement per entry = 2–3 points.
```

---

## Full Pipeline Flow

```
User Input
 ├── journal_text         (freeform journal entry)
 ├── reflection_text      (structured reflection)
 ├── questionnaire_data   (mood, energy, sleep, stress, highlight)
 ├── energy_level         (1-10)
 ├── sleep_quality        (1-10)
 ├── stress_level         (1-10)
 ├── social_active        (0 or 1)
 ├── historical_scores    ([8.1, 7.4, 6.2, ...])
 ├── historical_triggers  (["exam", "boss", ...])
 ├── historical_logs      ([{date, score, mood, crisis, ...}])
 └── user_profile         ({goals, copingActivities, stressors, ...})
         │
         ▼
┌── STEP 0: Text Preprocessing ──────────────────────────────────┐
│   • Fix typos: "sucidal" → "suicidal", "depresed" → "depressed" │
│   • Fix slang: "stressed out" → "stressed", "burnt out" → "burnout"│
│   • Combine: journal + reflection + questionnaire context       │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌── STEP 1: RoBERTa GoEmotions ──────────────────────────────────┐
│   • Split text into sentences                                   │
│   • Run each sentence through emotion_classifier               │
│   • Worst sentence → 2× weight                                 │
│   • Output: 28 emotion probabilities, per-sentence breakdown    │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌── STEP 2: Twitter RoBERTa Sentiment ───────────────────────────┐
│   • Same sentence-level approach                                │
│   • Handles slang: "fire", "sick", "lowkey", "mid"             │
│   • Worst sentence → 2× weight                                 │
│   • Output: Pos/Neg/Neu %, per-sentence breakdown              │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌── STEP 3: Crisis Keyword Safety Net ───────────────────────────┐
│   • Scan preprocessed text for hardcoded crisis phrases        │
│   • Keywords: "suicide", "kill myself", "self harm", etc.      │
│   • Output: list of matched keywords (raw signals only)        │
│   • Does NOT assign crisis level — LLM does that               │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌── STEP 4: spaCy NLP Trigger Extraction ────────────────────────┐
│   • Runs on ORIGINAL text (before preprocessing)               │
│   • Extracts: noun phrases, named entities, root verbs         │
│   • Output: flat list of meaningful trigger strings            │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌── STEP 5: MiniLM + K-Means Clustering ─────────────────────────┐
│   • Combine current triggers + historical triggers              │
│   • Embed each trigger → 384-dim vector                        │
│   • K-Means: group into 2–3 semantic clusters                  │
│   • Output: {cluster_id: [trigger, trigger, ...]}              │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌── STEP 6: Random Forest + Logic Engine ────────────────────────┐
│   Random Forest:                                                │
│   • Input: energy, sleep, stress, social                       │
│   • Output: risk label + probability % for each class          │
│                                                                 │
│   Logic Engine (AntaraLogicEngine):                            │
│   • Input: historical_scores array                             │
│   • Output: volatility (std dev) + momentum slope (polyfit)    │
│   • Risk status: Stable / Highly Volatile / Rapid Decline      │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌── STEP 7: ★ Groq LLM Reasoning (llama-3.3-70b) ────────────────┐
│   ALL signals above are formatted into a structured prompt      │
│   LLM reasons contextually about THIS specific user            │
│   Returns strict JSON: score, crisis, severity, spectrum, etc  │
│   temperature=0.3 (precise, consistent)                        │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌── STEP 7b: ★ Groq LLM Recommendations ─────────────────────────┐
│   Separate call using reasoning output                          │
│   Generates 3 specific recommendations                         │
│   temperature=0.7 (creative, varied)                           │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
     Final JSON Response → Next.js Dashboard
```

---

## Text Preprocessing

Before any model sees the text, it passes through `preprocess_user_text()`.

### Typo Corrections

Critical emotion words are corrected automatically:

```python
# Crisis-critical (must never be misunderstood)
"sucidal"   → "suicidal"
"suicdal"   → "suicidal"
"selh harm" → "self harm"
"kms"       → "kill myself"

# Emotion words
"depresed"  → "depressed"
"anxios"    → "anxious"
"hopeles"   → "hopeless"
"exhusted"  → "exhausted"
"lonley"    → "lonely"
```

### Slang Normalization

```python
"stressed out"  → "stressed"
"burnt out"     → "burnout"
"worn out"      → "exhausted"
"wiped out"     → "exhausted"
"fed up"        → "fed-up"
"pissed off"    → "pissed-off"
"melt down"     → "meltdown"
"break down"    → "breakdown"
```

---

## Crisis Detection

Crisis detection uses a **two-layer safety system**:

### Layer 1 — Keyword Safety Net (hardcoded, always runs)

```python
CRISIS_KEYWORDS = [
    "suicide", "suicidal", "kill myself", "end my life", "end it all",
    "don't want to live", "want to die", "wanna die", "rather be dead",
    "better off dead", "no reason to live", "not worth living",
    "can't go on", "self harm", "self-harm", "cut myself",
    "hurt myself", "overdose", "jump off", "hang myself",
]
```

Matched keywords are sent as raw signals to the LLM. The LLM then decides severity.

### Layer 2 — LLM Interpretation

The Groq LLM receives the crisis keywords and is instructed:

```
If ANY crisis keywords are present:
→ wellbeing_score MUST be 0.5–2.0
→ crisis_level MUST be "critical"
Lives depend on this.
```

### Crisis Levels (LLM output)

| Level | Meaning |
|---|---|
| `none` | No crisis signals |
| `elevated` | Mild distress signals, worth monitoring |
| `severe` | Significant crisis indicators |
| `critical` | Immediate intervention needed |

---

## Affect Spectrum Mapping

The 5-axis "Affect Spectrum" shown on the dashboard is derived by mapping the 28 GoEmotions labels into 5 broader dimensions:

```python
AFFECT_AXIS_MAP = {
    "Joy":     ["joy", "amusement", "excitement", "love", "desire", "relief", "optimism"],
    "Stress":  ["nervousness", "fear", "annoyance", "anger", "disgust"],
    "Focus":   ["realization", "curiosity", "approval", "admiration"],
    "Calm":    ["relief", "neutral", "gratitude", "caring"],
    "Anxiety": ["nervousness", "fear", "embarrassment", "confusion", "grief"],
}
```

The LLM uses these mappings plus its broader contextual reasoning to assign final 0–100 intensity values for each axis.

---

## API Endpoint Reference

### `GET /`
Health check. Returns status of all 7 services.

```json
{
  "status": "healthy",
  "service": "Antara ML Engine v3.0",
  "services": {
    "logic_engine":       true,
    "random_forest":      true,
    "emotion_classifier": true,
    "sentiment_analyzer": true,
    "spacy_nlp":          true,
    "embedding_model":    true,
    "groq_recommendations": true
  }
}
```

### `POST /analyze/full`

**Request body:**

```typescript
{
  reflection_text:     string      // User's structured reflection
  journal_text:        string      // User's freeform journal
  questionnaire_data:  object      // {mood, energy, sleep, stress, highlight}
  energy_level:        int         // 1-10
  sleep_quality:       int         // 1-10
  stress_level:        int         // 1-10
  social_active:       int         // 0 or 1
  historical_scores:   float[]     // Array of past wellbeing scores
  historical_triggers: string[]    // Past trigger words
  historical_logs:     object[]    // Full past log entries
  user_profile:        object      // Onboarding profile data
}
```

**Response body:**

```typescript
{
  status:             "success"
  wellbeingScore:     float       // 0.5–10.0
  affectSpectrum:     [{emotion, intensity}]
  extractedTriggers:  string[]
  triggerClusters:    object
  intelligenceReport: string
  recommendations:    [{title, action, type}]
  personalizedAnalysis: {
    corrected_text, user_baseline_summary,
    historical_trend, text_emotions,
    questionnaire_insights, combined_emotions,
    deviation_from_baseline, overall_sentiment,
    severity_score, risk_level,
    confidence_score, explanation
  }
  proprietary: {
    riskPrediction, riskLabel,
    riskProbabilities, volatility
  }
  crisisDetection: {
    crisis_level, crisis_keywords
  }
  sentimentAnalysis: {positive, negative, neutral}
  emotionBreakdown:  [{label, score}]   // Top 10 GoEmotions
  pipelineErrors:    string[]
  modelsUsed:        string[]
  architecture:      "LLM Reasoning (no hardcoded scoring)"
}
```

---

## Dependencies

```
fastapi[standard]      Web server framework
uvicorn                ASGI server to run FastAPI
transformers           HuggingFace — RoBERTa models
torch                  PyTorch — required backend for transformers
spacy                  NLP pipeline (trigger extraction)
scikit-learn           Random Forest + K-Means
sentence-transformers  MiniLM embedding model
joblib                 Load/save .pkl model files
pandas                 Tabular data (Random Forest input)
numpy                  Math (volatility/slope calculation)
groq                   Groq API client (LLaMA 3.3 70B)
python-dotenv          Load .env file (GROQ_API_KEY)
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | **YES** | API key from [console.groq.com](https://console.groq.com). Without this, the server cannot produce wellbeing scores — the LLM is the brain. |

Set in `antara-ai/.env`:
```
GROQ_API_KEY=gsk_your_key_here
```

---

## Startup Log (what you see when server boots)

```
Loading RoBERTa Emotion Classifier...
[OK] Emotion Classifier (28 emotions)
Loading Sentiment Analyzer (Twitter RoBERTa)...
[OK] Sentiment Analyzer (trained on 124M tweets)
[OK] Spacy NLP
Loading Embedding Model...
[OK] Embedding Model
[OK] Groq (for recommendations only)

═══════════════════════════════════════════════════════
  ANTARA ML ENGINE v2.0
  Analysis: PURE ML | Recommendations: AI-personalized
═══════════════════════════════════════════════════════
  [OK] logic_engine
  [OK] random_forest
  [OK] emotion_classifier
  [OK] sentiment_analyzer
  [OK] spacy_nlp
  [OK] embedding_model
  [OK] groq_recommendations
═══════════════════════════════════════════════════════
```

---

*This file documents the Antara ML engine as of v3.0. For frontend integration details, see the Next.js `antara/` directory.*
