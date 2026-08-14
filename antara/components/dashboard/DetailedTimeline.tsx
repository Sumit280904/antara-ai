"use client";

import { motion } from "framer-motion";
import { History, TrendingDown, TrendingUp, AlertTriangle, Star } from "lucide-react";

export default function DetailedTimeline({ logs = [] }: { logs?: Record<string, any>[] }) {
  // logs are sorted newest-first from the dashboard query
  const displayEvents = logs.length > 0 ? logs.map((log, idx) => ({
    id: log._id,
    time: new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) 
          + ' · ' + new Date(log.date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
    text: log.reflectionText || "No reflection written.",
    trigger: log.extractedTriggers?.[0] || null,
    sentiment: log.wellbeingScore || 5,
    trend: (log.wellbeingScore || 5) >= 5 ? "up" : "down",
    isCurrent: idx === 0,
    crisisLevel: log.crisisDetection?.crisis_level || log.personalizedAnalysis?.risk_level || "none",
  })) : [];

  if (displayEvents.length === 0) {
    return (
      <div className="w-full flex flex-col gap-5">
        <div className="flex items-center gap-2 px-2">
          <History size={16} className="text-secondary-white" />
          <h3 className="text-sm font-medium text-neutral-400 tracking-wider">HISTORICAL CONTEXT LOG</h3>
        </div>
        <p className="text-neutral-500 text-sm px-2">
          Submit your first check-in to see your emotional history timeline.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-5">
      <div className="flex items-center gap-2 px-2">
        <History size={16} className="text-secondary-white" />
        <h3 className="text-sm font-medium text-neutral-400 tracking-wider">HISTORICAL CONTEXT LOG</h3>
      </div>
      
      <div className="flex flex-col gap-4 relative">
        <div className="absolute left-6 top-6 bottom-6 w-px bg-white/10" />
        
        {displayEvents.map((event, idx) => {
          const isCrisis = event.crisisLevel === "critical" || event.crisisLevel === "severe";
          const scoreColor = event.sentiment >= 7 ? "text-green-400" 
            : event.sentiment >= 4 ? "text-white" 
            : isCrisis ? "text-red-400" : "text-primary-orange";
          
          return (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + idx * 0.12 }}
              className="flex gap-4 items-start relative z-10"
            >
              {/* Timeline node */}
              <div className={`w-12 h-12 rounded-full border-4 border-[#050505] flex items-center justify-center shadow-lg
                ${event.isCurrent 
                  ? "bg-primary-orange/30 text-primary-orange ring-2 ring-primary-orange/40" 
                  : isCrisis
                  ? "bg-red-500/20 text-red-400"
                  : event.trend === "up" 
                  ? "bg-white/10 text-white" 
                  : "bg-primary-orange/20 text-primary-orange"}`}
              >
                {event.isCurrent ? <Star size={16} /> 
                  : isCrisis ? <AlertTriangle size={16} />
                  : event.trend === "up" ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              </div>
              
              {/* Context Card */}
              <div className={`flex-1 glass-panel rounded-2xl p-4 md:p-5 transition-colors ${
                event.isCurrent 
                  ? "border border-primary-orange/20 bg-primary-orange/[0.03]" 
                  : isCrisis
                  ? "border border-red-500/15 bg-red-500/[0.02]"
                  : "hover:bg-white/[0.02]"
              }`}>
                <div className="flex justify-between items-start mb-2 gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-neutral-500 uppercase tracking-widest">{event.time}</span>
                    {event.isCurrent && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-orange/20 text-primary-orange border border-primary-orange/30">
                        CURRENT
                      </span>
                    )}
                    {!event.isCurrent && idx === 1 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/5 text-neutral-400 border border-white/10">
                        PREVIOUS
                      </span>
                    )}
                  </div>
                  <span className={`text-xs font-bold px-2 py-1 rounded-md bg-white/5 border border-white/10 ${scoreColor}`}>
                    SCORE: {typeof event.sentiment === 'number' ? event.sentiment.toFixed(1) : event.sentiment}
                  </span>
                </div>
                <p className="text-neutral-200 text-sm md:text-base leading-relaxed mb-3">
                  &quot;{event.text}&quot;
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  {event.trigger && (
                    <>
                      <span className="text-[10px] font-bold text-white/50 border border-white/10 rounded px-2 py-0.5 bg-black/40">
                        TRIGGER:
                      </span>
                      <span className="text-xs font-medium text-white">
                        {event.trigger}
                      </span>
                    </>
                  )}
                  {isCrisis && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 ml-auto">
                      ⚠ {event.crisisLevel.toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
