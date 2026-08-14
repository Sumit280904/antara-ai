"use client";

import { motion } from "framer-motion";
import { 
  Music, Film, Gamepad2, Users, Dumbbell, Heart, Compass, Sparkles,
  Brain, Phone, Wind, BookOpen, PenLine, TreePine, MessageCircleHeart,
  Coffee, Headphones
} from "lucide-react";

const TYPE_ICONS: Record<string, any> = {
  music: Headphones,
  movie: Film,
  game: Gamepad2,
  social: Users,
  exercise: Dumbbell,
  wellness: Coffee,
  activity: Sparkles,
  media: Film,
  breathing: Wind,
  grounding: TreePine,
  hotline: Phone,
  podcast: Headphones,
  book: BookOpen,
  journaling: PenLine,
  meditation: Brain,
};

const TYPE_COLORS: Record<string, string> = {
  music: "bg-purple-500/20 text-purple-400 border-purple-500/20",
  movie: "bg-blue-500/20 text-blue-400 border-blue-500/20",
  game: "bg-green-500/20 text-green-400 border-green-500/20",
  social: "bg-yellow-500/20 text-yellow-400 border-yellow-500/20",
  exercise: "bg-red-500/20 text-red-400 border-red-500/20",
  wellness: "bg-pink-500/20 text-pink-400 border-pink-500/20",
  activity: "bg-cyan-500/20 text-cyan-400 border-cyan-500/20",
  media: "bg-blue-500/20 text-blue-400 border-blue-500/20",
  breathing: "bg-sky-500/20 text-sky-400 border-sky-500/20",
  grounding: "bg-emerald-500/20 text-emerald-400 border-emerald-500/20",
  hotline: "bg-red-500/20 text-red-400 border-red-500/20",
  podcast: "bg-indigo-500/20 text-indigo-400 border-indigo-500/20",
  book: "bg-amber-500/20 text-amber-400 border-amber-500/20",
  journaling: "bg-violet-500/20 text-violet-400 border-violet-500/20",
  meditation: "bg-teal-500/20 text-teal-400 border-teal-500/20",
};

interface Rec { title: string; action?: string; desc?: string; type: string; why?: string }

interface Props {
  recommendations?: Rec[];
  ongoingRecommendations?: Rec[];
  counselingMessage?: string;
}

function RecCard({ rec, index, delay = 0 }: { rec: Rec; index: number; delay?: number }) {
  const Icon = TYPE_ICONS[rec.type] || Sparkles;
  const colorClass = TYPE_COLORS[rec.type] || "bg-primary-orange/20 text-primary-orange border-primary-orange/20";

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delay + 0.1 * index, duration: 0.5 }}
      whileHover={{ scale: 1.01, y: -2 }}
      className="relative group cursor-pointer overflow-hidden rounded-2xl glass-panel p-4 flex gap-4 items-start border border-white/5 hover:border-white/10 transition-all"
    >
      <div className="absolute inset-0 bg-primary-orange/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className={`relative flex-shrink-0 flex items-center justify-center w-11 h-11 rounded-xl ${colorClass}`}>
        <Icon size={18} className="relative z-10" />
      </div>
      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary-orange">
            {rec.type}
          </span>
        </div>
        <h4 className="text-white font-heading font-medium text-base leading-tight mb-1">{rec.title}</h4>
        <p className="text-neutral-400 text-sm leading-snug">{rec.action || rec.desc}</p>
        {rec.why && (
          <p className="text-neutral-500 text-xs mt-2 italic">↳ {rec.why}</p>
        )}
      </div>
    </motion.div>
  );
}

export default function RecommendationGems({ 
  recommendations = [], 
  ongoingRecommendations = [],
  counselingMessage = ""
}: Props) {
  const hasImmediate = recommendations.length > 0;
  const hasOngoing = ongoingRecommendations.length > 0;
  const isEmpty = !hasImmediate && !hasOngoing && !counselingMessage;

  if (isEmpty) {
    return (
      <div className="w-full flex flex-col gap-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-neutral-400 tracking-wider">CRAFTED FOR YOU</h3>
          <Compass size={16} className="text-primary-orange" />
        </div>
        <p className="text-neutral-500 text-sm">Complete a check-in to get personalized recommendations.</p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Immediate Recommendations */}
      {hasImmediate && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-neutral-400 tracking-wider">RIGHT NOW</h3>
            <span className="text-[10px] text-neutral-500 bg-white/5 px-2 py-0.5 rounded border border-white/10">
              Based on current mood
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recommendations.map((rec, i) => (
              <RecCard key={i} rec={rec} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* Ongoing Recommendations */}
      {hasOngoing && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-neutral-400 tracking-wider">LONG-TERM WELLNESS</h3>
            <span className="text-[10px] text-neutral-500 bg-white/5 px-2 py-0.5 rounded border border-white/10">
              Based on your patterns
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ongoingRecommendations.map((rec, i) => (
              <RecCard key={i} rec={rec} index={i} delay={0.3} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
