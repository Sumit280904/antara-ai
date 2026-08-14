import mongoose, { Schema, models } from "mongoose";

const dailyLogSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    energyLevel: {
      type: Number,
      min: 1,
      max: 10,
    },
    reflectionText: {
      type: String,
    },
    journalText: {
      type: String,
    },
    questionnaireData: {
      type: Schema.Types.Mixed,
      default: {},
    },
    wellbeingScore: {
      type: Number,
    },
    extractedTriggers: {
      type: [String],
      default: [],
    },
    affectSpectrum: {
      type: [{
        emotion: String,
        intensity: Number,
      }],
      default: [],
    },
    intelligenceReport: {
      type: String,
    },
    recommendations: {
      type: [{
        title: String,
        action: String,
        type: { type: String }
      }],
      default: [],
    },
    analysisMode: {
      type: {
        pythonML: { type: Boolean, default: false },
        groqLLM: { type: Boolean, default: false },
      },
      default: { pythonML: false, groqLLM: false },
    },
    emotionBreakdown: {
      type: [{
        label: String,
        score: Number,
      }],
      default: [],
    },
    proprietary: {
      type: Schema.Types.Mixed,
      default: {},
    },
    personalizedAnalysis: {
      type: Schema.Types.Mixed,
      default: {},
    },
    crisisDetection: {
      type: Schema.Types.Mixed,
      default: {},
    },
    ongoingRecommendations: {
      type: [{
        title: String,
        action: String,
        type: { type: String },
        why: String,
      }],
      default: [],
    },
    counselingMessage: {
      type: String,
      default: "",
    },
    sentimentAnalysis: {
      type: {
        positive: { type: Number },
        negative: { type: Number },
        neutral: { type: Number },
      },
      default: {},
    },
    triggerClusters: {
      type: Schema.Types.Mixed,
      default: {},
    },
    modelsUsed: {
      type: [String],
      default: [],
    },
    pipelineErrors: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

// Index for efficient queries (NOT unique — allows multiple entries per day)
dailyLogSchema.index({ userId: 1, date: -1 });

const DailyLog = models.DailyLog || mongoose.model("DailyLog", dailyLogSchema);

export default DailyLog;
