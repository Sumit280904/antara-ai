"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Loader2, ArrowRight, ChevronLeft, PenLine } from "lucide-react";
import GlassContainer from "@/components/ui/GlassContainer";
import { useRouter } from "next/navigation";

interface CheckinOption {
  label: string;
  emoji: string;
  value: string;
}

interface CheckinStep {
  key: string;
  emoji: string;
  title: string;
  subtitle?: string;
  options?: CheckinOption[];
  type: "select" | "text" | "journal";
}

const CHECKIN_STEPS: CheckinStep[] = [
  {
    key: "mood",
    emoji: "😊",
    title: "How are you feeling right now?",
    subtitle: "Be honest, no judgement here",
    type: "select",
    options: [
      { label: "Great", emoji: "😊", value: "Great" },
      { label: "Good", emoji: "🙂", value: "Good" },
      { label: "Okay", emoji: "😐", value: "Okay" },
      { label: "Low", emoji: "😟", value: "Low" },
      { label: "Struggling", emoji: "😢", value: "Struggling" },
    ],
  },
  {
    key: "energy",
    emoji: "⚡",
    title: "What's your energy level?",
    type: "select",
    options: [
      { label: "Full", emoji: "🔋", value: "Full" },
      { label: "Good", emoji: "🔋", value: "Good" },
      { label: "Low", emoji: "🪫", value: "Low" },
      { label: "Drained", emoji: "🪫", value: "Drained" },
    ],
  },
  {
    key: "sleep",
    emoji: "😴",
    title: "How did you sleep last night?",
    type: "select",
    options: [
      { label: "Great", emoji: "😴", value: "Great" },
      { label: "Good", emoji: "🙂", value: "Good" },
      { label: "Poor", emoji: "😕", value: "Poor" },
      { label: "Terrible", emoji: "😩", value: "Terrible" },
    ],
  },
  {
    key: "stress",
    emoji: "😰",
    title: "How stressed are you right now?",
    type: "select",
    options: [
      { label: "Not at all", emoji: "😌", value: "Not at all" },
      { label: "A little", emoji: "🤔", value: "A little" },
      { label: "Quite a bit", emoji: "😣", value: "Quite a bit" },
      { label: "Very stressed", emoji: "🤯", value: "Very stressed" },
    ],
  },
  {
    key: "focus",
    emoji: "🎯",
    title: "How's your focus today?",
    type: "select",
    options: [
      { label: "Sharp", emoji: "🔥", value: "Sharp" },
      { label: "Normal", emoji: "👌", value: "Normal" },
      { label: "Distracted", emoji: "🌀", value: "Distracted" },
      { label: "Can't focus", emoji: "😵‍💫", value: "Can't focus" },
    ],
  },
  {
    key: "social",
    emoji: "👥",
    title: "Did you connect with someone today?",
    type: "select",
    options: [
      { label: "Yes, felt good", emoji: "💚", value: "Yes, felt good" },
      { label: "Yes, but draining", emoji: "😮‍💨", value: "Yes, but draining" },
      { label: "No, wanted to", emoji: "😔", value: "No, wanted to" },
      { label: "No, preferred alone", emoji: "🧘", value: "No, preferred alone" },
    ],
  },
  {
    key: "journal",
    emoji: "📝",
    title: "Write about your day",
    subtitle: "This is the core input for your ML analysis — the more you write, the smarter the insights",
    type: "journal",
  },
];

// Maps string answers to numeric values for the ML backend
const ENERGY_MAP: Record<string, number> = { Full: 10, Good: 7, Low: 4, Drained: 1 };
const SLEEP_MAP: Record<string, number> = { Great: 9, Good: 7, Poor: 4, Terrible: 1 };
const STRESS_MAP: Record<string, number> = { "Not at all": 1, "A little": 3, "Quite a bit": 6, "Very stressed": 9 };
const SOCIAL_MAP: Record<string, number> = { "Yes, felt good": 1, "Yes, but draining": 1, "No, wanted to": 0, "No, preferred alone": 0 };
const MOOD_MAP: Record<string, number> = { Great: 9, Good: 7, Okay: 5, Low: 3, Struggling: 1 };

