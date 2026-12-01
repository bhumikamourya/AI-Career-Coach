const Question = require("../models/Question");
const Result = require("../models/Result");
const User = require("../models/User");
const { getRecommendations } = require("../services/recommendationService");
const { runEngine } = require("../services/engineService");
const Role = require("../models/Role");
const TestSession = require("../models/TestSession");

const formatPublicSession = (session) => ({
  _id: session._id,
  questions: (session.questions || []).map((question) => ({
    _id: question._id,
    question: question.question,
    options: question.options || [],
    type: question.type,
    difficulty: question.difficulty,
    topic: question.topic
  })),
  answers: (session.answers || []).map((answer) => ({
    questionId: answer.questionId,
    selected: answer.selected
  })),
  currentIndex: session.currentIndex,
  isCompleted: session.isCompleted,
  createdAt: session.createdAt
});

exports.getQuestions = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (!user.targetRole) return res.status(400).json({ message: "Set target role first" });

    let activeSession = await TestSession.findOne({
      userId,
      isCompleted: false,
      $or: [{ targetRole: user.targetRole }, { targetRole: { $exists: false } }]
    }).sort({ createdAt: -1 });

    if (activeSession) {
      if (!activeSession.targetRole) {
        activeSession.targetRole = user.targetRole;
        await activeSession.save();
      }
      return res.json(formatPublicSession(activeSession));
    }

    const engine = await runEngine(user);
    if (!["TEST", "INTERVIEW_READY"].includes(engine.currentPhase)) {
      return res.status(403).json({
        message: "You are not eligible for test yet",
        phase: engine.currentPhase
      });
    }

    const role = await Role.findOne({ name: new RegExp(`^${user.targetRole.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") });
    if (!role) return res.status(400).json({ message: "Role not configured" });

    let questions = [];
    for (const skill of role.skills || []) {
      const count = Math.max(1, Math.ceil((skill.weight || 1) * 1.5));
      let skillQuestions = await Question.aggregate([
        { $match: { topic: skill.name, roles: user.targetRole } },
        { $sample: { size: count } }
      ]);

      if (!skillQuestions.length) {
        skillQuestions = await Question.aggregate([
          { $match: { topic: skill.name } },
          { $sample: { size: count } }
        ]);
      }
      questions.push(...skillQuestions);
    }

    questions = questions.sort(() => Math.random() - 0.5).slice(0, 25);
    if (!questions.length) {
      return res.status(404).json({ message: "No practice questions are configured for this role yet" });
    }

    const newSession = await TestSession.create({
      userId,
      targetRole: user.targetRole,
      questions,
      answers: [],
      currentIndex: 0
    });

    res.json(formatPublicSession(newSession));
  } catch (err) {
    console.error("GET QUESTIONS ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.saveAnswer = async (req, res) => {
  try {
    const userId = req.user.id;
    const { questionId, selected } = req.body;

    if (!questionId || typeof selected !== "string" || !selected.trim()) {
      return res.status(400).json({ message: "Question ID and selected answer are required" });
    }

    const session = await TestSession.findOne({
      userId,
      isCompleted: false
    }).sort({ createdAt: -1 });

    if (!session) return res.status(404).json({ message: "No active session found" });

    const sessionQuestion = (session.questions || []).find(
      (question) => String(question._id) === String(questionId)
    );
    if (!sessionQuestion) {
      return res.status(400).json({ message: "Question does not belong to this test session" });
    }

    if (Array.isArray(sessionQuestion.options) && sessionQuestion.options.length &&
        !sessionQuestion.options.includes(selected)) {
      return res.status(400).json({ message: "Selected option is invalid" });
    }

    const existing = session.answers.find(
      (answer) => String(answer.questionId) === String(questionId)
    );

    if (existing) existing.selected = selected.trim();
    else session.answers.push({ questionId: String(questionId), selected: selected.trim() });

    await session.save();
    res.json({ message: "Answer saved successfully", answersCount: session.answers.length });
  } catch (err) {
    console.error("SAVE ANSWER ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.submitAnswers = async (req, res) => {
  try {
    const userId = req.user.id;
    const session = await TestSession.findOne({
      userId,
      isCompleted: false
    }).sort({ createdAt: -1 });

    if (!session) return res.status(400).json({ message: "No active test session" });
    if (!session.answers?.length) {
      return res.status(400).json({ message: "No answers submitted" });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const targetRole = session.targetRole || user.targetRole;
    if (!targetRole || targetRole.toLowerCase() !== String(user.targetRole || "").toLowerCase()) {
      return res.status(409).json({ message: "Your target role changed. Please start a new test." });
    }

    const role = await Role.findOne({ name: new RegExp(`^${targetRole.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") });
    if (!role) return res.status(400).json({ message: "Invalid role" });

    const sessionQuestionIds = new Set((session.questions || []).map((question) => String(question._id)));
    const validAnswers = session.answers.filter((answer) => sessionQuestionIds.has(String(answer.questionId)));
    const questionIds = validAnswers.map((answer) => answer.questionId);
    const questions = await Question.find({ _id: { $in: questionIds } });
    const questionMap = new Map(questions.map((question) => [String(question._id), question]));

    let correct = 0;
    let wrong = 0;
    let totalWeight = 0;
    let scoreWeight = 0;
    const detailed = [];
    const topicStats = {};

    for (const answer of validAnswers) {
      const question = questionMap.get(String(answer.questionId));
      if (!question) continue;

      const isCorrect = String(question.answer).trim().toLowerCase() ===
        String(answer.selected).trim().toLowerCase();
      const roleSkill = (role.skills || []).find(
        (skill) => skill.name.toLowerCase() === String(question.topic).toLowerCase()
      );
      const weight = Number(roleSkill?.weight) > 0 ? Number(roleSkill.weight) : 1;

      totalWeight += weight;
      if (isCorrect) {
        correct += 1;
        scoreWeight += weight;
      } else {
        wrong += 1;
      }

      if (!topicStats[question.topic]) topicStats[question.topic] = { correct: 0, total: 0 };
      topicStats[question.topic].total += 1;
      if (isCorrect) topicStats[question.topic].correct += 1;

      detailed.push({
        question: question.question,
        selected: answer.selected,
        correct: question.answer,
        isCorrect,
        topic: question.topic
      });
    }

    if (!detailed.length || totalWeight <= 0) {
      return res.status(400).json({ message: "No valid answers could be evaluated" });
    }

    const percentage = Math.round((scoreWeight / totalWeight) * 100);

    user.evaluatedSkills = user.evaluatedSkills || [];
    Object.entries(topicStats).forEach(([topic, stats]) => {
      const accuracy = stats.total ? stats.correct / stats.total : 0;
      const level = accuracy >= 0.7 ? "Advanced" : accuracy >= 0.4 ? "Intermediate" : "Beginner";
      const existing = user.evaluatedSkills.find(
        (skill) => skill.name.toLowerCase() === topic.toLowerCase() &&
          skill.role?.toLowerCase() === targetRole.toLowerCase()
      );

      if (existing) {
        existing.level = level;
        existing.accuracy = accuracy;
        existing.assessedAt = new Date();
      } else {
        user.evaluatedSkills.push({
          name: topic,
          level,
          accuracy,
          role: targetRole,
          assessedAt: new Date()
        });
      }
    });

    const resultDocument = await Result.create({
      userId,
      targetRole,
      score: scoreWeight,
      total: totalWeight,
      percentage,
      correct,
      wrong,
      answers: detailed,
      topicStats,
      weakSkillsSnapshot: [],
      readinessScore: null
    });

    session.isCompleted = true;
    await session.save();

    const engineResult = await runEngine(user);
    resultDocument.readinessScore = engineResult.readinessScore;
    resultDocument.weakSkillsSnapshot = engineResult.gap?.weakSkills || [];
    await resultDocument.save();

    const recommendations = getRecommendations(engineResult.gap);

    res.json({
      score: correct,
      total: detailed.length,
      correct,
      wrong,
      percentage,
      topicStats,
      answers: detailed,
      evaluatedSkills: user.evaluatedSkills,
      updatedGap: engineResult.gap,
      updatedRoadmap: engineResult.roadmap || [],
      readinessScore: engineResult.readinessScore,
      readinessDetails: engineResult.readinessDetails,
      progressPercent: engineResult.progressPercent,
      currentPhase: engineResult.currentPhase,
      canUnlockInterview: engineResult.canUnlockInterview,
      recommendations,
      attempts: user.attempts || [],
      resultId: resultDocument._id
    });
  } catch (err) {
    console.error("SUBMIT ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

exports.getUserTestResults = async (req, res) => {
  try {
    const results = await Result.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
