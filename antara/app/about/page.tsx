import GlassContainer from "@/components/ui/GlassContainer";

export default function AboutPage() {
  return (
    <div className="flex flex-col flex-1 w-full max-w-4xl mx-auto items-center min-h-[85vh] text-center animate-in fade-in duration-1000 mt-28">
      <h1 className="text-4xl md:text-6xl font-heading font-bold text-white tracking-tight mb-8">
        The Vision Behind <span className="text-primary-orange">Antara</span>
      </h1>
      
      <div className="w-full text-left flex flex-col gap-8">
        <GlassContainer className="p-8 md:p-10 text-neutral-300 leading-relaxed font-sans text-lg">
          <p className="mb-6">
            <strong className="text-white">Mental wellness is not just about logging how you feel.</strong> Traditional mood-tracking applications ask you to pick a smiley face or a sad face at the end of the day. They treat emotions as isolated data points, completely ignoring the complex human context surrounding them.
          </p>
          <p className="mb-6">
            Antara was built precisely to bridge that gap. We believe that to truly understand your mental well-being, a system needs to identify the strings connecting your stressors, habits, and physiological outputs.
          </p>
          <p>
            By combining raw, open-ended journal entries with advanced NLP (Natural Language Processing) analysis, Antara transforms from a simple diary into an active <strong>behavioral intelligence partner</strong>. It sees when the word "exams" consistently drops your wellbeing score 12 hours later, and intervenes proactively.
          </p>
        </GlassContainer>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl p-6 border-white/5">
            <h3 className="text-xl font-heading font-semibold text-white mb-2">Privacy First</h3>
            <p className="text-neutral-400 text-sm leading-relaxed">
              We mask sensitive entries and prioritize your data privacy, ensuring only structured insights are generated so you control your narrative entirely.
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-6 border-white/5">
            <h3 className="text-xl font-heading font-semibold text-white mb-2">Professional Sync</h3>
            <p className="text-neutral-400 text-sm leading-relaxed">
              Our reporting logic is designed to be directly exportable for therapists and counselors, transforming weeks of emotional ambiguity into structured medical context.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
