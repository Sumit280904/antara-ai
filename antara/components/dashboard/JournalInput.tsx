"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Send, Mic, Sparkles, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function JournalInput() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journalText: text, reflectionText: text, energyLevel: 5 })
      });
      if (res.ok) {
        setText("");
        router.refresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full">
      <motion.div
        animate={{
          boxShadow: isFocused 
            ? "0 0 0 1px rgba(255, 107, 53, 0.3), 0 8px 32px -8px rgba(255, 107, 53, 0.15)" 
            : "0 0 0 1px rgba(255, 255, 255, 0.05), 0 8px 32px 0 rgba(0, 0, 0, 0.3)"
        }}
        className="relative rounded-3xl overflow-hidden glass-panel transition-all duration-300 bg-neutral-900/40"
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="How are you feeling right now? Share your thoughts..."
          className="w-full min-h-[120px] bg-transparent border-none outline-none resize-none p-5 text-white placeholder:text-neutral-500 font-sans text-lg"
        />
        
        <div className="absolute left-5 bottom-4 flex items-center gap-3">
          <motion.div
            animate={{ rotate: isFocused ? 180 : 0 }}
            className="text-neutral-500"
          >
            <Sparkles size={16} />
          </motion.div>
          <span className="text-xs text-neutral-500 font-medium tracking-wide pb-0.5">
            AI CONTEXT ANALYSIS
          </span>
        </div>

        <div className="absolute right-3 bottom-3 flex items-center gap-2">
          <button className="p-2.5 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition-colors">
            <Mic size={18} />
          </button>
          <button 
            disabled={isSubmitting || text.length === 0}
            onClick={handleSubmit}
            className={`p-2.5 rounded-full transition-all duration-300 flex items-center justify-center ${
              text.length > 0
                ? "bg-primary-orange text-white shadow-[0_0_15px_rgba(255,107,53,0.3)]" 
                : "bg-white/10 text-neutral-500 cursor-not-allowed"
            }`}
          >
            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} className={text.length > 0 ? "ml-0.5" : ""} />}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
