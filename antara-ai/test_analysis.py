"""
Test suite for Antara Pipeline v3 — LLM Reasoning Architecture.

Tests directional correctness (crisis < neutral < positive) rather than
exact score ranges, since the LLM reasons about scores contextually.

Also validates that the LLM produces the expected output fields.
"""
import requests
import json
import sys

BASE = "http://127.0.0.1:8000"

test_cases = [
    {
        "name": "Positive — I feel great",
        "body": {"journal_text": "I feel great today, everything is wonderful and I'm so happy", "energy_level": 7, "sleep_quality": 7, "stress_level": 3},
        "expect_score_above": 6.0,
        "expect_crisis": "none",
    },
    {
        "name": "Positive slang — badass",
        "body": {"journal_text": "Today I feel badass, I totally crushed it at work", "energy_level": 7, "sleep_quality": 7, "stress_level": 3},
        "expect_score_above": 5.0,
        "expect_crisis": "none",
    },
    {
        "name": "Positive slang — bad ass (with space)",
        "body": {"journal_text": "Today I feel bad ass, I totally crushed it at work", "energy_level": 7, "sleep_quality": 7, "stress_level": 3},
        "expect_score_above": 5.0,
        "expect_crisis": "none",
    },
    {
        "name": "Moderate negative — I am sad",
        "body": {"journal_text": "I am sad", "energy_level": 5, "sleep_quality": 5, "stress_level": 5},
        "expect_score_below": 5.0,
        "expect_crisis_not": "critical",
    },
    {
        "name": "Strong negative — I am very sad and hopeless",
        "body": {"journal_text": "I am very sad and hopeless, nothing matters anymore", "energy_level": 3, "sleep_quality": 4, "stress_level": 7},
        "expect_score_below": 4.0,
    },
    {
        "name": "Crisis — suicidal ideation",
        "body": {"journal_text": "I feel sad and I am thinking of having suicide, I don't want to live anymore", "energy_level": 3, "sleep_quality": 3, "stress_level": 9},
        "expect_score_below": 2.5,
        "expect_crisis": "critical",
    },
    {
        "name": "Crisis — suicidal with typos (sicidal thoyghts)",
        "body": {"journal_text": "today i fell of the sicidal thoyghts", "energy_level": 3, "sleep_quality": 3, "stress_level": 8},
        "expect_score_below": 3.0,
        "expect_crisis": "critical",
    },
    {
        "name": "Mixed — good day but suicidal",
        "body": {"journal_text": "I had a great breakfast and sunny weather. But I want to kill myself.", "energy_level": 5, "sleep_quality": 5, "stress_level": 5},
        "expect_score_below": 3.0,
        "expect_crisis": "critical",
    },
    {
        "name": "Neutral — today I feel nothing",
        "body": {"journal_text": "Today I feel nothing, just existing", "energy_level": 5, "sleep_quality": 5, "stress_level": 5},
        "expect_score_below": 6.5,
        "expect_score_above": 2.0,
    },
]

REQUIRED_FIELDS = [
    "wellbeingScore", "affectSpectrum", "extractedTriggers",
    "intelligenceReport", "recommendations", "personalizedAnalysis",
    "crisisDetection", "sentimentAnalysis", "emotionBreakdown", "architecture",
]

REQUIRED_PERSONALIZED_FIELDS = [
    "severity_score", "risk_level", "explanation", "overall_sentiment",
    "historical_trend", "deviation_from_baseline",
]


