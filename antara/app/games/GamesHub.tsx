"use client";

import { motion } from "framer-motion";
import GameCard from "@/components/games/GameCard";
import { getRecommendedGames, getMoodLabel, getMoodMessage } from "@/lib/moodGameMapper";

interface Props {
  affectSpectrum: { emotion: string; intensity: number }[];
  wellbeingScore: number;
  crisisLevel: string;
}

export default function GamesHub({ affectSpectrum, wellbeingScore, crisisLevel }: Props) {
  const sortedGames = getRecommendedGames({
    affectSpectrum,
    wellbeingScore,
    crisisLevel,
  });
  
  const moodLabel = getMoodLabel(affectSpectrum);
  const moodMessage = getMoodMessage(moodLabel);

  // Top 3 are "recommended", rest are "all games"
  const recommended = sortedGames.slice(0, 3);
  const allGames = sortedGames.slice(3);

  return (
    <div className="flex flex-col flex-1 w-full max-w-7xl mx-auto space-y-10 animate-in fade-in duration-1000 pb-20">
      {/* Header */}
      <header className="flex flex-col gap-4 mt-8 md:mt-12 border-b border-white/5 pb-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="text-sm font-medium tracking-widest uppercase text-neutral-400">
            Therapeutic Games
          </span>
          <h1 className="text-4xl md:text-5xl font-heading font-semibold text-white tracking-tight mt-1">
            Play & Heal
          </h1>
        </motion.div>

        {/* Mood banner */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/[0.03] border border-white/5 max-w-xl"
        >
          <div className="text-lg">
            {moodLabel === "anxious" ? "😰" : 
             moodLabel === "stressed" ? "😤" :
             moodLabel === "sad" ? "😔" :
             moodLabel === "happy" ? "😊" :
             moodLabel === "focused" ? "🎯" :
             moodLabel === "calm" ? "😌" : "⚖️"}
          </div>
          <p className="text-sm text-neutral-400">
            <span className="text-white font-medium">Feeling {moodLabel}</span>
            <span className="mx-1.5 text-neutral-600">·</span>
            {moodMessage}
          </p>
        </motion.div>
      </header>

      {/* Recommended for You */}
      <section>
        <motion.h2
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="text-sm font-medium tracking-widest uppercase text-primary-orange mb-4"
        >
          ★ Recommended for You
        </motion.h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recommended.map((game, i) => (
            <GameCard key={game.id} game={game} index={i} isRecommended />
          ))}
        </div>
      </section>

      {/* All Games */}
      {allGames.length > 0 && (
        <section>
          <motion.h2
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-sm font-medium tracking-widest uppercase text-neutral-500 mb-4"
          >
            All Games
          </motion.h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {allGames.map((game, i) => (
              <GameCard key={game.id} game={game} index={i + 3} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
