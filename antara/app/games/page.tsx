export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import GamesHub from "./GamesHub";

export default async function GamesPage() {
  let affectSpectrum: any[] = [];
  let wellbeingScore = 5;
  let crisisLevel = "none";

  try {
    const session = await getServerSession(authOptions);

    if (session && session.user) {
      const userId = (session.user as any).id;
      const connectToDatabase = (await import("@/lib/mongodb")).default;
      const DailyLog = (await import("@/models/DailyLog")).default;

      await connectToDatabase();
      const latestLog = await DailyLog.findOne({ userId })
        .sort({ date: -1 })
        .select("affectSpectrum wellbeingScore crisisDetection")
        .lean();

      if (latestLog) {
        affectSpectrum = ((latestLog as any).affectSpectrum || []).map((a: any) => ({
          emotion: a.emotion,
          intensity: a.intensity,
        }));
        wellbeingScore = (latestLog as any).wellbeingScore || 5;
        crisisLevel = (latestLog as any).crisisDetection?.crisis_level || "none";
      }
    }
  } catch (err) {
    // Gracefully fall back to defaults when DB is unavailable
    console.warn("[Games] Could not load mood data, using defaults:", (err as Error).message);
  }

  return (
    <GamesHub
      affectSpectrum={affectSpectrum}
      wellbeingScore={wellbeingScore}
      crisisLevel={crisisLevel}
    />
  );
}