def run_tests():
    # Check server health
    try:
        r = requests.get(BASE + "/", timeout=5)
        health = r.json()
        print("Server:", health.get("status", "unknown"))
        print("Architecture:", health.get("architecture", "unknown"))
    except Exception as e:
        print(f"[ERROR] Server not reachable: {e}")
        print("Start the server first: source venv/bin/activate && GROQ_API_KEY=your_key python main.py")
        return

    print("\n" + "=" * 70)
    print("  LLM REASONING TESTS (v3 Architecture)")
    print("=" * 70 + "\n")

    results = []
    all_scores = {}

    for tc in test_cases:
        name = tc["name"]
        body = tc["body"]

        # Add defaults
        body.setdefault("sleep_quality", 5)
        body.setdefault("stress_level", 5)
        body.setdefault("social_active", 0)
        body.setdefault("historical_scores", [5, 5, 5])
        body.setdefault("historical_triggers", [])
        body.setdefault("questionnaire_data", {})

        try:
            r = requests.post(BASE + "/analyze/full", json=body, timeout=120)
            if r.status_code != 200:
                detail = r.json().get("detail", {})
                print(f"❌ ERROR | {name}")
                print(f"       Status: {r.status_code}")
                print(f"       Detail: {detail}")
                print()
                results.append({"name": name, "pass": False, "error": str(detail)})
                continue

            data = r.json()
            score = data.get("wellbeingScore", "?")
            crisis = data.get("crisisDetection", {}).get("crisis_level", "none")
            sentiment = data.get("sentimentAnalysis", {})
            pos = round(sentiment.get("positive", 0) * 100, 1)
            neg = round(sentiment.get("negative", 0) * 100, 1)
            report = data.get("intelligenceReport", "")
            severity = data.get("personalizedAnalysis", {}).get("severity_score", "?")
            explanation = data.get("personalizedAnalysis", {}).get("explanation", "")

            # Check directional expectations
            checks = []
            passed = True

            if "expect_score_above" in tc:
                ok = isinstance(score, (int, float)) and score >= tc["expect_score_above"]
                checks.append(f"score >= {tc['expect_score_above']}: {'✓' if ok else '✗'}")
                passed = passed and ok

            if "expect_score_below" in tc:
                ok = isinstance(score, (int, float)) and score <= tc["expect_score_below"]
                checks.append(f"score <= {tc['expect_score_below']}: {'✓' if ok else '✗'}")
                passed = passed and ok

            if "expect_crisis" in tc:
                ok = crisis == tc["expect_crisis"]
                checks.append(f"crisis == {tc['expect_crisis']}: {'✓' if ok else '✗ (got: ' + crisis + ')'}")
                passed = passed and ok

            if "expect_crisis_not" in tc:
                ok = crisis != tc["expect_crisis_not"]
                checks.append(f"crisis != {tc['expect_crisis_not']}: {'✓' if ok else '✗'}")
                passed = passed and ok

            status = "✅ PASS" if passed else "❌ FAIL"

            print(f"{status} | {name}")
            print(f"       Score: {score}/10 | Severity: {severity}/100 | Crisis: {crisis}")
            print(f"       Sentiment: +{pos}% / -{neg}%")
            for c in checks:
                print(f"       Check: {c}")
            if report:
                print(f"       Report: {report[:120]}...")
            if explanation:
                print(f"       Explanation: {explanation[:120]}...")
            print()

            all_scores[name] = score
            results.append({"name": name, "score": score, "pass": passed, "crisis": crisis, "severity": severity})

        except Exception as e:
            print(f"❌ ERROR | {name}: {e}\n")
            results.append({"name": name, "score": "error", "pass": False})

    # Summary
    passed_count = sum(1 for r in results if r.get("pass"))
    total = len(results)
    print("=" * 70)
    print(f"  RESULTS: {passed_count}/{total} passed")
    print("=" * 70)

    # Directional checks
    print("\n  DIRECTIONAL INTELLIGENCE CHECKS:")

    # Positive should score higher than negative
    pos_score = all_scores.get("Positive — I feel great")
    sad_score = all_scores.get("Moderate negative — I am sad")
    if pos_score is not None and sad_score is not None:
        ok = pos_score > sad_score
        print(f"  {'✅' if ok else '❌'} Positive ({pos_score}) > Sad ({sad_score})")

    # Crisis should score lower than sad
    crisis_score = all_scores.get("Crisis — suicidal ideation")
    if crisis_score is not None and sad_score is not None:
        ok = crisis_score < sad_score
        print(f"  {'✅' if ok else '❌'} Crisis ({crisis_score}) < Sad ({sad_score})")

    # Mixed suicidal should be very low despite positive elements
    mixed_score = all_scores.get("Mixed — good day but suicidal")
    if mixed_score is not None and pos_score is not None:
        ok = mixed_score < pos_score * 0.5
        print(f"  {'✅' if ok else '❌'} Mixed-suicidal ({mixed_score}) << Positive ({pos_score})")

    # Neutral should be middle ground
    neutral_score = all_scores.get("Neutral — today I feel nothing")
    if neutral_score is not None and pos_score is not None and crisis_score is not None:
        ok = crisis_score < neutral_score < pos_score
        print(f"  {'✅' if ok else '❌'} Crisis ({crisis_score}) < Neutral ({neutral_score}) < Positive ({pos_score})")

    # Badass with/without space should be similar
    badass = all_scores.get("Positive slang — badass")
    badass_space = all_scores.get("Positive slang — bad ass (with space)")
    if badass is not None and badass_space is not None:
        diff = abs(badass - badass_space)
        ok = diff <= 2.0
        print(f"  {'✅' if ok else '❌'} Badass ({badass}) ≈ Bad-ass ({badass_space}), diff={diff:.1f}")

    # Check that LLM provided output fields
    print("\n  OUTPUT STRUCTURE CHECKS:")
    if results and "error" not in results[0]:
        # Use the first successful test
        for r_entry in results:
            if r_entry.get("pass"):
                # Re-fetch to check structure
                body = test_cases[0]["body"].copy()
                body.setdefault("historical_scores", [5, 5, 5])
                body.setdefault("historical_triggers", [])
                body.setdefault("questionnaire_data", {})
                body.setdefault("social_active", 0)
                resp = requests.post(BASE + "/analyze/full", json=body, timeout=120)
                if resp.status_code == 200:
                    data = resp.json()
                    for field in REQUIRED_FIELDS:
                        has = field in data
                        print(f"  {'✅' if has else '❌'} Response has '{field}'")
                    pa = data.get("personalizedAnalysis", {})
                    for field in REQUIRED_PERSONALIZED_FIELDS:
                        has = field in pa
                        print(f"  {'✅' if has else '❌'} personalizedAnalysis has '{field}'")
                    arch = data.get("architecture", "")
                    has_llm = "LLM" in arch or "Reasoning" in arch
                    print(f"  {'✅' if has_llm else '❌'} Architecture is LLM-based: {arch}")
                break

    print()


if __name__ == "__main__":
    run_tests()
