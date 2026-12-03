
const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true
  },

  rawText: {
    type: String,
    default: ""
  },

  parsedData: {
    name: {
      type: String,
      trim: true
    },

    email: {
      type: String,
      trim: true
    },

    education: [
      {
        college: String,
        degree: String,
        year: String,
        cgpa: String
      }
    ],

    skills: [
      {
        type: String,
        trim: true
      }
    ],

    projects: [
      {
        title: String,
        description: String,
        techStack: [String]
      }
    ],

    // Keep the old string field for Resume Builder compatibility.
    experience: {
      type: String,
      default: ""
    },

    // Structured experience extracted from uploaded resumes.
    experienceEntries: [
      {
        position: String,
        company: String,
        duration: String,
        description: String
      }
    ]
  },

  source: {
    type: String,
    enum: ["upload", "builder"],
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model("Resume", resumeSchema);
