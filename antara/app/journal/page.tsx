import JournalInput from "@/components/dashboard/JournalInput";
import DetailedTimeline from "@/components/dashboard/DetailedTimeline";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectToDatabase from "@/lib/mongodb";
import DailyLog from "@/models/DailyLog";

export default async function JournalPage() {
  const session = await getServerSession(authOptions);
  let historyLogs: any[] = [];
  
  if (session && session.user) {
    const userId = (session.user as any).id;
    await connectToDatabase();
    historyLogs = await DailyLog.find({ userId }).sort({ date: -1 }).limit(10).lean();
  }
  return (
    <div className="flex flex-col flex-1 w-full max-w-4xl mx-auto items-center min-h-[85vh] animate-in fade-in duration-1000 mt-20 pb-20">
      
      <div className="w-full text-center space-y-4 mb-12">
        <h1 className="text-4xl md:text-5xl font-heading font-bold text-white tracking-tight">
          Mental Sandbox
        </h1>
        <p className="text-neutral-400 text-lg max-w-2xl mx-auto">
          Write without filters. Our semantic engine will automatically detect sentiment and underlying drivers for your deep analytics.
        </p>
      </div>

      {/* Main Focus Input */}
      <div className="w-full mb-16 shadow-2xl shadow-primary-orange/5 rounded-3xl">
        <JournalInput />
      </div>

      {/* Mini History for context */}
      <div className="w-full border-t border-white/5 pt-12">
        <h3 className="text-xl font-heading font-bold text-white mb-6">Recent Cognitive Footprints</h3>
        <DetailedTimeline logs={historyLogs} />
      </div>

    </div>
  );
}
