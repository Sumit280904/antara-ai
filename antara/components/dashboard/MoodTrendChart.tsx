"use client";

import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, ReferenceDot } from "recharts";
import { motion } from "framer-motion";

const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Record<string, any>[] }) => {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    return (
      <div className="glass-panel px-4 py-2 rounded-2xl flex flex-col gap-1 border-white/20">
        <p className="text-white font-heading font-medium text-lg">
          {(d.rawScore || d.score / 10).toFixed(1)} <span className="text-neutral-400 text-sm font-sans">/10</span>
        </p>
        <p className="text-primary-orange text-xs font-bold uppercase tracking-wider">
          {d.label}
        </p>
        {d.isCurrent && (
          <p className="text-[10px] text-primary-orange/70 font-bold">★ CURRENT</p>
        )}
      </div>
    );
  }
  return null;
};

export default function MoodTrendChart({ logs = [] }: { logs?: Record<string, any>[] }) {
  // logs arrive newest-first, reverse to get chronological order
  const chronological = [...logs].reverse();
  
  const displayData = chronological.length > 0 
    ? chronological.map((log, idx) => {
        const rawScore = log.wellbeingScore || 5;
        const d = new Date(log.date);
        const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const timeStr = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
        return {
          label: chronological.length <= 7 ? dateStr + '\n' + timeStr : dateStr,
          score: rawScore * 10,
          rawScore,
          isCurrent: idx === chronological.length - 1,
        };
      })
    : [];

  const isEmpty = displayData.length === 0;
  const currentPoint = displayData.find(d => d.isCurrent);

  return (
    <div className="w-full h-[220px] relative">
      <div className="absolute -top-4 left-0 flex items-center gap-3">
        <span className="text-sm font-medium text-neutral-400 tracking-wider">EMOTIONAL TRAJECTORY</span>
        {displayData.length > 1 && (
          <span className="text-[10px] text-neutral-500 border border-white/10 rounded px-2 py-0.5">
            {displayData.length} entries
          </span>
        )}
      </div>
      
      {isEmpty ? (
        <div className="w-full h-full flex items-center justify-center">
          <p className="text-neutral-500 text-sm">Submit check-ins to see your emotional trajectory over time</p>
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5, delay: 0.2 }}
          className="w-full h-full pt-6"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={displayData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF6B35" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#FF6B35" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2 }} />
              <YAxis domain={[0, 100]} hide />
              <XAxis 
                dataKey="label" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 11, fontFamily: "var(--font-inter)" }} 
                dy={10}
              />
              <Area
                type="monotone"
                dataKey="score"
                stroke="#FF6B35"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorScore)"
                activeDot={{ r: 6, fill: "#ffffff", stroke: "#FF6B35", strokeWidth: 2 }}
              />
              {/* Highlight the current (latest) point */}
              {currentPoint && (
                <ReferenceDot
                  x={currentPoint.label}
                  y={currentPoint.score}
                  r={8}
                  fill="#FF6B35"
                  stroke="#ffffff"
                  strokeWidth={3}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      )}
    </div>
  );
}
