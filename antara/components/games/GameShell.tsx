"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, Maximize2, Minimize2 } from "lucide-react";
import { useState } from "react";

interface GameShellProps {
  children: React.ReactNode;
  title: string;
  emoji: string;
  color: string;
  moodLabel?: string;
  moodMessage?: string;
}

export default function GameShell({ children, title, emoji, color, moodLabel, moodMessage }: GameShellProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  return (
    <div className="flex flex-col w-full max-w-4xl mx-auto gap-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center gap-4">
          <Link
            href="/games"
            className="flex items-center gap-2 text-neutral-500 hover:text-white transition-colors text-sm"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Games</span>
          </Link>
          <div className="w-px h-5 bg-white/10" />
          <div className="flex items-center gap-3">
            <span className="text-2xl">{emoji}</span>
            <h1 className="text-xl font-heading font-semibold text-white">{title}</h1>
          </div>
        </div>

        <button
          onClick={toggleFullscreen}
          className="p-2 text-neutral-500 hover:text-white transition-colors rounded-lg hover:bg-white/5"
        >
          {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </motion.div>

      {/* Mood context banner */}
      {moodLabel && moodMessage && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl px-5 py-3 border border-white/5"
          style={{
            background: `linear-gradient(135deg, ${color}08, transparent)`,
          }}
        >
          <p className="text-sm text-neutral-400">
            <span className="font-medium" style={{ color }}>Based on your mood · </span>
            {moodMessage}
          </p>
        </motion.div>
      )}

      {/* Game content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-panel rounded-3xl p-6 sm:p-8 min-h-[500px] flex flex-col items-center justify-center"
      >
        {children}
      </motion.div>
    </div>
  );
}
