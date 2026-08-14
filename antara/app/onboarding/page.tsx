"use client";

import { useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Loader2, CheckCircle2, ChevronLeft, Check } from "lucide-react";
import GlassContainer from "@/components/ui/GlassContainer";

interface OnboardingQuestion {
  key: string;
  emoji: string;
  title: string;
  options: string[];
  multiSelect?: boolean;
}

const ONBOARDING_QUESTIONS: OnboardingQuestion[] = [
  {
    key: "sleepHours",
    emoji: "🧠",
    title: "How many hours do you sleep daily?",
    options: ["Less than 5", "5-6", "7-8", "More than 8"],
  },
  {
    key: "routine",
    emoji: "📋",
    title: "How would you describe your daily routine?",
    options: ["Regular", "Somewhat irregular", "Completely irregular"],
  },
  {
    key: "stressSource",
    emoji: "😰",
    title: "What causes you the most stress?",
    options: ["Academic (exams, assignments)", "Work / Internship", "Personal life", "Social pressure"],
  },
  {
    key: "stressFrequency",
    emoji: "📊",
    title: "How often do you feel stressed?",
    options: ["Rarely", "Sometimes", "Often", "Almost every day"],
  },
  {
    key: "copingActivities",
    emoji: "🎯",
    title: "What helps you feel better?",
    options: ["Listening to music 🎵", "Watching movies 🎬", "Talking to friends 👥", "Playing games 🎮", "Exercising 🏃"],
    multiSelect: true,
  },
  {
    key: "socialSupport",
    emoji: "💬",
    title: "Do you usually talk to someone when you feel stressed?",
    options: ["Yes", "No", "Sometimes"],
  },
  {
    key: "stressTime",
    emoji: "🕐",
    title: "When do you usually feel most low or stressed?",
    options: ["Morning", "Afternoon", "Evening", "Night"],
  },
];

function deriveGoalsFromStress(stressSource: string): string[] {
  const mapping: Record<string, string[]> = {
    "Academic (exams, assignments)": ["Academic/School Stress"],
    "Work / Internship": ["Career & Work Pressure"],
    "Personal life": ["Relationship Friction", "General Anxiety"],
    "Social pressure": ["General Anxiety"],
  };
  return mapping[stressSource] || ["General Anxiety"];
}

