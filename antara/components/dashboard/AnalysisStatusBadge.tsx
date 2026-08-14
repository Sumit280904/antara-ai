"use client";

import { motion } from "framer-motion";
import { Cpu, Brain, Cloud, AlertTriangle } from "lucide-react";

interface AnalysisMode {
  pythonML: boolean;
  groqLLM: boolean;
}

export default function AnalysisStatusBadge({ mode }: { mode?: AnalysisMode | null }) {
  if (!mode) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-800/60 border border-white/5">
        <AlertTriangle size={12} className="text-neutral-500" />
        <span className="text-[11px] font-medium text-neutral-500 tracking-wide">NO DATA YET</span>
      </div>
    );
  }

  const mlActive = mode.pythonML;
  const llmActive = mode.groqLLM;
  const allOnline = mlActive && llmActive;

  return (
    <motion.div
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="flex items-center gap-3"
    >
      {/* Overall Badge */}
      <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${
        allOnline 
          ? "bg-emerald-500/10 border-emerald-500/20" 
          : "bg-amber-500/10 border-amber-500/20"
      }`}>
        <Cpu size={12} className={allOnline ? "text-emerald-400" : "text-amber-400"} />
        <span className={`text-[11px] font-bold tracking-wider ${
          allOnline ? "text-emerald-400" : "text-amber-400"
        }`}>
          {allOnline ? "ML-ENHANCED" : "BASIC MODE"}
        </span>
      </div>

      {/* Individual Service Badges */}
      <div className="hidden md:flex items-center gap-2">
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
          mlActive 
            ? "bg-purple-500/10 border-purple-500/20" 
            : "bg-neutral-800/50 border-white/5"
        }`}>
          <div className={`w-1.5 h-1.5 rounded-full ${mlActive ? "bg-purple-400 animate-pulse" : "bg-neutral-600"}`} />
          <Brain size={10} className={mlActive ? "text-purple-400" : "text-neutral-600"} />
          <span className={`text-[10px] font-semibold tracking-wide ${
            mlActive ? "text-purple-300" : "text-neutral-600"
          }`}>
            PYTHON ML
          </span>
        </div>

        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
          llmActive 
            ? "bg-sky-500/10 border-sky-500/20" 
            : "bg-neutral-800/50 border-white/5"
        }`}>
          <div className={`w-1.5 h-1.5 rounded-full ${llmActive ? "bg-sky-400 animate-pulse" : "bg-neutral-600"}`} />
          <Cloud size={10} className={llmActive ? "text-sky-400" : "text-neutral-600"} />
          <span className={`text-[10px] font-semibold tracking-wide ${
            llmActive ? "text-sky-300" : "text-neutral-600"
          }`}>
            GROQ LLM
          </span>
        </div>
      </div>
    </motion.div>
  );
}
