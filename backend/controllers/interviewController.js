const Role = require("../models/Role");
const User = require("../models/User");
const { runEngine } = require("../services/engineService");
const InterviewSession = require("../models/InterviewSession");
const { generateQuestions, evaluateAnswers } = require("../services/interviewAI");

exports.startInterview = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    if (!user.targetRole) return res.status(400).json({ error: "Set your target role first" });

    const requestedRole = req.body.role || user.targetRole;
    if (requestedRole.trim().toLowerCase() !== user.targetRole.trim().toLowerCase()) {
      return res.status(400).json({ error: "Interview role must match your active target role" });
    }

    const engine = await runEngine(user);
    if (!engine.canUnlockInterview) {
      return res.status(403).json({
        error: "Interview is locked. Complete the readiness requirements first.",
        readinessScore: engine.readinessScore,
        readinessDetails: engine.readinessDetails,
        progressPercent: engine.progressPercent
      });
    }

    const existingSession = await InterviewSession.findOne({
      userId: req.user.id,
      role: user.targetRole,
      status: "active"
    });
    if (existingSession) {
      return res.json({
        sessionId: existingSession._id,
        sessionNumber: existingSession.sessionNumber,
        questions: existingSession.questions
      });
    }

    const roleData = await Role.findOne({
      name: { $regex: new RegExp(`^${user.targetRole.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }
    });
    if (!roleData) return res.status(404).json({ error: "Role not found" });

    const lastSession = await InterviewSession.findOne({
      userId: req.user.id,
      role: user.targetRole
    }).sort({ createdAt: -1 });

    const questions = await generateQuestions(
      user.targetRole,
      roleData.skills.map((skill) => skill.name),
      user.readinessScore || 0
    );

    const session = await InterviewSession.create({
      userId: req.user.id,
      role: user.targetRole,
      sessionNumber: (lastSession?.sessionNumber || 0) + 1,
      questions,
      status: "active"
    });

    res.json({
      sessionId: session._id,
      sessionNumber: session.sessionNumber,
      questions: session.questions
    });
  } catch (err) {
    console.error("START INTERVIEW ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.submitInterviewAnswers = async (req, res) => {
  try {
    const { sessionId, answers } = req.body;
    if (!sessionId || !Array.isArray(answers)) {
      return res.status(400).json({ error: "Session ID and answers are required" });
    }

    const session = await InterviewSession.findOne({
      _id: sessionId,
      userId: req.user.id
    });
    if (!session) return res.status(404).json({ error: "Session not found" });
    if (session.status === "completed") {
      return res.status(409).json({ error: "This interview has already been submitted" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    if (session.role.trim().toLowerCase() !== String(user.targetRole || "").trim().toLowerCase()) {
      return res.status(409).json({ error: "Your target role changed. This interview cannot update the active role score." });
    }

    session.answers = answers.map((answer) => String(answer || ""));
    session.status = "processing";
    await session.save();

    const qaList = session.questions.map((question, index) => ({
      question,
      answer: session.answers[index] || ""
    }));
    const evaluation = await evaluateAnswers(qaList);
    const interviewScore = Math.max(0, Math.min(100, Number(evaluation.interviewScore) || 0));

    session.feedback = evaluation.feedback || [];
    session.interviewScore = interviewScore;
    session.status = "completed";
    await session.save();

    // The completed session is already saved, so the engine includes this attempt in the role average.
    const engineResult = await runEngine(user);
    session.readinessScore = engineResult.readinessScore;
    session.readinessStatus =
      engineResult.readinessScore >= 70 && engineResult.readinessDetails?.status === "COMPLETE"
        ? "READY"
        : "NOT_READY";
    await session.save();

    res.json({
      message: "Interview evaluated successfully",
      sessionId,
      interviewScore,
      readinessScore: engineResult.readinessScore,
      readinessDetails: engineResult.readinessDetails,
      readinessStatus: session.readinessStatus
    });
  } catch (err) {
    console.error("SUBMIT INTERVIEW ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.getInterviewResult = async (req, res) => {
  try {
    const session = await InterviewSession.findOne({
      _id: req.params.sessionId,
      userId: req.user.id
    });
    if (!session) return res.status(404).json({ error: "Not found" });

    const statusText = session.status === "completed"
      ? "Completed"
      : session.status === "processing"
        ? "Evaluating"
        : "Pending";

    res.json({
      sessionId: session._id,
      sessionNumber: session.sessionNumber,
      role: session.role,
      status: session.status,
      statusText,
      feedback: session.feedback,
      totalQuestions: session.questions.length,
      attempted: (session.answers || []).filter((answer) => answer?.trim()).length,
      interviewScore: session.interviewScore,
      readinessScore: session.readinessScore,
      readinessStatus: session.readinessStatus
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getInterviewHistory = async (req, res) => {
  try {
    const sessions = await InterviewSession.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(sessions.map((session) => ({
      sessionId: session._id,
      sessionNumber: session.sessionNumber,
      role: session.role,
      status: session.status,
      totalQuestions: session.questions.length,
      attempted: (session.answers || []).filter((answer) => answer?.trim()).length,
      interviewScore: session.interviewScore,
      feedback: session.feedback
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
