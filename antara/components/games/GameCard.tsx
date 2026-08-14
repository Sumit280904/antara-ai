"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import type { GameMeta } from "@/lib/moodGameMapper";

interface GameCardProps {
  game: GameMeta;
  index: number;
  isRecommended?: boolean;
}

export default function GameCard({ game, index, isRecommended }: GameCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link href={`/games/${game.id}`} className="block group">
        <div className={`
          relative rounded-3xl p-6 border transition-all duration-500 overflow-hidden
          ${isRecommended 
            ? "border-white/10 bg-white/[0.04]" 
            : "border-white/5 bg-white/[0.02] hover:bg-white/[0.04]"
          }
          hover:border-white/15 hover:shadow-lg
        `}>
          {/* Recommended glow */}
          {isRecommended && (
            <div 
              className="absolute inset-0 opacity-30 pointer-events-none"
              style={{
                background: `radial-gradient(circle at 50% 50%, ${game.color}15, transparent 70%)`,
              }}
            />
          )}

          {/* Hover gradient */}
          <div 
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
            style={{
              background: `linear-gradient(135deg, ${game.color}08, transparent 60%)`,
            }}
          />

          <div className="relative z-10 flex flex-col gap-4">
            {/* Emoji + Tags */}
            <div className="flex items-start justify-between">
              <div className="text-4xl group-hover:scale-110 transition-transform duration-300">
                {game.thumbnail}
              </div>
              <div className="flex items-center gap-2">
                {isRecommended && (
                  <span className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full bg-white/10 text-white/70">
                    For You
                  </span>
                )}
                <span 
                  className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full"
                  style={{ 
                    background: `${game.color}15`, 
                    color: game.color,
                  }}
                >
                  {game.category}
                </span>
              </div>
            </div>

            {/* Title */}
            <h3 className="text-lg font-heading font-semibold text-white group-hover:text-white/90 transition-colors">
              {game.name}
            </h3>

            {/* Description */}
            <p className="text-sm text-neutral-500 leading-relaxed line-clamp-2">
              {game.description}
            </p>

            {/* Footer */}
            <div className="flex items-center justify-between mt-2 pt-3 border-t border-white/5">
              <span className="text-xs text-neutral-600">{game.source}</span>
              <span 
                className="text-xs font-medium flex items-center gap-1.5 group-hover:gap-2.5 transition-all"
                style={{ color: game.color }}
              >
                Play
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2.5 6H9.5M9.5 6L6.5 3M9.5 6L6.5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
