const { updateUserProgress } = require("../services/progressFiles/progressService");
const { runEngine } = require("../services/engineService");

exports.updateProgress = async (req, res) => {
  try {
    const { topic, type } = req.body;

    if (!topic || !type) {
      return res.status(400).json({
        message: "Topic and type are required"
      });
    }

    if (!["theory", "practice"].includes(type)) {
      return res.status(400).json({
        message: "Invalid progress type"
      });
    }

    const { user, updated } = await updateUserProgress(
      req.user.id,
      topic,
      type
    );

    // Recalculate roadmap progress, readiness, phase and interview eligibility.
    const engine = await runEngine(user);

    return res.status(200).json({
      message: updated ? "Progress updated" : "Already completed",
      updatedUser: {
        progress: user.progress || [],
        roadmap: user.roadmap || [],
        readinessScore: user.readinessScore,
        readinessDetails: user.readinessDetails,
        currentPhase: user.currentPhase
      },
      ...engine,
      // Explicit fields make the API response contract clear for the frontend.
      progress: user.progress || [],
      progressPercent: engine.progressPercent ?? 0,
      roadmap: engine.roadmap || user.roadmap || [],
      readinessScore: engine.readinessScore ?? null,
      readinessDetails: engine.readinessDetails ?? null,
      currentPhase: engine.currentPhase || user.currentPhase,
      canUnlockInterview: Boolean(engine.canUnlockInterview)
    });
  } catch (err) {
    console.error("UPDATE PROGRESS ERROR:", err);

    return res.status(err.statusCode || 500).json({
      message: err.message || "Server error"
    });
  }
};
