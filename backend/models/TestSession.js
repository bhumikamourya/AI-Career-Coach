const mongoose = require("mongoose");

const testSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  targetRole: { type: String, trim: true },
  questions: { type: [mongoose.Schema.Types.Mixed], default: [] },
  answers: [{
    questionId: { type: String, required: true },
    selected: { type: String, required: true }
  }],
  currentIndex: { type: Number, min: 0, default: 0 },
  isCompleted: { type: Boolean, default: false }
}, { timestamps: true });

testSessionSchema.index({ userId: 1, isCompleted: 1, createdAt: -1 });

module.exports = mongoose.model("TestSession", testSessionSchema);
