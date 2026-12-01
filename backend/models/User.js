const mongoose = require("mongoose");

const progressTopicSchema = new mongoose.Schema({
  topicId: { type: String, trim: true },
  topic: { type: String, required: true, trim: true },
  theoryDone: { type: Boolean, default: false },
  practiceDone: { type: Boolean, default: false }
}, { _id: false });

const roleProgressSchema = new mongoose.Schema({
  role: { type: String, required: true, trim: true },
  progress: { type: [progressTopicSchema], default: [] }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, unique: true, trim: true },
  password: { type: String, required: true },

  skills: {
    type: [{
      name: { type: String, required: true, trim: true },
      level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
      source: { type: String, enum: ["manual", "resume"], default: "manual" }
    }],
    default: []
  },

  evaluatedSkills: {
    type: [{
      name: { type: String, trim: true },
      level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"] },
      accuracy: { type: Number, min: 0, max: 1 },
      role: { type: String, trim: true },
      assessedAt: { type: Date, default: Date.now }
    }],
    default: []
  },

  progress: { type: [progressTopicSchema], default: [] },
  roleProgress: { type: [roleProgressSchema], default: [] },
  learningActivity: {
    type: [{
      role: { type: String, required: true },
      topic: String,
      activityType: { type: String, enum: ["theory", "practice"], required: true },
      occurredAt: { type: Date, default: Date.now }
    }],
    default: []
  },

  targetRole: { type: String, default: "" },
  isProfileComplete: { type: Boolean, default: false },
  readinessScore: { type: Number, default: null },
  readinessDetails: { type: mongoose.Schema.Types.Mixed, default: null },
  roadmap: { type: Array, default: [] },
  skillGap: { type: Object, default: {} },
  aiInsight: {
    summary: String,
    problem: String,
    strategy: String,
    motivation: String
  },

  education: [{ college: String, degree: String, year: String }],
  projects: [{ title: String, description: String, techStack: [String] }],
  resumeType: { type: String, enum: ["upload", "builder"], default: null },
  resumeUrl: { type: String },

  currentPhase: {
    type: String,
    enum: ["PROFILE_SETUP", "SKILL_ANALYSIS", "ROADMAP", "PRACTICE", "TEST", "INTERVIEW_READY"],
    default: "PROFILE_SETUP"
  },

  // Legacy field retained for backwards compatibility. New test averages use Result documents.
  attempts: [{ percentage: Number, date: Date }],
  interviewScore: { type: Number, default: 0 }
}, { timestamps: true });

userSchema.methods.calculateProfileCompletion = function () {
  return Boolean(this.targetRole && this.skills && this.skills.length > 0);
};

module.exports = mongoose.model("User", userSchema);
