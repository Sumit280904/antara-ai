import DeepAnalysisText from "@/components/dashboard/DeepAnalysisText";
import EmotionRadar from "@/components/dashboard/EmotionRadar";
import MoodTrendChart from "@/components/dashboard/MoodTrendChart";
import GlassContainer from "@/components/ui/GlassContainer";

export default function InsightsPage() {
  return (
    <div className="flex flex-col flex-1 w-full max-w-6xl mx-auto min-h-[85vh] animate-in fade-in duration-1000 mt-16 pb-20">
      
      <header className="mb-12">
        <h1 className="text-4xl md:text-5xl font-heading font-bold text-white tracking-tight mb-4">
          Clinical Insights & Analytics
        </h1>
        <p className="text-neutral-400 max-w-3xl leading-relaxed text-lg">
          Macro-level data aggregation designed for comprehensive review. Detect subtle multi-week trends and view system-generated cognitive reports.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full mb-8">
        <GlassContainer className="min-h-[400px]">
          <EmotionRadar />
        </GlassContainer>
        
        <GlassContainer className="flex flex-col justify-end">
          <MoodTrendChart />
        </GlassContainer>
      </div>

      <div className="w-full">
        <GlassContainer>
          <DeepAnalysisText />
        </GlassContainer>
      </div>

    </div>
  );
}
