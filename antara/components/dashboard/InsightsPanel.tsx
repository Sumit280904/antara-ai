"use client";

import { motion } from "framer-motion";
import { Lightbulb, AlertTriangle, TrendingUp, TrendingDown, Minus, Shield, SpellCheck } from "lucide-react";

interface InsightsPanelProps {
  personalizedAnalysis?: Record<string, any>;
  crisisDetection?: Record<string, any>;
}

export default function InsightsPanel({ personalizedAnalysis = {}, crisisDetection = {} }: InsightsPanelProps) {
  const explanation = personalizedAnalysis?.explanation || "";
  const deviation = personalizedAnalysis?.deviation_from_baseline || "";
  const severity = personalizedAnalysis?.severity_score;
  const riskLevel = personalizedAnalysis?.risk_level || crisisDetection?.crisis_level || "";
  const baselineSummary = personalizedAnalysis?.user_baseline_summary || "";
  const correctedText = personalizedAnalysis?.corrected_text || "";
  const historicalTrend = personalizedAnalysis?.historical_trend || "";
  const confidence = personalizedAnalysis?.confidence_score;

  const isEmpty = !explanation && !baselineSummary && !correctedText;
  if (isEmpty) return null;

  const riskColor = riskLevel === "critical" ? "bg-red-500/10 border-red-500/30 text-red-400"
    : riskLevel === "severe" ? "bg-red-500/10 border-red-500/20 text-red-400"
    : riskLevel === "high" ? "bg-orange-500/10 border-orange-500/20 text-orange-400"
    : riskLevel === "elevated" ? "bg-yellow-500/10 border-yellow-500/20 text-yellow-400"
    : "bg-green-500/10 border-green-500/20 text-green-400";

  const TrendIcon = historicalTrend === "improving" ? TrendingUp
    : historicalTrend === "declining" ? TrendingDown
    : Minus;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.8 }}
      className="w-full"
    >
      <div className="flex items-center gap-2 mb-4 px-1">
        <Lightbulb size={16} className="text-primary-orange" />
        <h3 className="text-sm font-medium text-neutral-400 tracking-wider">KEY INSIGHTS</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Explanation — WHY did the system score this way */}
        {explanation && (
          <div className="glass-panel rounded-2xl p-5 col-span-1 md:col-span-2 lg:col-span-2">
            <div className="text-[10px] font-bold text-neutral-500 tracking-widest uppercase mb-2">Why this score</div>
            <p className="text-neutral-200 text-sm leading-relaxed">{explanation}</p>
          </div>
        )}

        {/* Risk + Severity */}
        {(riskLevel || severity !== undefined) && (
          <div className="glass-panel rounded-2xl p-5">
            <div className="text-[10px] font-bold text-neutral-500 tracking-widest uppercase mb-3">Risk Assessment</div>
            {riskLevel && (
              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold mb-3 ${riskColor}`}>
                <Shield size={12} />
                {riskLevel.toUpperCase()}
              </div>
            )}
            {severity !== undefined && severity !== null && (
              <div className="mt-2">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] text-neutral-500">Severity</span>
                  <span className="text-xs font-bold text-white">{severity}/100</span>
                </div>
                <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${severity}%` }}
                    transition={{ duration: 1.5, delay: 0.8 }}
                    className={`h-full rounded-full ${
                      severity >= 70 ? "bg-red-500" : severity >= 40 ? "bg-yellow-500" : "bg-green-500"
                    }`}
                  />
                </div>
              </div>
            )}
            {confidence !== undefined && confidence !== null && (
              <div className="mt-3 text-[10px] text-neutral-600">
                Confidence: {confidence}%
              </div>
            )}
          </div>
        )}

        {/* Deviation from baseline */}
        {deviation && (
          <div className="glass-panel rounded-2xl p-5">
            <div className="text-[10px] font-bold text-neutral-500 tracking-widest uppercase mb-2">Deviation from your normal</div>
            <div className={`text-lg font-heading font-bold ${
              deviation === "high" ? "text-red-400" : deviation === "medium" ? "text-yellow-400" : "text-green-400"
            }`}>
              {deviation === "high" ? "Significant" : deviation === "medium" ? "Moderate" : "Normal"}
            </div>
            <p className="text-xs text-neutral-500 mt-1">Compared to your usual patterns</p>
          </div>
        )}

        {/* Trend */}
        {historicalTrend && (
          <div className="glass-panel rounded-2xl p-5">
            <div className="text-[10px] font-bold text-neutral-500 tracking-widest uppercase mb-2">Trend Direction</div>
            <div className="flex items-center gap-2">
              <TrendIcon size={20} className={
                historicalTrend === "improving" ? "text-green-400" 
                : historicalTrend === "declining" ? "text-red-400" 
                : "text-neutral-400"
              } />
              <span className="text-lg font-heading font-bold text-white capitalize">{historicalTrend}</span>
            </div>
          </div>
        )}

        {/* Baseline summary */}
        {baselineSummary && (
          <div className="glass-panel rounded-2xl p-5 col-span-1 md:col-span-2 lg:col-span-2">
            <div className="text-[10px] font-bold text-neutral-500 tracking-widest uppercase mb-2">Your Baseline Profile</div>
            <p className="text-neutral-300 text-sm leading-relaxed">{baselineSummary}</p>
          </div>
        )}

        {/* Corrected text */}
        {correctedText && (
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center gap-1.5 mb-2">
              <SpellCheck size={12} className="text-neutral-500" />
              <span className="text-[10px] font-bold text-neutral-500 tracking-widest uppercase">What we understood</span>
            </div>
            <p className="text-neutral-300 text-sm italic">&quot;{correctedText}&quot;</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
