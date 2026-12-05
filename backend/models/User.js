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

  // Email verification
  // Default true preserves existing accounts that predate OTP verification.
  // New registrations explicitly set this to false.
  isEmailVerified: {
    type: Boolean,
    default: true
  },

  emailVerificationOTPHash: {
    type: String,
    default: null
  },

  emailVerificationOTPExpiry: {
    type: Date,
    default: null
  },

  emailVerificationAttempts: {
    type: Number,
    default: 0
  },
  emailVerificationLastSentAt: {
    type: Date,
    default: null
  },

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
  education: {
    type: [{
      college: { type: String, default: "" },
      degree: { type: String, default: "" },
      year: { type: String, default: "" },
      cgpa: { type: String, default: "" }
    }],
    default: []
  },

  projects: {
    type: [{
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      techStack: { type: [String], default: [] }
    }],
    default: []
  },

  experience: {
    type: [{
      position: { type: String, default: "" },
      company: { type: String, default: "" },
      duration: { type: String, default: "" },
      description: { type: String, default: "" }
    }],
    default: []
  },
  resumeType: { type: String, enum: ["upload", "builder"], default: null },
  resumeUrl: { type: String },

  currentPhase: {
    type: String,
    enum: ["PROFILE_SETUP", "SKILL_ANALYSIS", "ROADMAP", "PRACTICE", "TEST", "INTERVIEW_READY"],
    default: "PROFILE_SETUP"
  },

  attempts: [{ percentage: Number, date: Date }],
  interviewScore: { type: Number, default: 0 }
}, { timestamps: true });

userSchema.methods.calculateProfileCompletion = function () {
  return Boolean(this.targetRole && this.skills && this.skills.length > 0);
};

module.exports = mongoose.model("User", userSchema);
