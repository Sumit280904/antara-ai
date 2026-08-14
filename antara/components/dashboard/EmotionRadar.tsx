"use client";

import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip } from "recharts";
import { motion } from "framer-motion";
import { Activity } from "lucide-react";

export default function EmotionRadar({ data = [] }: { data?: { emotion: string; intensity: number }[] }) {
  // Only show emotions that are actually present (intensity > 0)
  const activeEmotions = data.filter(item => item.intensity > 0);
  
  const displayData = activeEmotions.length > 0
    ? activeEmotions.map(item => ({ subject: item.emotion, value: item.intensity, fullMark: 100 }))
    : [{ subject: "Waiting", value: 0, fullMark: 100 }];

  const isEmpty = activeEmotions.length === 0;

  return (
    <div className="w-full flex flex-col h-full relative min-h-[300px]">
      <div className="flex items-center gap-2 mb-2 px-2">
        <Activity size={16} className="text-secondary-white" />
        <h3 className="text-sm font-medium text-neutral-400 tracking-wider">AFFECT SPECTRUM</h3>
      </div>
      
      {isEmpty ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-neutral-500 text-sm">Submit a check-in to see your emotional spectrum</p>
        </div>
      ) : (
        <>
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.2, delay: 0.3 }}
            className="w-full h-[200px] mt-2"
          >
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={displayData}>
                <PolarGrid stroke="rgba(255,255,255,0.05)" />
                <PolarAngleAxis 
                  dataKey="subject" 
                  tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 12, fontFamily: "var(--font-sans)" }} 
                />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar
                  name="Emotion"
                  dataKey="value"
                  stroke="#FF6B35"
                  fill="#FF6B35"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(10,10,10,0.8)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff', fontSize: '14px', fontFamily: 'var(--font-sans)', fontWeight: 600 }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Active emotions as tags below the radar */}
          <div className="flex flex-wrap gap-2 px-2 mt-auto">
            {activeEmotions.sort((a, b) => b.intensity - a.intensity).map((em, i) => (
              <motion.span
                key={em.emotion}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 + i * 0.1 }}
                className={`text-xs px-2 py-1 rounded-full border border-solid ${
                  em.intensity >= 60
                    ? "bg-primary-orange/15 border-primary-orange/30 text-primary-orange"
                    : em.intensity >= 30
                    ? "bg-white/5 border-white/15 text-neutral-300"
                    : "bg-white/[0.02] border-white/5 text-neutral-500"
                }`}
              >
                {em.emotion} {em.intensity}%
              </motion.span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
