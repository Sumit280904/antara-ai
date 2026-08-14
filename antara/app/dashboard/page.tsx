export const dynamic = 'force-dynamic';
export const revalidate = 0;

import GlassContainer from "@/components/ui/GlassContainer";
import EmotionalScoreRing from "@/components/dashboard/EmotionalScoreRing";
import MoodTrendChart from "@/components/dashboard/MoodTrendChart";
import JournalInput from "@/components/dashboard/JournalInput";
import TriggerInsight from "@/components/dashboard/TriggerInsight";
import RecommendationGems from "@/components/dashboard/RecommendationGems";
import EmotionRadar from "@/components/dashboard/EmotionRadar";
import DetailedTimeline from "@/components/dashboard/DetailedTimeline";
import DeepAnalysisText from "@/components/dashboard/DeepAnalysisText";
import ActionHeader from "@/components/dashboard/ActionHeader";
import InsightsPanel from "@/components/dashboard/InsightsPanel";
import CompanionMessage from "@/components/dashboard/CompanionMessage";
import DailyCheckinModal from "@/components/dashboard/DailyCheckinModal";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectToDatabase from "@/lib/mongodb";
import DailyLog from "@/models/DailyLog";

// Recursively convert MongoDB docs to plain objects (strip _id Buffers)
function deepClean(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(deepClean);
  if (obj instanceof Date) return obj.toISOString();
  if (typeof obj === 'object') {
    const clean: Record<string, any> = {};
    for (const [key, val] of Object.entries(obj)) {
      if (key === '_id') { clean[key] = String(val); continue; }
      clean[key] = deepClean(val);
    }
    return clean;
  }
  return obj;
}

