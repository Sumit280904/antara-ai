import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectToDatabase from "@/lib/mongodb";
import DailyLog from "@/models/DailyLog";
import User from "@/models/User";

export const dynamic = 'force-dynamic';

// Numeric mappings for ML backend
const ENERGY_MAP: Record<string, number> = { Full: 10, Good: 7, Low: 4, Drained: 1 };
const SLEEP_MAP: Record<string, number> = { Great: 9, Good: 7, Poor: 4, Terrible: 1 };
const STRESS_MAP: Record<string, number> = { "Not at all": 1, "A little": 3, "Quite a bit": 6, "Very stressed": 9 };
const SOCIAL_MAP: Record<string, number> = { "Yes, felt good": 1, "Yes, but draining": 1, "No, wanted to": 0, "No, preferred alone": 0 };

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const userId = (session.user as any).id;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const logExists = await DailyLog.findOne({
      userId,
      date: { $gte: startOfDay, $lte: endOfDay }
    });

    return NextResponse.json({ needsCheckin: !logExists }, { status: 200 });
  } catch (error) {
    console.error("[Daily GET] Error:", error);
    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { energyLevel, reflectionText, questionnaireData, journalText } = body;

    await connectToDatabase();
    const userId = (session.user as any).id;

    const startTime = Date.now();
    console.log("\n[Daily POST] Starting — sending to Python ML Engine...");

    // Load user profile for personalized analysis
    const userProfile = await User.findById(userId).lean();

    // Build historical context
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const historyLogs = await DailyLog.find({ userId, date: { $gte: twoWeeksAgo } }).sort({ date: 1 }).lean();
    const historicalScores = historyLogs.map((h: any) => h.wellbeingScore || 5);
    const historicalTriggers = historyLogs.flatMap((h: any) => h.extractedTriggers || []);
    // Build condensed historical logs for personalized analysis
    const historicalLogsSummary = historyLogs.map((h: any) => ({
      date: h.date,
      wellbeingScore: h.wellbeingScore || 5,
      reflectionText: h.reflectionText || "",
      journalText: h.journalText || "",
      questionnaireData: h.questionnaireData || {},
      extractedTriggers: h.extractedTriggers || [],
      emotionBreakdown: (h.emotionBreakdown || []).slice(0, 5),
      crisisLevel: h.crisisDetection?.crisis_level || h.personalizedAnalysis?.risk_level || "unknown",
      severityScore: h.personalizedAnalysis?.severity_score || null,
    }));

    const dbElapsed = Date.now() - startTime;
    console.log(`[Daily POST] DB queries complete in ${dbElapsed}ms`);

    // Map questionnaire to numeric values
    const sleepNum = SLEEP_MAP[questionnaireData?.sleep] ?? 5;
    const stressNum = STRESS_MAP[questionnaireData?.stress] ?? 5;
    const socialNum = SOCIAL_MAP[questionnaireData?.social] ?? 0;

    // ============================================================
    //  SINGLE CALL TO PYTHON ML ENGINE — NO FALLBACKS
    // ============================================================
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000); // 60s timeout (batched ML + LLM)

    let mlResult: any;
    try {
      const mlStart = Date.now();
      const res = await fetch("http://127.0.0.1:8000/analyze/full", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        cache: 'no-store',
        body: JSON.stringify({
          reflection_text: reflectionText || "",
          journal_text: journalText || "",
          questionnaire_data: questionnaireData || {},
          energy_level: energyLevel || 5,
          sleep_quality: sleepNum,
          stress_level: stressNum,
          social_active: socialNum,
          historical_scores: historicalScores.length > 0 ? historicalScores : [5, 5, 5],
          historical_triggers: historicalTriggers,
          historical_logs: historicalLogsSummary,
          user_profile: {
            onboardingExtras: (userProfile as any)?.onboardingExtras || {},
            trackingGoals: (userProfile as any)?.trackingGoals || [],
          },
        }),
      });

      clearTimeout(timeout);

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error("[Python ML] Server returned error:", res.status, errorData);
        return NextResponse.json({
          message: "ML Analysis Failed",
          error: "Python ML Engine returned an error. Make sure the server is running: source venv/bin/activate && GROQ_API_KEY=your_key python main.py",
          details: errorData,
        }, { status: 503 });
      }

      mlResult = await res.json();
      const mlElapsed = Date.now() - mlStart;
      console.log(`[Python ML] Pipeline response in ${mlElapsed}ms`);
      console.log(`  Score: ${mlResult.wellbeingScore} | Emotions: ${mlResult.emotionBreakdown?.length} | Triggers: ${mlResult.extractedTriggers?.length}`);
      if (mlResult.timings) console.log(`  Python timings:`, mlResult.timings);

    } catch (fetchError: any) {
      clearTimeout(timeout);
      console.error("[Python ML] UNREACHABLE:", fetchError.message);

      // NO FALLBACK — return error
      return NextResponse.json({
        message: "ML Engine Offline",
        error: "The Python ML server is not running. Start it with: source venv/bin/activate && GROQ_API_KEY=your_key python main.py",
        pythonRequired: true,
      }, { status: 503 });
    }

    // ============================================================
    //  SAVE ML RESULTS TO DATABASE
    // ============================================================
    const logData = {
      userId,
      date: new Date(), // actual timestamp, not startOfDay — each check-in is a separate record
      energyLevel,
      reflectionText,
      journalText: journalText || "",
      questionnaireData: questionnaireData || {},
      wellbeingScore: mlResult.wellbeingScore,
      extractedTriggers: mlResult.extractedTriggers || [],
      affectSpectrum: mlResult.affectSpectrum || [],
      intelligenceReport: mlResult.intelligenceReport || "",
      recommendations: mlResult.recommendations || [],
      ongoingRecommendations: mlResult.ongoingRecommendations || [],
      counselingMessage: mlResult.counselingMessage || "",
      emotionBreakdown: mlResult.emotionBreakdown || [],
      proprietary: mlResult.proprietary || {},
      personalizedAnalysis: mlResult.personalizedAnalysis || {},
      crisisDetection: mlResult.crisisDetection || {},
      sentimentAnalysis: mlResult.sentimentAnalysis || {},
      triggerClusters: mlResult.triggerClusters || {},
      modelsUsed: mlResult.modelsUsed || [],
      pipelineErrors: mlResult.pipelineErrors || [],
      analysisMode: {
        pythonML: true,
        groqLLM: !!(mlResult.recommendations && mlResult.recommendations.length > 0),
      },
    };

    await DailyLog.create(logData);

    console.log("[Daily POST] SAVED — Full ML analysis stored.\n");

    return NextResponse.json({
      message: "ML Analysis Complete",
      services: { pythonML: true, groqLLM: logData.analysisMode.groqLLM },
      score: mlResult.wellbeingScore,
      risk: mlResult.proprietary?.riskLabel,
    }, { status: 201 });

  } catch (error) {
    console.error("[Daily POST] ERROR:", error);
    return NextResponse.json({ message: "Could not process", error: String(error) }, { status: 500 });
  }
}