export default function DailyCheckinModal() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [journalText, setJournalText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{ score?: number; risk?: string } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const advanceTimer = useRef<NodeJS.Timeout | null>(null);

  const totalSteps = CHECKIN_STEPS.length;
  const step = CHECKIN_STEPS[currentStep];

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch("/api/daily");
        if (res.ok) {
          const data = await res.json();
          if (data.needsCheckin) {
            setIsOpen(true);
          }
        }
      } catch (err) {
        console.error("Failed to fetch daily status");
      } finally {
        setIsLoading(false);
      }
    };
    checkStatus();
  }, []);

  const handleSelect = (value: string) => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    setSelections((prev) => ({ ...prev, [step.key]: value }));
    advanceTimer.current = setTimeout(() => {
      if (currentStep < totalSteps - 1) {
        setCurrentStep((s) => s + 1);
      }
    }, 400);
  };

  const goBack = () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const energyValue = ENERGY_MAP[selections.energy] || 5;

      const res = await fetch("/api/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          energyLevel: energyValue,
          reflectionText: journalText,
          journalText: journalText,
          questionnaireData: {
            mood: selections.mood,
            energy: selections.energy,
            sleep: selections.sleep,
            stress: selections.stress,
            focus: selections.focus,
            social: selections.social,
            mood_numeric: MOOD_MAP[selections.mood] ?? 5,
            sleep_numeric: SLEEP_MAP[selections.sleep] ?? 5,
            stress_numeric: STRESS_MAP[selections.stress] ?? 5,
            social_numeric: SOCIAL_MAP[selections.social] ?? 0,
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSubmitResult({ score: data.score, risk: data.risk });
        setTimeout(() => {
          setIsOpen(false);
          router.refresh();
        }, 2500);
      } else if (res.status === 503) {
        const data = await res.json().catch(() => ({}));
        setSubmitError(data.error || "Python ML Engine is offline. Start the server first.");
      } else {
        setSubmitError("Analysis failed. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setSubmitError("Network error. Check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading || !isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 overflow-hidden">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsOpen(false)}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-lg z-10"
        >
          <GlassContainer className="p-8 border border-primary-orange/20 shadow-2xl shadow-primary-orange/10 !bg-neutral-950/90 overflow-hidden">
            {/* Close */}
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-neutral-500 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X size={16} />
            </button>

            {/* Header */}
            <div className="flex items-center gap-2 text-primary-orange mb-4">
              <Sparkles size={18} />
              <span className="text-sm font-semibold tracking-wider uppercase">Daily Check-in</span>
            </div>

            {/* Progress Dots + Back */}
            <div className="flex items-center gap-3 mb-6">
              {currentStep > 0 ? (
                <button
                  onClick={goBack}
                  className="p-1 rounded-full text-neutral-500 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
              ) : (
                <div className="w-[24px]" />
              )}

              <div className="flex items-center gap-1.5 flex-1 justify-center">
                {Array.from({ length: totalSteps }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === currentStep
                        ? "w-4 bg-primary-orange"
                        : i < currentStep
                        ? "w-1.5 bg-primary-orange/50"
                        : "w-1.5 bg-white/10"
                    }`}
                  />
                ))}
              </div>

              <span className="text-xs text-neutral-500 w-[24px] text-right">
                {currentStep + 1}/{totalSteps}
              </span>
            </div>

            {/* Step Content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`checkin-${currentStep}`}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="flex flex-col gap-5"
              >
                {/* Emoji + Title */}
                <div className="text-center">
                  <div className="text-4xl mb-3">{step.emoji}</div>
                  <h2 className="text-xl font-heading font-bold text-white">{step.title}</h2>
                  {step.subtitle && (
                    <p className="text-neutral-500 text-sm mt-1">{step.subtitle}</p>
                  )}
                </div>

                {/* Select Options */}
                {step.type === "select" && step.options && (
                  <div className="grid grid-cols-2 gap-3">
                    {step.options.map((opt) => {
                      const isSelected = selections[step.key] === opt.value;
                      return (
                        <button
                          key={opt.value}
                          onClick={() => handleSelect(opt.value)}
                          className={`flex flex-col items-center gap-1.5 p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                            isSelected
                              ? "border-primary-orange/50 bg-primary-orange/10 text-white shadow-[0_0_15px_rgba(255,107,53,0.15)]"
                              : "border-white/5 bg-black/40 text-neutral-300 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          <span className="text-2xl">{opt.emoji}</span>
                          <span className="text-sm font-medium">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Journal Entry — primary input for ML */}
                {step.type === "journal" && (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-2 px-1">
                      <PenLine size={14} className="text-primary-orange/60" />
                      <span className="text-xs text-neutral-500 tracking-wide">YOUR JOURNAL ENTRY POWERS THE ML ANALYSIS</span>
                    </div>

                    <textarea
                      value={journalText}
                      onChange={(e) => setJournalText(e.target.value)}
                      placeholder="What happened today? What's on your mind? Talk about your feelings, events, people, anything..."
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-neutral-600 focus:outline-none focus:border-primary-orange transition-all resize-none min-h-[140px] text-sm leading-relaxed"
                      autoFocus
                    />

                    {journalText.length > 0 && (
                      <p className="text-xs text-neutral-500 px-1">
                        ✨ {journalText.split(/\s+/).length} words — {journalText.split(/\s+/).length >= 15 ? "great amount for deep analysis" : "more detail = richer insights"}
                      </p>
                    )}

                    {/* Error from Python ML being offline */}
                    {submitError && (
                      <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
                        <p className="font-bold mb-1">⚠ ML Engine Offline</p>
                        <p className="text-red-400/80 text-xs">{submitError}</p>
                      </div>
                    )}

                    {/* Success result from ML pipeline */}
                    {submitResult && (
                      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3 text-emerald-400 text-sm">
                        <p className="font-bold mb-1">✓ ML Analysis Complete</p>
                        <p className="text-emerald-400/80 text-xs">
                          Score: {submitResult.score}/10 | Risk: {submitResult.risk || "Stable"}
                        </p>
                      </div>
                    )}

                    <button
                      onClick={handleSubmit}
                      disabled={isSubmitting || !!submitResult}
                      className="w-full bg-white text-black px-6 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary-orange hover:text-white transition-all disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="animate-spin w-5 h-5" /> Running ML Pipeline...
                        </>
                      ) : submitResult ? (
                        <>✓ Dashboard Updated</>
                      ) : (
                        <>
                          Analyze & Submit <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </GlassContainer>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