function serializeLogs(docs: any[]): Record<string, any>[] {
  return docs.map((doc) => ({
    _id: String(doc._id),
    userId: String(doc.userId),
    date: doc.date instanceof Date ? doc.date.toISOString() : String(doc.date),
    energyLevel: doc.energyLevel ?? null,
    reflectionText: doc.reflectionText ?? "",
    questionnaireData: deepClean(doc.questionnaireData ?? {}),
    wellbeingScore: doc.wellbeingScore ?? 5,
    extractedTriggers: doc.extractedTriggers ?? [],
    affectSpectrum: (doc.affectSpectrum ?? []).map((a: any) => ({
      emotion: a.emotion,
      intensity: a.intensity,
    })),
    intelligenceReport: doc.intelligenceReport ?? "",
    recommendations: (doc.recommendations ?? []).map((r: any) => ({
      title: r.title,
      action: r.action,
      type: r.type,
      why: r.why ?? "",
    })),
    ongoingRecommendations: (doc.ongoingRecommendations ?? []).map((r: any) => ({
      title: r.title,
      action: r.action,
      type: r.type,
      why: r.why ?? "",
    })),
    counselingMessage: doc.counselingMessage ?? "",
    emotionBreakdown: (doc.emotionBreakdown ?? []).map((e: any) => ({
      label: e.label,
      score: e.score,
    })),
    proprietary: deepClean(doc.proprietary ?? {}),
    personalizedAnalysis: deepClean(doc.personalizedAnalysis ?? {}),
    crisisDetection: deepClean(doc.crisisDetection ?? {}),
    analysisMode: deepClean(doc.analysisMode ?? {}),
    sentimentAnalysis: deepClean(doc.sentimentAnalysis ?? {}),
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt ?? ""),
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt ?? ""),
  }));
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  let latestLog: Record<string, any> | null = null;
  let historyLogs: Record<string, any>[] = [];

  if (session && session.user) {
    try {
      const userId = (session.user as any).id;
      await connectToDatabase();
      const rawLogs = await DailyLog.find({ userId }).sort({ date: -1 }).limit(14).lean();
      historyLogs = serializeLogs(rawLogs);
      if (historyLogs.length > 0) {
        latestLog = historyLogs[0];
      }
    } catch (err) {
      console.warn("[Dashboard] Could not load data, using defaults:", (err as Error).message);
    }
  }

  // Compute OVERALL wellbeing score (weighted average — recent entries count more)
  let overallScore = 0;
  let trend: "improving" | "declining" | "stable" | "fluctuating" = "stable";
  if (historyLogs.length > 0) {
    // Weighted average: most recent entries get higher weight
    let totalWeight = 0;
    let weightedSum = 0;
    const chronological = [...historyLogs].reverse(); // oldest first
    chronological.forEach((log, idx) => {
      const weight = 1 + (idx / chronological.length); // 1.0 → 2.0 (recent = heavier)
      weightedSum += (log.wellbeingScore || 5) * 10 * weight;
      totalWeight += weight;
    });
    overallScore = Math.round(weightedSum / totalWeight);

    // Compute trend: compare recent 3 vs older entries
    if (historyLogs.length >= 3) {
      const recent3 = historyLogs.slice(0, 3).map(l => l.wellbeingScore || 5);
      const older = historyLogs.slice(3).map(l => l.wellbeingScore || 5);
      const recentAvg = recent3.reduce((a, b) => a + b, 0) / recent3.length;
      if (older.length > 0) {
        const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
        const diff = recentAvg - olderAvg;
        if (diff > 1) trend = "improving";
        else if (diff < -1) trend = "declining";
        else trend = "stable";
        // Check for fluctuation
        const allScores = historyLogs.map(l => l.wellbeingScore || 5);
        const maxScore = Math.max(...allScores);
        const minScore = Math.min(...allScores);
        if (maxScore - minScore > 4) trend = "fluctuating";
      }
    }
  }

  const currentScore = latestLog ? Math.round(latestLog.wellbeingScore * 10) : undefined;

  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    month: 'long', 
    day: 'numeric' 
  });

  return (
    <div className="flex flex-col flex-1 w-full max-w-7xl mx-auto space-y-10 animate-in fade-in duration-1000 pb-20">
      <DailyCheckinModal />
      {/* Top Header & Actions */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mt-8 md:mt-12 border-b border-white/5 pb-6">
        <div className="flex flex-col">
          <span className="text-secondary-white/50 text-sm font-medium tracking-widest uppercase mb-1 drop-shadow-sm text-neutral-400">
            {today}
          </span>
          <h1 className="text-4xl md:text-5xl font-heading font-semibold text-white tracking-tight">
            Detailed Dashboard
          </h1>
        </div>
        <ActionHeader reportData={{
          userName: (session?.user as any)?.name || "",
          overallScore,
          currentScore,
          trend,
          latestLog,
          historyLogs,
        }} />
      </header>

      {/* Companion Message — Antara talking to the user */}
      <CompanionMessage 
        message={latestLog?.counselingMessage || ""}
        userName={(session?.user as any)?.name || ""}
      />

      {/* Primary Input Section */}
      <section className="w-full max-w-4xl mx-auto">
        <h3 className="text-sm font-medium text-neutral-400 tracking-wider mb-3 px-2 text-center md:text-left">
          CAPTURE YOUR CURRENT STATE
        </h3>
        <JournalInput />
      </section>

      {/* Level 1: Immediate Metrics Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
        {/* Score Ring */}
        <div className="col-span-1 lg:col-span-4 h-full">
          <GlassContainer className="h-full flex flex-col items-center justify-center min-h-[300px]">
            <EmotionalScoreRing 
              overallScore={overallScore} 
              currentScore={currentScore}
              trend={trend}
              totalEntries={historyLogs.length}
            />
          </GlassContainer>
        </div>

        {/* Trending Graph */}
        <div className="col-span-1 lg:col-span-8 h-full">
          <GlassContainer delay={0.1} className="h-full w-full min-h-[300px] flex flex-col justify-end">
            <MoodTrendChart logs={historyLogs} />
          </GlassContainer>
        </div>
      </section>

      {/* Key Insights — surfaces hidden LLM analysis */}
      {latestLog?.personalizedAnalysis && (
        <section className="w-full">
          <InsightsPanel 
            personalizedAnalysis={latestLog.personalizedAnalysis}
            crisisDetection={latestLog.crisisDetection}
          />
        </section>
      )}

      {/* ★ RECOMMENDATIONS — Prominent, right after insights */}
      <section className="w-full">
        <GlassContainer delay={0.15} className="w-full border-primary-orange/10">
          <RecommendationGems 
            recommendations={latestLog?.recommendations || []}
            ongoingRecommendations={latestLog?.ongoingRecommendations || []}
            counselingMessage={latestLog?.counselingMessage || ""}
          />
        </GlassContainer>
      </section>

      {/* Level 2: Deep Affect Analytics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
        {/* Emotion Radar */}
        <div className="col-span-1 lg:col-span-5 h-full">
          <GlassContainer delay={0.2} className="h-full min-h-[350px]">
            <EmotionRadar data={latestLog?.affectSpectrum || []} />
          </GlassContainer>
        </div>

        {/* AI Correlation Report */}
        <div className="col-span-1 lg:col-span-7 h-full">
          <GlassContainer delay={0.3} className="h-full">
            <DeepAnalysisText
              report={latestLog?.intelligenceReport || ""}
              proprietary={latestLog?.proprietary}
              emotionBreakdown={latestLog?.emotionBreakdown}
            />
          </GlassContainer>
        </div>
      </section>

      {/* Level 3: Contextual Triggers & Timeline */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full border-t border-white/5 pt-10">
        <div className="col-span-1 lg:col-span-7">
          <GlassContainer delay={0.4} className="min-h-[250px]">
           <TriggerInsight 
              triggers={latestLog?.extractedTriggers || []} 
              historicalTriggers={historyLogs.flatMap(l => l.extractedTriggers || [])}
            />
          </GlassContainer>
        </div>

        {/* Historical Logs Timeline */}
        <div className="col-span-1 lg:col-span-5 h-full">
           <DetailedTimeline logs={historyLogs} />
        </div>
      </section>

    </div>
  );
}
