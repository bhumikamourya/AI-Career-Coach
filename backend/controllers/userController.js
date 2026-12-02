
const userService = require("../services/userService");
const User = require("../models/User");
const { runEngine } = require("../services/engineService");

const {
  calculateProgressPercent
} = require("../services/progressFiles/progressAnalyticsService");

const {
  canUnlockInterview
} = require("../services/interviewEligibilityService");

const {
  determinePhase
} = require("../services/phaseService");

exports.getProfile = async (req, res) => {
  try {
    const user = await userService.getUserProfile(req.user.id);

    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const user = await userService.updateUserProfile(
      req.user.id,
      req.body
    );

    const result = await runEngine(user);

    res.json({ user, ...result });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteSkill = async (req, res) => {
  try {
    const user = await userService.deleteUserSkill(
      req.user.id,
      req.params.name
    );

    const result = await runEngine(user);

    res.json({ user, ...result });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getDashboardData = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email targetRole isProfileComplete roadmap skillGap readinessScore readinessDetails evaluatedSkills progress currentPhase attempts aiInsight"
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const progressPercent = calculateProgressPercent(user);

    const readinessDetails = user.readinessDetails || null;

    const canInterview = canUnlockInterview({
      readinessScore: user.readinessScore,
      readinessStatus: readinessDetails?.status
    });

    const currentPhase = determinePhase(
      user,
      progressPercent,
      canInterview
    );

    res.json({
      user: {
        name: user.name,
        email: user.email,
        targetRole: user.targetRole || ""
      },

      roadmap: user.roadmap || [],
      skillGap: user.skillGap || {},

      readinessScore: user.readinessScore,
      readinessDetails,

      canUnlockInterview: canInterview,

      evaluatedSkills: user.evaluatedSkills || [],
      progress: user.progress || [],

      progressPercent,
      currentPhase,

      attempts: user.attempts || [],
      aiInsight: user.aiInsight || null
    });
  } catch (err) {
    console.error("DASHBOARD ERROR:", err);

    res.status(500).json({
      message: err.message
    });
  }
};