export default function OnboardingPage() {
  const { update } = useSession();
  const router = useRouter();

  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const advanceTimer = useRef<NodeJS.Timeout | null>(null);

  const totalSteps = ONBOARDING_QUESTIONS.length;
  const question = ONBOARDING_QUESTIONS[currentStep];
  const isLastStep = currentStep === totalSteps - 1;
  const isFinishing = currentStep >= totalSteps;

  const handleSingleSelect = (option: string) => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    setAnswers((prev) => ({ ...prev, [question.key]: option }));
    advanceTimer.current = setTimeout(() => {
      if (isLastStep) {
        finishOnboarding({ ...answers, [question.key]: option });
      } else {
        setCurrentStep((s) => s + 1);
      }
    }, 400);
  };

  const handleMultiToggle = (option: string) => {
    setAnswers((prev) => {
      const current = (prev[question.key] as string[]) || [];
      if (current.includes(option)) {
        return { ...prev, [question.key]: current.filter((o) => o !== option) };
      }
      return { ...prev, [question.key]: [...current, option] };
    });
  };

  const finishOnboarding = async (finalAnswers?: Record<string, string | string[]>) => {
    const data = finalAnswers || answers;
    setCurrentStep(totalSteps);
    setIsSubmitting(true);

    const stressSource = data.stressSource as string;
    const goals = deriveGoalsFromStress(stressSource);

    try {
      const res = await fetch("/api/user/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goals,
          answers: {
            sleepHours: data.sleepHours,
            routine: data.routine,
            stressSource: data.stressSource,
            stressFrequency: data.stressFrequency,
            copingActivities: data.copingActivities,
            socialSupport: data.socialSupport,
            stressTime: data.stressTime,
          },
        }),
      });

      if (res.ok) {
        await update({ onboardingCompleted: true });
        // Full page reload so middleware picks up the updated JWT cookie
        window.location.href = "/dashboard";
      } else {
        console.error("Onboard API returned:", res.status);
        setIsSubmitting(false);
        setCurrentStep(totalSteps - 1);
      }
    } catch (err) {
      console.error("Onboarding error:", err);
      setIsSubmitting(false);
      setCurrentStep(totalSteps - 1);
    }
  };

  const goBack = () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  };

  const selectedValue = answers[question?.key];
  const multiSelected = (Array.isArray(selectedValue) ? selectedValue : []) as string[];

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-[85vh] py-12 px-4 relative z-20">
      <GlassContainer className="max-w-2xl w-full p-8 md:p-12 min-h-[500px] flex flex-col items-center justify-center relative overflow-hidden bg-neutral-950/80 border-white/5">
        <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto">
          <AnimatePresence mode="wait">
            {/* QUESTION STEPS */}
            {!isFinishing && (
              <motion.div
                key={`step-${currentStep}`}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="flex flex-col gap-6 w-full"
              >
                {/* Progress Dots + Back */}
                <div className="flex items-center gap-3 w-full">
                  {currentStep > 0 ? (
                    <button
                      onClick={goBack}
                      className="p-1.5 rounded-full text-neutral-500 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <ChevronLeft size={18} />
                    </button>
                  ) : (
                    <div className="w-[30px]" />
                  )}

                  <div className="flex items-center gap-2 flex-1 justify-center">
                    {Array.from({ length: totalSteps }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          i === currentStep
                            ? "w-6 bg-primary-orange"
                            : i < currentStep
                            ? "w-2 bg-primary-orange/50"
                            : "w-2 bg-white/10"
                        }`}
                      />
                    ))}
                  </div>

                  <span className="text-xs text-neutral-500 w-[30px] text-right">
                    {currentStep + 1}/{totalSteps}
                  </span>
                </div>

                {/* Emoji + Title */}
                <div className="text-center mt-4">
                  <div className="text-5xl mb-4">{question.emoji}</div>
                  <h2 className="text-2xl font-heading font-bold text-white leading-relaxed">
                    {question.title}
                  </h2>
                </div>

                {/* Options */}
                <div className="flex flex-col gap-3 w-full mt-2">
                  {question.options.map((option) => {
                    const isSelected = question.multiSelect
                      ? multiSelected.includes(option)
                      : selectedValue === option;

                    return (
                      <button
                        key={option}
                        onClick={() =>
                          question.multiSelect
                            ? handleMultiToggle(option)
                            : handleSingleSelect(option)
                        }
                        className={`px-6 py-4 rounded-xl border text-left font-medium transition-all duration-200 flex items-center justify-between ${
                          isSelected
                            ? "border-primary-orange/50 bg-primary-orange/10 text-white shadow-[0_0_15px_rgba(255,107,53,0.15)]"
                            : "border-white/5 bg-black/40 text-neutral-300 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span>{option}</span>
                        {question.multiSelect && isSelected && (
                          <Check size={18} className="text-primary-orange" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Continue button for multi-select */}
                {question.multiSelect && (
                  <div className="flex justify-end mt-2">
                    <button
                      onClick={() => {
                        if (isLastStep) {
                          finishOnboarding();
                        } else {
                          setCurrentStep((s) => s + 1);
                        }
                      }}
                      disabled={multiSelected.length === 0}
                      className="bg-white text-black px-8 py-3 rounded-full font-semibold flex items-center gap-2 hover:bg-primary-orange hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      {isLastStep ? "Finish" : "Continue"} <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {/* SUBMITTING STATE */}
            {isFinishing && (
              <motion.div
                key="step-finishing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center gap-6 py-12"
              >
                <div className="w-16 h-16 rounded-full bg-primary-orange/20 flex items-center justify-center text-primary-orange">
                  {isSubmitting ? (
                    <Loader2 className="animate-spin" size={32} />
                  ) : (
                    <CheckCircle2 size={32} />
                  )}
                </div>
                <div className="text-center">
                  <h3 className="text-xl font-heading font-medium text-white mb-2">
                    Setting up your profile...
                  </h3>
                  <p className="text-neutral-400 text-sm">
                    We're personalizing your experience
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </GlassContainer>
    </div>
  );
}
