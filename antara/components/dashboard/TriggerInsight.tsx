"use client";

import { motion } from "framer-motion";
import { Zap } from "lucide-react";

interface TriggerInsightProps {
  triggers?: string[];
  historicalTriggers?: string[];
}

export default function TriggerInsight({ triggers = [], historicalTriggers = [] }: TriggerInsightProps) {
  // Count how many times each trigger appears across all history + current
  const allTriggers = [...triggers, ...historicalTriggers];
  const countMap: Record<string, { count: number; isCurrent: boolean }> = {};
  
  for (const t of historicalTriggers) {
    const key = t.toLowerCase();
    if (!countMap[key]) countMap[key] = { count: 0, isCurrent: false };
    countMap[key].count++;
  }
  for (const t of triggers) {
    const key = t.toLowerCase();
    if (!countMap[key]) countMap[key] = { count: 0, isCurrent: false };
    countMap[key].count++;
    countMap[key].isCurrent = true;
  }

  const sorted = Object.entries(countMap)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 12);

  const isEmpty = sorted.length === 0;

  return (
    <div className="w-full flex flex-col gap-4 relative">
      <div className="flex items-center mb-2 gap-2">
        <Zap size={16} className="text-secondary-white" />
        <h3 className="text-sm font-medium text-neutral-400 tracking-wider">CONTEXT PATTERNS</h3>
      </div>
      
      {isEmpty ? (
        <p className="text-neutral-500 text-sm">Submit check-ins to detect recurring context patterns.</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {sorted.map(([word, info], i) => (
            <motion.div
              key={word}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + i * 0.08, duration: 0.5, type: "spring" }}
              whileHover={{ scale: 1.05 }}
              className={`px-4 py-2 rounded-full border border-solid backdrop-blur-md flex items-center gap-2 cursor-pointer transition-all ${
                info.isCurrent
                  ? "text-primary-orange bg-primary-orange/10 border-primary-orange/20"
                  : "text-white bg-white/5 border-white/10"
              }`}
            >
              <span className="font-medium text-sm font-heading">{word}</span>
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-black/40 text-[10px] font-bold">
                {info.count}
              </span>
              {info.isCurrent && (
                <span className="w-1.5 h-1.5 rounded-full bg-primary-orange animate-pulse" />
              )}
            </motion.div>
          ))}
        </div>
      )}
      
      <div className="mt-auto pt-4 border-t border-white/5">
        <div className="flex items-center gap-3 text-xs text-neutral-500">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-primary-orange/50" /> Active today
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-white/20" /> Historical
          </span>
          <span className="ml-auto">Count = total appearances across all logs</span>
        </div>
      </div>
    </div>
  );
}
