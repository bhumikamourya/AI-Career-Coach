const mongoose = require("mongoose");
const Result = require("../models/Result");
const User = require("../models/User");
const Role = require("../models/Role");
const TestSession = require("../models/TestSession");

const {
  getRecommendations
} = require("../services/recommendationService");

const {
  runEngine
} = require("../services/engineService");

const {
  generateAssessmentQuestions
} = require("../services/assessmentAI");

// Escape special characters for role matching
const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Find role without case sensitivity
const findRole = (roleName) =>
  Role.findOne({
    name: new RegExp(
      `^${escapeRegex(roleName)}$`,
      "i"
    )
  });

// Public session formatter
// Never expose correct answers to frontend
const formatPublicSession = (session) => ({
  _id: session._id,

  questions: (session.questions || []).map(
    (question) => ({
      _id: String(question._id),
      question: question.question,
      options: question.options || [],
      type: question.type || "mcq",
      difficulty: question.difficulty,
      topic: question.topic
    })
  ),

  answers: (session.answers || []).map(
    (answer) => ({
      questionId: answer.questionId,
      selected: answer.selected
    })
  ),

  currentIndex: session.currentIndex,
  isCompleted: session.isCompleted,
  createdAt: session.createdAt
});

// GET /api/practice
// Generate or resume assessment

exports.getQuestions = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    if (!user.targetRole) {
      return res.status(400).json({
        message: "Set target role first"
      });
    }

    // Resume existing incomplete assessment
    let activeSession = await TestSession.findOne({
      userId,
      isCompleted: false,
      $or: [
        { targetRole: user.targetRole },
        { targetRole: { $exists: false } }
      ]
    }).sort({ createdAt: -1 });

    if (activeSession) {
      if (!activeSession.targetRole) {
        activeSession.targetRole = user.targetRole;
        await activeSession.save();
      }

      return res.json(
        formatPublicSession(activeSession)
      );
    }

    // Check assessment eligibility
    const engine = await runEngine(user);

    if (
      !["TEST", "INTERVIEW_READY"].includes(
        engine.currentPhase
      )
    ) {
      return res.status(403).json({
        message: "You are not eligible for test yet",
        phase: engine.currentPhase
      });
    }

    // Fetch selected role and its skills
    const role = await findRole(user.targetRole);

    if (!role) {
      return res.status(400).json({
        message: "Role not configured"
      });
    }

    if (
      !Array.isArray(role.skills) ||
      !role.skills.length
    ) {
      return res.status(400).json({
        message: "No skills are configured for this role"
      });
    }

    // Generate fresh questions using AI
    const generatedQuestions =
      await generateAssessmentQuestions(
        user.targetRole,
        role.skills
      );

    // Generate unique IDs for this assessment
    const questions = generatedQuestions.map(
      (question) => ({
        _id: new mongoose.Types.ObjectId().toString(),
        ...question
      })
    );

    // Store questions only inside TestSession
    const newSession = await TestSession.create({
      userId,
      targetRole: user.targetRole,
      questions,
      answers: [],
      currentIndex: 0,
      isCompleted: false
    });

    console.log(
      `ASSESSMENT SESSION CREATED: ${user.targetRole}`
    );

    return res.json(
      formatPublicSession(newSession)
    );

  } catch (err) {
    console.error(
      "GET PRACTICE QUESTIONS ERROR:",
      err
    );

    return res.status(502).json({
      message:
        "Unable to generate assessment questions right now. Please try again.",

      error:
        process.env.NODE_ENV === "development"
          ? err.message
          : undefined
    });
  }
};

// POST /api/practice/save
// Save selected answer

exports.saveAnswer = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      questionId,
      selected
    } = req.body;

    if (
      !questionId ||
      typeof selected !== "string" ||
      !selected.trim()
    ) {
      return res.status(400).json({
        message:
          "Question ID and selected answer are required"
      });
    }

    const session = await TestSession.findOne({
      userId,
      isCompleted: false
    }).sort({ createdAt: -1 });

    if (!session) {
      return res.status(404).json({
        message: "No active session found"
      });
    }

    const sessionQuestion = (
      session.questions || []
    ).find(
      (question) =>
        String(question._id) === String(questionId)
    );

    if (!sessionQuestion) {
      return res.status(400).json({
        message:
          "Question does not belong to this test session"
      });
    }

    // Validate selected option
    if (
      Array.isArray(sessionQuestion.options) &&
      sessionQuestion.options.length &&
      !sessionQuestion.options.includes(selected.trim())
    ) {
      return res.status(400).json({
        message: "Selected option is invalid"
      });
    }

    const existing = session.answers.find(
      (answer) =>
        String(answer.questionId) === String(questionId)
    );

    if (existing) {
      existing.selected = selected.trim();
    } else {
      session.answers.push({
        questionId: String(questionId),
        selected: selected.trim()
      });
    }

    await session.save();

    return res.json({
      message: "Answer saved successfully",
      answersCount: session.answers.length
    });

  } catch (err) {
    console.error("SAVE ANSWER ERROR:", err);

    return res.status(500).json({
      message: err.message
    });
  }
};

// POST /api/practice/submit
// Evaluate assessment

