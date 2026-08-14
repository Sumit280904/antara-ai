"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp } from "lucide-react";

export default function ChatbotPage() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: "ai",
      content: "Hey. I noticed from your journal earlier that academic stress is really weighing on you today. Do you want to talk about it for a minute?"
    }
  ]);
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (!input.trim()) return;
    
    // Add user message
    const newMessages = [
      ...messages,
      { id: Date.now(), role: "user", content: input }
    ];
    setMessages(newMessages);
    setInput("");

    // Simulate natural conversational response
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "ai",
          content: "I completely understand. When pressure piles up like that, the fatigue just clouds everything else. Let's take a deep breath. What's the absolute hardest thing you have to do tomorrow?"
        }
      ]);
    }, 1500);
  };

  return (
    <div className="flex flex-col flex-1 w-full max-w-2xl mx-auto h-[85vh] animate-in fade-in duration-700 mt-12 relative pb-20">
      
      {/* Header - Completely Minimal, No "System/Robot" terms */}
      <div className="flex flex-col items-center mb-10 pt-10">
        <div className="w-16 h-16 rounded-full bg-neutral-900 border border-white/5 flex items-center justify-center mb-4 overflow-hidden relative">
          {/* Subtle human-like abstract avatar profile instead of a robot icon */}
          <div className="absolute inset-0 bg-gradient-to-t from-primary-orange/20 to-transparent opacity-50" />
          <span className="text-xl font-heading font-light text-white tracking-widest relative z-10">
            AN
          </span>
        </div>
        <h1 className="text-xl font-sans font-medium text-white tracking-tight">Antara</h1>
        <p className="text-sm text-neutral-500 font-light mt-1">
          Always here to listen.
        </p>
      </div>

      {/* Chat Area - Natural text flow, no rigid borders or glass boxes */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-8 px-4 custom-scrollbar pb-6 relative z-10">
        {messages.map((msg) => {
          const isAI = msg.role === "ai";
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex flex-col max-w-[85%] ${isAI ? "self-start" : "self-end items-end"}`}
            >
              <div className={`px-5 py-3.5 text-[15px] leading-relaxed font-sans shadow-sm tracking-wide
                ${isAI 
                  ? "bg-transparent text-neutral-300" // AI feels like natural conversational text 
                  : "bg-white text-black rounded-3xl rounded-br-md font-medium" // User is highly distinct and tactile
                }`}
              >
                {msg.content}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Input Area - Subtle, seamless, like iMessage or a journal */}
      <div className="sticky bottom-0 w-full pt-4 pb-4 px-4 bg-gradient-to-t from-[#050505] via-[#050505] to-transparent z-20">
        <div className="relative flex items-end bg-[#111111] border border-white/10 rounded-3xl overflow-hidden focus-within:border-white/30 transition-colors shadow-2xl">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type your reply..."
            rows={1}
            className="w-full bg-transparent border-none outline-none resize-none px-5 py-4 text-white placeholder:text-neutral-600 font-sans text-base max-h-32"
          />
          <div className="pr-3 pb-3">
            <button 
              onClick={handleSend}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                input.trim() ? "bg-white text-black scale-100" : "bg-white/10 text-neutral-600 scale-95"
              }`}
            >
              <ArrowUp size={16} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
