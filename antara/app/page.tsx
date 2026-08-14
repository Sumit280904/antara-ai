import Link from "next/link";
import { Brain, Activity, Compass, ArrowRight } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex flex-col flex-1 w-full max-w-7xl mx-auto min-h-screen animate-in fade-in duration-1000">
      
      {/* Massive Typography Hero - Asymmetric and organic */}
      <div className="flex flex-col md:flex-row items-center w-full mt-32 md:mt-48 mb-32 px-6 md:px-12 relative">
        <div className="absolute top-1/2 left-0 w-[500px] h-[500px] bg-primary-orange/5 blur-[120px] rounded-full pointer-events-none -translate-y-1/2" />
        
        <div className="md:w-2/3 space-y-8 relative z-10">
          <div className="inline-flex items-center gap-3 text-primary-orange font-bold tracking-widest uppercase text-sm mb-2">
            <span className="w-8 h-px bg-primary-orange"></span>
            Beyond Mood Tracking
          </div>
          
          <h1 className="text-6xl md:text-8xl font-heading font-black text-white tracking-tighter leading-[0.9]">
            True<br />
            <span className="block mt-2">Contextual<span className="text-primary-orange">.</span></span>
          </h1>
          
          <p className="text-xl md:text-2xl text-neutral-400 max-w-xl leading-relaxed font-light mt-6">
            Antara is not a diary. It is an ambient intelligence layer that reads between your lines, mapping unseen behavioral triggers to your long-term emotional decay.
          </p>

          <div className="flex items-center gap-6 pt-10">
            <Link href="/signup" className="group flex items-center justify-between gap-6 px-2 py-2 pl-8 bg-neutral-900 border border-white/10 rounded-full hover:border-primary-orange/50 transition-all hover:shadow-[0_0_30px_rgba(255,107,53,0.15)]">
              <span className="font-semibold text-white">Enter the System</span>
              <div className="w-12 h-12 rounded-full bg-primary-orange flex items-center justify-center text-white group-hover:scale-105 transition-transform">
                <ArrowRight size={20} />
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Narrative Pipeline (Replacing standard 3 box grid) */}
      <div className="w-full border-t border-white/5 relative mt-16 px-6 md:px-12 py-32">
        {/* Connection Line */}
        <div className="absolute left-[38px] md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-primary-orange/0 via-primary-orange/20 to-primary-orange/0" />

        {/* Story Section 1 */}
        <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between mb-40 w-full group">
          <div className="hidden md:flex w-5/12 justify-end pr-16 text-right">
             <span className="text-7xl font-sans font-black text-white/5 decoration-slice">01</span>
          </div>
          <div className="absolute left-[20px] md:left-1/2 -ml-3 md:-ml-3 mt-2 md:mt-0 w-6 h-6 rounded-full border border-primary-orange bg-black flex items-center justify-center z-10 transition-transform group-hover:scale-150 group-hover:bg-primary-orange">
             <div className="w-1 h-1 bg-white rounded-full"></div>
          </div>
          <div className="md:w-5/12 pl-16 md:pl-16">
            <Activity className="text-primary-orange mb-6 w-12 h-12" strokeWidth={1} />
            <h3 className="text-3xl font-heading font-bold text-white mb-4">Unstructured Extraction</h3>
            <p className="text-neutral-400 text-lg leading-relaxed">
              No forms. No arbitrary 1-10 scales. You write as you naturally would, and the semantic engine extracts physiological and psychological signatures invisibly.
            </p>
          </div>
        </div>

        {/* Story Section 2 */}
        <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between mb-40 w-full group">
          <div className="md:w-5/12 ml-16 md:ml-0 md:text-right pr-16 md:pr-16 order-2 md:order-1 mt-6 md:mt-0">
            <Brain className="text-white mb-6 w-12 h-12 md:ml-auto" strokeWidth={1} />
            <h3 className="text-3xl font-heading font-bold text-white mb-4">Deep Pattern Sequencing</h3>
            <p className="text-neutral-400 text-lg leading-relaxed">
              It doesn't just read today; it remembers last month. By cross-referencing hundreds of context nodes, it learns the precise combinations of fatigue and events that force decline.
            </p>
          </div>
          <div className="absolute left-[20px] md:left-1/2 -ml-3 md:-ml-3 mt-2 md:mt-0 w-6 h-6 rounded-full border border-white/20 bg-black flex items-center justify-center z-10 transition-transform group-hover:scale-150 group-hover:bg-white/20 group-hover:border-white">
             <div className="w-1 h-1 bg-white/50 rounded-full"></div>
          </div>
          <div className="hidden md:flex w-5/12 pl-16 order-1 md:order-2">
            <span className="text-7xl font-sans font-black text-white/5">02</span>
          </div>
        </div>

        {/* Story Section 3 */}
        <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between w-full group">
          <div className="hidden md:flex w-5/12 justify-end pr-16 text-right">
             <span className="text-7xl font-sans font-black text-white/5 decoration-slice">03</span>
          </div>
          <div className="absolute left-[20px] md:left-1/2 -ml-3 md:-ml-3 mt-2 md:mt-0 w-6 h-6 rounded-full border border-primary-orange bg-black flex items-center justify-center z-10 transition-transform group-hover:scale-150 group-hover:bg-primary-orange">
             <div className="w-1 h-1 bg-white rounded-full"></div>
          </div>
          <div className="md:w-5/12 pl-16 md:pl-16">
            <Compass className="text-primary-orange mb-6 w-12 h-12" strokeWidth={1} />
            <h3 className="text-3xl font-heading font-bold text-white mb-4">Precision Intervention</h3>
            <p className="text-neutral-400 text-lg leading-relaxed">
              When a toxic pattern develops, the system intercedes. Delivering surgical recommendations—from breathwork to specific micro-breaks—exactly when your data proves you need it.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
