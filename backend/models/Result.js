const mongoose = require("mongoose");

const resultSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  targetRole: { type: String, required: true, trim: true },
  score: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  percentage: { type: Number, min: 0, max: 100, required: true },
  correct: { type: Number, default: 0 },
  wrong: { type: Number, default: 0 },
  answers: [{
    question: { type: String, default: "" },
    selected: { type: String, default: "" },
    correct: { type: String, default: "" },
    isCorrect: { type: Boolean, default: false },
    topic: { type: String, default: "" }
  }],
  topicStats: { type: Object, default: {} },
  weakSkillsSnapshot: [{ type: String }],
  readinessScore: { type: Number, default: null }
}, { timestamps: true });

resultSchema.index({ userId: 1, targetRole: 1, createdAt: -1 });

module.exports = mongoose.model("Result", resultSchema);
