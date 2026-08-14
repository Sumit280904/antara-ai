"use client";

import { motion } from "framer-motion";
import { Download, ShieldAlert, Loader2 } from "lucide-react";
import { useState } from "react";

interface ReportData {
  userName?: string;
  overallScore: number;
  currentScore?: number;
  trend: string;
  latestLog: Record<string, any> | null;
  historyLogs: Record<string, any>[];
}

export default function ActionHeader({ reportData }: { reportData: ReportData }) {
  const [generating, setGenerating] = useState(false);

  const generateReport = () => {
    setGenerating(true);

    const { userName, overallScore, currentScore, trend, latestLog, historyLogs } = reportData;
    const now = new Date();
    const dateStr = now.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    // Extract data
    const score = currentScore ?? overallScore;
    const scoreLabel = score >= 80 ? "Thriving" : score >= 60 ? "Good" : score >= 40 ? "Moderate" : score >= 20 ? "Concerning" : "Critical";
    const scoreColor = score >= 60 ? "#34D399" : score >= 40 ? "#FBBF24" : "#EF4444";

    const emotions = (latestLog?.affectSpectrum || []).slice(0, 8);
    const triggers = latestLog?.extractedTriggers || [];
    const emotionBreakdown = latestLog?.emotionBreakdown || [];
    const recommendations = latestLog?.recommendations || [];
    const ongoingRecs = latestLog?.ongoingRecommendations || [];
    const intelligence = latestLog?.intelligenceReport || "";
    const counseling = latestLog?.counselingMessage || "";
    const crisis = latestLog?.crisisDetection || {};
    const personalized = latestLog?.personalizedAnalysis || {};
    const proprietary = latestLog?.proprietary || {};

    // Trend data for mini table
    const trendData = historyLogs.slice(0, 7).reverse().map(l => ({
      date: new Date(l.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      score: Math.round((l.wellbeingScore || 5) * 10),
    }));

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Antara Wellbeing Report — ${dateStr}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700&display=swap');
    
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    :root {
      --orange: #FF6B35;
      --bg: #0a0a0a;
      --card: #111111;
      --border: #1a1a1a;
      --text: #e5e5e5;
      --muted: #737373;
    }
    
    body {
      font-family: 'Inter', sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
      padding: 0;
    }
    
    @media print {
      body { background: white; color: #1a1a1a; }
      .page { box-shadow: none; border: none; }
      .card { background: #f9f9f9; border-color: #e5e5e5; }
      .no-print { display: none !important; }
      .score-ring { border-color: ${scoreColor} !important; }
      h1, h2, h3 { color: #111; }
      .muted { color: #666; }
    }
    
    .page {
      max-width: 800px;
      margin: 0 auto;
      padding: 48px;
    }
    
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid var(--border);
      padding-bottom: 24px;
      margin-bottom: 32px;
    }
    
    .logo { font-family: 'Outfit', sans-serif; font-size: 28px; font-weight: 700; color: var(--orange); }
    .subtitle { font-size: 13px; color: var(--muted); margin-top: 4px; }
    .date-block { text-align: right; font-size: 13px; color: var(--muted); }
    
    h2 {
      font-family: 'Outfit', sans-serif;
      font-size: 16px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--orange);
      margin-bottom: 16px;
      margin-top: 36px;
    }
    
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 16px;
    }
    
    .score-section {
      display: flex;
      align-items: center;
      gap: 32px;
    }
    
    .score-ring {
      width: 100px;
      height: 100px;
      border-radius: 50%;
      border: 4px solid ${scoreColor};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    
    .score-num { font-family: 'Outfit', sans-serif; font-size: 32px; font-weight: 700; }
    .score-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); }
    
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    
    .meta-item { font-size: 13px; }
    .meta-item .label { color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
    .meta-item .value { font-weight: 600; margin-top: 2px; }
    
    .affect-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    
    .affect-tag {
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 500;
      background: rgba(255, 107, 53, 0.1);
      border: 1px solid rgba(255, 107, 53, 0.2);
    }
    
    .trigger-tag {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 16px;
      font-size: 12px;
      background: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.1);
      margin: 3px;
    }
    
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; font-weight: 600; padding: 8px 12px; border-bottom: 1px solid var(--border); font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); }
    td { padding: 8px 12px; border-bottom: 1px solid rgba(255,255,255,0.03); }
    
    .rec-item { padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.05); }
    .rec-item:last-child { border-bottom: none; }
    .rec-title { font-weight: 600; font-size: 14px; }
    .rec-action { font-size: 13px; color: var(--muted); margin-top: 2px; }
    .rec-why { font-size: 12px; color: var(--orange); margin-top: 4px; font-style: italic; }
    
    .intelligence-text { font-size: 14px; line-height: 1.8; white-space: pre-wrap; }
    
    .footer {
      margin-top: 48px;
      padding-top: 24px;
      border-top: 1px solid var(--border);
      font-size: 11px;
      color: var(--muted);
      text-align: center;
    }

    .print-btn {
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 24px;
      background: var(--orange);
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      font-family: 'Inter', sans-serif;
      z-index: 100;
    }
    .print-btn:hover { opacity: 0.9; }
  </style>
