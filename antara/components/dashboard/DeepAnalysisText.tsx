"use client";

import { motion } from "framer-motion";
import { Bot, Sparkles, Brain, Activity, Shield } from "lucide-react";

interface Props {
  report?: string;
  proprietary?: {
    riskLabel?: string;
    riskProbabilities?: { stable?: number; monitor?: number; intervention?: number };
    volatility?: { volatility_score?: number; momentum_slope?: number; risk_status?: string };
  };
  emotionBreakdown?: { label: string; score: number }[];
}

export default function DeepAnalysisText({ report, proprietary, emotionBreakdown }: Props) {
  const displayReport = report || "Complete your daily check-in to generate a personalized intelligence report from the ML pipeline.";

  // Extract key metrics for visual display
  const riskLabel = proprietary?.riskLabel || "";
  const riskProba = proprietary?.riskProbabilities || {};
  const vol = proprietary?.volatility || {};
  const topEmotions = (emotionBreakdown || []).slice(0, 3);

  const riskColor = riskLabel === "Stable"
    ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
    : riskLabel === "Monitor"
    ? "text-amber-400 bg-amber-500/10 border-amber-500/20"
    : riskLabel === "Intervention Required"
    ? "text-red-400 bg-red-500/10 border-red-500/20"
    : "text-neutral-400 bg-neutral-800 border-neutral-700";

  return (
    <div className="w-full flex flex-col gap-4">
      <div className="flex items-center gap-2 px-2">
        <Bot size={16} className="text-white" />
        <h3 className="text-sm font-medium tracking-wider text-white">
          SYSTEM INTELLIGENCE REPORT
        </h3>
      </div>

      <div className="relative overflow-hidden glass-panel rounded-3xl p-6 md:p-8 border-l-4 border-l-primary-orange">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary-orange/5 blur-3xl rounded-full" />

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="relative z-10 flex flex-col gap-5"
        >
          {/* ML Analysis Text */}
          <div className="flex items-start gap-3">
            <Sparkles size={20} className="text-primary-orange mt-1 flex-shrink-0" />
            <p className="text-neutral-300 leading-relaxed font-sans text-sm md:text-base">
              {displayReport}
            </p>
          </div>

          {/* Model Output Badges — shows what the ML models actually computed */}
          {(topEmotions.length > 0 || riskLabel) && (
            <>
              <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

              <div className="flex flex-wrap gap-2">
                {/* Risk Badge from Random Forest */}
                {riskLabel && (
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${riskColor}`}>
                    <Shield size={12} />
                    <span>RF: {riskLabel}</span>
                    {riskProba.stable !== undefined && (
                      <span className="opacity-60 ml-1">
                        ({Math.round((Math.max(riskProba.stable || 0, riskProba.monitor || 0, riskProba.intervention || 0)) * 100)}%)
                      </span>
                    )}
                  </div>
                )}

                {/* Momentum from Logic Engine */}
                {vol.momentum_slope !== undefined && (
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${
                    (vol.momentum_slope || 0) > 0.3
                      ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                      : (vol.momentum_slope || 0) < -0.3
                      ? "text-red-400 bg-red-500/10 border-red-500/20"
                      : "text-neutral-400 bg-neutral-800/50 border-neutral-700"
                  }`}>
                    <Activity size={12} />
                    <span>Trend: {(vol.momentum_slope || 0) > 0 ? "+" : ""}{vol.momentum_slope}</span>
                  </div>
                )}

                {/* Top emotions from RoBERTa */}
                {topEmotions.map((emo, i) => (
                  <div
                    key={emo.label}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${
                      i === 0
                        ? "text-primary-orange bg-primary-orange/10 border-primary-orange/20"
                        : "text-neutral-400 bg-neutral-800/50 border-neutral-700"
                    }`}
                  >
                    <Brain size={12} />
                    <span>{emo.label} {Math.round(emo.score * 100)}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
