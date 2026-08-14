"use client";

import { GAME_REGISTRY, getMoodLabel, getMoodMessage } from "@/lib/moodGameMapper";
import GameShell from "@/components/games/GameShell";
import Link from "next/link";

interface Props {
  gameId: string;
  affectSpectrum: { emotion: string; intensity: number }[];
}

export default function GamePlayer({ gameId, affectSpectrum }: Props) {
  const game = GAME_REGISTRY.find(g => g.id === gameId);
  const moodLabel = getMoodLabel(affectSpectrum);
  const moodMessage = getMoodMessage(moodLabel);

  if (!game) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-6">
        <div className="text-6xl">🎮</div>
        <h2 className="text-2xl font-heading font-semibold text-white">Game not found</h2>
        <p className="text-neutral-400">This game doesn&apos;t exist or has been removed.</p>
        <Link
          href="/games"
          className="px-6 py-3 bg-white/10 border border-white/10 rounded-full text-white font-medium hover:bg-white/15 transition-colors"
        >
          Back to Games
        </Link>
      </div>
    );
  }

  return (
    <GameShell
      title={game.name}
      emoji={game.thumbnail}
      color={game.color}
      moodLabel={moodLabel}
      moodMessage={moodMessage}
    >
      <div className="w-full flex flex-col items-center gap-4">
        <iframe
          src={game.embedUrl}
          className="w-full rounded-2xl border border-white/5"
          style={{ height: "600px", overflow: "hidden" }}
          allow="fullscreen; autoplay"
          title={game.name}
          scrolling="no"
        />
        <p className="text-xs text-neutral-600 text-center">
          Game runs entirely in your browser
        </p>
      </div>
    </GameShell>
  );
}