</head>
<body>
  <button class="print-btn no-print" onclick="window.print()">⬇ Save as PDF</button>
  
  <div class="page">
    <div class="header">
      <div>
        <div class="logo">ANTARA</div>
        <div class="subtitle">Mental Wellness Intelligence Report</div>
      </div>
      <div class="date-block">
        <div><strong>${dateStr}</strong></div>
        <div>Generated at ${timeStr}</div>
        ${userName ? `<div style="margin-top:8px">Prepared for <strong>${userName}</strong></div>` : ""}
      </div>
    </div>

    <!-- Score Overview -->
    <h2>Wellbeing Overview</h2>
    <div class="card">
      <div class="score-section">
        <div class="score-ring">
          <div class="score-num" style="color:${scoreColor}">${score}</div>
          <div class="score-label">${scoreLabel}</div>
        </div>
        <div class="meta-grid" style="flex:1">
          <div class="meta-item">
            <div class="label">Overall Score</div>
            <div class="value">${overallScore}/100</div>
          </div>
          <div class="meta-item">
            <div class="label">Trend</div>
            <div class="value">${trend.charAt(0).toUpperCase() + trend.slice(1)}</div>
          </div>
          <div class="meta-item">
            <div class="label">Risk Level</div>
            <div class="value">${crisis.crisis_level || proprietary.riskLabel || "Stable"}</div>
          </div>
          <div class="meta-item">
            <div class="label">Total Entries</div>
            <div class="value">${historyLogs.length} logs</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Score Trend -->
    ${trendData.length > 1 ? `
    <h2>Score History (Last 7 Days)</h2>
    <div class="card">
      <table>
        <thead><tr><th>Date</th><th>Score</th><th>Visual</th></tr></thead>
        <tbody>
          ${trendData.map(d => `
            <tr>
              <td>${d.date}</td>
              <td><strong>${d.score}/100</strong></td>
              <td>
                <div style="width:${d.score}%;height:8px;border-radius:4px;background:${d.score >= 60 ? '#34D399' : d.score >= 40 ? '#FBBF24' : '#EF4444'};max-width:200px"></div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>` : ""}

    <!-- Affect Spectrum -->
    ${emotions.length > 0 ? `
    <h2>Emotional Affect Spectrum</h2>
    <div class="card">
      <div class="affect-grid">
        ${emotions.map((e: any) => `<span class="affect-tag">${e.emotion}: ${e.intensity}%</span>`).join("")}
      </div>
    </div>` : ""}

    <!-- Emotion Breakdown -->
    ${emotionBreakdown.length > 0 ? `
    <h2>Emotion Breakdown (ML Model)</h2>
    <div class="card">
      <table>
        <thead><tr><th>Emotion</th><th>Confidence</th><th>Intensity</th></tr></thead>
        <tbody>
          ${emotionBreakdown.slice(0, 10).map((e: any) => `
            <tr>
              <td>${e.label}</td>
              <td>${(e.score * 100).toFixed(1)}%</td>
              <td><div style="width:${e.score * 100}%;height:6px;border-radius:3px;background:var(--orange);max-width:150px"></div></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>` : ""}

    <!-- Context Triggers -->
    ${triggers.length > 0 ? `
    <h2>Detected Context Triggers</h2>
    <div class="card">
      ${triggers.map((t: string) => `<span class="trigger-tag">${t}</span>`).join("")}
    </div>` : ""}

    <!-- Intelligence Report -->
    ${intelligence ? `
    <h2>AI Intelligence Report</h2>
    <div class="card">
      <div class="intelligence-text">${intelligence}</div>
    </div>` : ""}

    <!-- Personalized Analysis -->
    ${personalized.narrative ? `
    <h2>Personalized Analysis</h2>
    <div class="card">
      <div class="intelligence-text">${personalized.narrative}</div>
      ${personalized.severity_score ? `<div style="margin-top:12px;font-size:12px;color:var(--muted)">Severity Score: ${personalized.severity_score}/10</div>` : ""}
    </div>` : ""}

    <!-- Recommendations -->
    ${recommendations.length > 0 ? `
    <h2>Recommendations</h2>
    <div class="card">
      ${recommendations.map((r: any) => `
        <div class="rec-item">
          <div class="rec-title">${r.title || "Recommendation"}</div>
          <div class="rec-action">${r.action || ""}</div>
          ${r.why ? `<div class="rec-why">"${r.why}"</div>` : ""}
        </div>
      `).join("")}
    </div>` : ""}

    <!-- Ongoing Recommendations -->
    ${ongoingRecs.length > 0 ? `
    <h2>Ongoing Practice Recommendations</h2>
    <div class="card">
      ${ongoingRecs.map((r: any) => `
        <div class="rec-item">
          <div class="rec-title">${r.title || "Practice"}</div>
          <div class="rec-action">${r.action || ""}</div>
        </div>
      `).join("")}
    </div>` : ""}

    <!-- Counseling Message -->
    ${counseling ? `
    <h2>Counseling Note</h2>
    <div class="card" style="border-left:3px solid var(--orange)">
      <div class="intelligence-text">${counseling}</div>
    </div>` : ""}

    <div class="footer">
      <p><strong>ANTARA</strong> — Mental Wellness Intelligence Platform</p>
      <p>This report was generated by ML-driven analysis and is intended for informational purposes only.</p>
      <p>It does not constitute medical advice. Consult a qualified professional for clinical decisions.</p>
      <p style="margin-top:8px">Report ID: ${Date.now()} · Confidential</p>
    </div>
  </div>
</body>
</html>`;

    // Open in new tab
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const newTab = window.open(url, "_blank");
    
    // Auto-trigger print after load
    if (newTab) {
      newTab.onload = () => {
        setTimeout(() => newTab.print(), 500);
      };
    }

    setTimeout(() => {
      setGenerating(false);
      URL.revokeObjectURL(url);
    }, 2000);
  };

  const [showSOS, setShowSOS] = useState(false);

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-3 w-full justify-end items-end sm:items-center">
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={generateReport}
          disabled={generating}
          className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white px-4 py-2 rounded-full text-sm font-medium transition-colors w-full sm:w-auto justify-center disabled:opacity-50"
        >
          {generating ? (
            <Loader2 size={16} className="animate-spin text-neutral-400" />
          ) : (
            <Download size={16} className="text-neutral-400" />
          )}
          <span>{generating ? "Generating..." : "Export Professional Report"}</span>
        </motion.button>
        
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowSOS(true)}
          className="flex items-center gap-2 bg-primary-orange/10 hover:bg-primary-orange/20 border border-primary-orange/30 text-primary-orange px-4 py-2 rounded-full text-sm font-medium transition-colors w-full sm:w-auto justify-center"
        >
          <ShieldAlert size={16} />
          <span>Emergency SOS</span>
        </motion.button>
      </div>

      {/* Emergency SOS Modal */}
      {showSOS && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center px-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setShowSOS(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", damping: 25 }}
            className="relative z-10 w-full max-w-lg bg-neutral-950/95 border border-red-500/20 rounded-3xl p-8 shadow-2xl shadow-red-500/10 max-h-[85vh] overflow-y-auto"
          >
            {/* Close */}
            <button
              onClick={() => setShowSOS(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-neutral-500 hover:text-white hover:bg-white/10 transition-colors"
            >
              ✕
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
                <ShieldAlert size={20} className="text-red-400" />
              </div>
              <div>
                <h2 className="text-lg font-heading font-bold text-white">You&apos;re Not Alone</h2>
                <p className="text-xs text-neutral-500">Help is available right now</p>
              </div>
            </div>

            {/* Crisis Helplines */}
            <div className="space-y-3 mb-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-red-400">24/7 Crisis Helplines</h3>
              
              {[
                { name: "iCall", number: "9152987821", desc: "Psychosocial helpline by TISS Mumbai" },
                { name: "Vandrevala Foundation", number: "9999666555", desc: "24/7 multilingual mental health support" },
                { name: "AASRA", number: "9820466726", desc: "Crisis intervention and suicide prevention" },
                { name: "Snehi", number: "04424640050", desc: "Emotional support and suicide prevention" },
                { name: "NIMHANS", number: "08046110007", desc: "National mental health helpline" },
              ].map((line) => (
                <a
                  key={line.number}
                  href={`tel:${line.number}`}
                  className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] hover:border-red-500/20 transition-all group"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{line.name}</p>
                    <p className="text-xs text-neutral-500">{line.desc}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono text-red-400 group-hover:text-red-300">{line.number}</span>
                    <span className="text-lg">📞</span>
                  </div>
                </a>
              ))}
            </div>

            {/* Grounding Exercise */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-3">5-4-3-2-1 Grounding Technique</h3>
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-2">
                {[
                  { num: "5", sense: "things you can SEE", emoji: "👁️" },
                  { num: "4", sense: "things you can TOUCH", emoji: "✋" },
                  { num: "3", sense: "things you can HEAR", emoji: "👂" },
                  { num: "2", sense: "things you can SMELL", emoji: "👃" },
                  { num: "1", sense: "thing you can TASTE", emoji: "👅" },
                ].map((item) => (
                  <div key={item.num} className="flex items-center gap-3 text-sm">
                    <span className="w-6 h-6 rounded-full bg-amber-500/10 text-amber-400 text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {item.num}
                    </span>
                    <span className="text-neutral-300">
                      {item.emoji} Name {item.num} {item.sense}
                    </span>
                  </div>
                ))}
                <p className="text-xs text-neutral-500 mt-2 pt-2 border-t border-white/5">
                  This technique helps ground you in the present moment and reduce panic.
                </p>
              </div>
            </div>

            {/* Breathing */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-3">Quick Breathing Exercise</h3>
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                <div className="flex items-center gap-4 text-sm text-neutral-300">
                  <div className="flex flex-col items-center">
                    <span className="text-2xl font-light text-blue-400">4s</span>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-600">Breathe In</span>
                  </div>
                  <div className="text-neutral-700">→</div>
                  <div className="flex flex-col items-center">
                    <span className="text-2xl font-light text-purple-400">7s</span>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-600">Hold</span>
                  </div>
                  <div className="text-neutral-700">→</div>
                  <div className="flex flex-col items-center">
                    <span className="text-2xl font-light text-emerald-400">8s</span>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-600">Breathe Out</span>
                  </div>
                </div>
                <p className="text-xs text-neutral-500 mt-3">
                  Repeat 3-4 times. This activates your parasympathetic nervous system.
                </p>
              </div>
            </div>

            {/* Reminder */}
            <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10">
              <p className="text-sm text-emerald-400/90 leading-relaxed">
                💚 Whatever you&apos;re going through right now is temporary. It&apos;s okay to not be okay. 
                Reaching out for help is a sign of strength, not weakness.
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
}