exports.submitAnswers = async (req, res) => {
  try {
    const userId = req.user.id;

    const session = await TestSession.findOne({
      userId,
      isCompleted: false
    }).sort({ createdAt: -1 });

    if (!session) {
      return res.status(400).json({
        message: "No active test session"
      });
    }

    if (!session.answers?.length) {
      return res.status(400).json({
        message: "No answers submitted"
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const targetRole =
      session.targetRole || user.targetRole;

    if (
      !targetRole ||
      targetRole.toLowerCase() !==
        String(user.targetRole || "").toLowerCase()
    ) {
      return res.status(409).json({
        message:
          "Your target role changed. Please start a new test."
      });
    }

    const role = await findRole(targetRole);

    if (!role) {
      return res.status(400).json({
        message: "Invalid role"
      });
    }

    // Get answer key from TestSession
    // No Question collection lookup required
    const questionMap = new Map(
      (session.questions || []).map(
        (question) => [
          String(question._id),
          question
        ]
      )
    );

    const validAnswers = session.answers.filter(
      (answer) =>
        questionMap.has(String(answer.questionId))
    );

    let correct = 0;
    let wrong = 0;

    let totalWeight = 0;
    let scoreWeight = 0;

    const detailed = [];
    const topicStats = {};

    // Evaluate submitted answers
    for (const answer of validAnswers) {
      const question = questionMap.get(
        String(answer.questionId)
      );

      if (
        !question ||
        typeof question.answer !== "string" ||
        !question.answer.trim()
      ) {
        continue;
      }

      const isCorrect =
        question.answer.trim().toLowerCase() ===
        String(answer.selected).trim().toLowerCase();

      // Find skill weight
      const roleSkill = (role.skills || []).find(
        (skill) =>
          skill.name.toLowerCase() ===
          String(question.topic || "").toLowerCase()
      );

      const weight =
        Number(roleSkill?.weight) > 0
          ? Number(roleSkill.weight)
          : 1;

      totalWeight += weight;

      if (isCorrect) {
        correct += 1;
        scoreWeight += weight;
      } else {
        wrong += 1;
      }

      // Topic-wise statistics
      const topic = question.topic;

      if (!topicStats[topic]) {
        topicStats[topic] = {
          correct: 0,
          total: 0
        };
      }

      topicStats[topic].total += 1;

      if (isCorrect) {
        topicStats[topic].correct += 1;
      }

      // Detailed result
      detailed.push({
        question: question.question,
        selected: answer.selected,
        correct: question.answer,
        isCorrect,
        topic
      });
    }

    if (!detailed.length || totalWeight <= 0) {
      return res.status(400).json({
        message:
          "No valid answers could be evaluated"
      });
    }

    // Weighted percentage
    const percentage = Math.round(
      (scoreWeight / totalWeight) * 100
    );

    // UPDATE EVALUATED SKILLS

    user.evaluatedSkills =
      user.evaluatedSkills || [];

    Object.entries(topicStats).forEach(
      ([topic, stats]) => {
        const accuracy = stats.total
          ? stats.correct / stats.total
          : 0;

        const level =
          accuracy >= 0.7
            ? "Advanced"
            : accuracy >= 0.4
              ? "Intermediate"
              : "Beginner";

        const existing = user.evaluatedSkills.find(
          (skill) =>
            skill.name.toLowerCase() ===
              topic.toLowerCase() &&
            skill.role?.toLowerCase() ===
              targetRole.toLowerCase()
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
      }
    );

    // SAVE RESULT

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

    // Complete current session
    session.isCompleted = true;

    await session.save();

    // UPDATE READINESS AND ROADMAP

    const engineResult = await runEngine(user);

    resultDocument.readinessScore =
      engineResult.readinessScore;

    resultDocument.weakSkillsSnapshot =
      engineResult.gap?.weakSkills || [];

    await resultDocument.save();

    const recommendations =
      getRecommendations(engineResult.gap);

    // FINAL RESPONSE

    return res.json({
      score: correct,
      total: detailed.length,

      correct,
      wrong,
      percentage,

      topicStats,
      answers: detailed,

      evaluatedSkills: user.evaluatedSkills,

      updatedGap: engineResult.gap,

      updatedRoadmap:
        engineResult.roadmap || [],

      readinessScore:
        engineResult.readinessScore,

      readinessDetails:
        engineResult.readinessDetails,

      progressPercent:
        engineResult.progressPercent,

      currentPhase:
        engineResult.currentPhase,

      canUnlockInterview:
        engineResult.canUnlockInterview,

      recommendations,

      attempts: user.attempts || [],

      resultId: resultDocument._id
    });

  } catch (err) {
    console.error("SUBMIT PRACTICE ERROR:", err);

    return res.status(500).json({
      message: err.message
    });
  }
};

// GET /api/practice/history

exports.getUserTestResults = async (req, res) => {
  try {
    const results = await Result.find({
      userId: req.user.id
    }).sort({ createdAt: -1 });

    return res.json(results);

  } catch (err) {
    console.error("GET TEST HISTORY ERROR:", err);

    return res.status(500).json({
      message: err.message
    });
  }
};
