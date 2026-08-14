"use client";

import { motion } from "framer-motion";
import { Brain, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface ScoreRingProps {
  overallScore?: number;    // 0-100, weighted average of all history
  currentScore?: number;    // 0-100, latest check-in only
  trend?: "improving" | "declining" | "stable" | "fluctuating";
  totalEntries?: number;
}

function getStateLabel(score: number): { label: string; color: string } {
  if (score >= 80) return { label: "Thriving", color: "text-green-400" };
  if (score >= 60) return { label: "Good", color: "text-emerald-400" };
  if (score >= 45) return { label: "Moderate", color: "text-yellow-400" };
  if (score >= 25) return { label: "Struggling", color: "text-orange-400" };
  return { label: "Needs Attention", color: "text-red-400" };
}

export default function EmotionalScoreRing({ 
  overallScore = 0, 
  currentScore, 
  trend = "stable",
  totalEntries = 0,
}: ScoreRingProps) {
  const circumference = 2 * Math.PI * 120;
  const strokeDashoffset = circumference - (overallScore / 100) * circumference;
  const state = getStateLabel(overallScore);
  
  const TrendIcon = trend === "improving" ? TrendingUp 
    : trend === "declining" ? TrendingDown 
    : Minus;
  const trendLabel = trend === "improving" ? "Improving" 
    : trend === "declining" ? "Declining" 
    : trend === "fluctuating" ? "Fluctuating" 
    : "Stable";

  return (
    <div className="relative flex flex-col items-center justify-center w-full aspect-square max-w-[320px] mx-auto">
      <div className="absolute inset-0 flex items-center justify-center">
        <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 280 280">
          <defs>
            <linearGradient id="score-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF6B35" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>
          
          {/* Background Ring */}
          <circle
            cx="140"
            cy="140"
            r="120"
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth="12"
            fill="none"
          />
          
          {/* Animated Score Ring */}
          <motion.circle
            cx="140"
            cy="140"
            r="120"
            stroke="url(#score-gradient)"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
            filter="url(#glow)"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 2, ease: "easeOut", delay: 0.5 }}
            style={{ strokeDasharray: circumference }}
          />
        </svg>
      </div>
      
      {/* Center Content */}
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1, duration: 0.8 }}
        className="relative z-10 flex flex-col items-center justify-center"
      >
        <div className="flex items-center gap-2 text-primary-orange-light mb-1">
          <Brain size={16} />
          <span className="text-[11px] tracking-widest font-medium uppercase">Overall Wellbeing</span>
        </div>
        <div className="text-6xl font-heading font-bold text-transparent bg-clip-text bg-gradient-to-br from-white to-neutral-400">
          {overallScore}
        </div>
        <div className={`text-sm font-semibold mt-1 ${state.color}`}>
          {state.label}
        </div>
        
        {/* Trend + Current */}
        <div className="flex items-center gap-3 mt-3">
          <div className="flex items-center gap-1 text-neutral-400 text-xs bg-white/5 py-1 px-2.5 rounded-full border border-white/10">
            <TrendIcon size={12} className={trend === "improving" ? "text-green-400" : trend === "declining" ? "text-red-400" : "text-neutral-400"} />
            <span>{trendLabel}</span>
          </div>
          {currentScore !== undefined && (
            <div className="flex items-center gap-1 text-neutral-300 text-xs bg-primary-orange/10 py-1 px-2.5 rounded-full border border-primary-orange/20">
              <span>Current: <span className="text-primary-orange font-bold">{currentScore}</span></span>
            </div>
          )}
        </div>

        {totalEntries > 0 && (
          <div className="text-[10px] text-neutral-600 mt-2">
            Based on {totalEntries} {totalEntries === 1 ? 'entry' : 'entries'}
          </div>
        )}
      </motion.div>
    </div>
  );
}
