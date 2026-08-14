"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

interface Props {
  message?: string;
  userName?: string;
}

export default function CompanionMessage({ message = "", userName }: Props) {
  if (!message) return null;

  const greeting = userName ? userName.split(" ")[0] : "";

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, delay: 0.3 }}
      className="w-full"
    >
      <div className="relative overflow-hidden rounded-2xl border border-primary-orange/15 bg-gradient-to-br from-primary-orange/[0.04] to-transparent p-6 md:p-8">
        {/* Subtle glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary-orange/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        
        <div className="relative">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={16} className="text-primary-orange" />
            <span className="text-xs font-bold tracking-widest uppercase text-primary-orange/80">
              {greeting ? `Hey ${greeting}` : "For you"}
            </span>
          </div>
          
          <p className="text-neutral-200 text-base md:text-lg leading-relaxed font-sans">
            {message}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
