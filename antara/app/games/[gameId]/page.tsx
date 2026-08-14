export const dynamic = 'force-dynamic';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import GamePlayer from "./GamePlayer";

interface Props {
  params: Promise<{ gameId: string }>;
}

export default async function GamePage({ params }: Props) {
  const { gameId } = await params;
  let affectSpectrum: any[] = [];

  try {
    const session = await getServerSession(authOptions);

    if (session && session.user) {
      const userId = (session.user as any).id;
      const connectToDatabase = (await import("@/lib/mongodb")).default;
      const DailyLog = (await import("@/models/DailyLog")).default;

      await connectToDatabase();
      const latestLog = await DailyLog.findOne({ userId })
        .sort({ date: -1 })
        .select("affectSpectrum")
        .lean();

      if (latestLog) {
        affectSpectrum = ((latestLog as any).affectSpectrum || []).map((a: any) => ({
          emotion: a.emotion,
          intensity: a.intensity,
        }));
      }
    }
  } catch (err) {
    // Gracefully fall back to empty spectrum when DB is unavailable
    console.warn("[GamePlayer] Could not load mood data, using defaults:", (err as Error).message);
  }

  return (
    <GamePlayer
      gameId={gameId}
      affectSpectrum={affectSpectrum}
    />
  );
}
