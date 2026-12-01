const Result = require("../models/Result");
const InterviewSession = require("../models/InterviewSession");

const WEIGHTS = {
  skillStrength: 0.35,
  roadmapProgress: 0.25,
  testPerformance: 0.25,
  consistency: 0.10,
  interviewPerformance: 0.05
};

const levelValue = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3
};

const calculateSkillStrength = (user, gap) => {
  const role = String(user.targetRole || "").trim().toLowerCase();
  const assessed = new Map(
    (user.evaluatedSkills || [])
      .filter((skill) => (!skill.role || skill.role.trim().toLowerCase() === role) &&
        skill.name)
      .map((skill) => [skill.name.trim().toLowerCase(), skill])
  );

  const required = Array.isArray(gap?.requiredSkills) ? gap.requiredSkills : [];
  if (!required.length || assessed.size === 0) return null;

  const values = required.map((skillName) => {
    const skill = assessed.get(String(skillName).trim().toLowerCase());
    if (!skill) return 0;

    if (Number.isFinite(skill.accuracy)) return Math.max(0, Math.min(100, skill.accuracy * 100));

    const level = levelValue[skill.level] || 1;
    return (level / 3) * 100;
  });

  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

const calculateRoadmapProgress = (user) => {
  const roadmap = Array.isArray(user.roadmap) ? user.roadmap : [];
  if (!roadmap.length) return null;

  const progressMap = new Map(
    (user.progress || []).flatMap((item) => [
      ...(item.topicId ? [[item.topicId, item]] : []),
      [String(item.topic || "").trim().toLowerCase(), item]
    ])
  );

  const completed = roadmap.filter((topic) => {
    const item = (topic.topicId && progressMap.get(topic.topicId)) ||
      progressMap.get(String(topic.topic || "").trim().toLowerCase());
    return Boolean(item?.theoryDone && item?.practiceDone);
  }).length;

  return (completed / roadmap.length) * 100;
};

const calculateConsistency = (user) => {
  const role = String(user.targetRole || "").trim().toLowerCase();
  const now = Date.now();
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;

  const activeDays = new Set(
    (user.learningActivity || [])
      .filter((item) =>
        item.role?.trim().toLowerCase() === role &&
        item.occurredAt &&
        new Date(item.occurredAt).getTime() >= thirtyDaysAgo &&
        new Date(item.occurredAt).getTime() <= now
      )
      .map((item) => new Date(item.occurredAt).toISOString().slice(0, 10))
  );

  if (!activeDays.size) return null;

  // A sustainable target of 12 learning days in a rolling 30-day window.
  return Math.min(100, (activeDays.size / 12) * 100);
};

const averageValidScores = (documents, scoreField) => {
  const scores = documents
    .map((item) => item[scoreField])
    .filter((value) => value !== null && value !== undefined && value !== "")
    .map(Number)
    .filter((score) => Number.isFinite(score) && score >= 0 && score <= 100);

  if (!scores.length) return null;
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
};

exports.calculateReadiness = async (user, gap) => {
  const role = String(user.targetRole || "").trim();
  const roleRegex = new RegExp(`^${role.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");

  const [testResults, interviews] = await Promise.all([
    Result.find({
      userId: user._id,
      targetRole: roleRegex,
      total: { $gt: 0 }
    }).select("percentage"),
    InterviewSession.find({
      userId: user._id,
      role: roleRegex,
      status: "completed"
    }).select("interviewScore")
  ]);

  const components = {
    skillStrength: calculateSkillStrength(user, gap),
    roadmapProgress: calculateRoadmapProgress(user),
    testPerformance: averageValidScores(testResults, "percentage"),
    consistency: calculateConsistency(user),
    interviewPerformance: averageValidScores(interviews, "interviewScore")
  };

  const available = Object.entries(components).filter(([, score]) =>
    Number.isFinite(score)
  );

  const availableWeight = available.reduce(
    (sum, [key]) => sum + WEIGHTS[key],
    0
  );

  const score = availableWeight === 0
    ? null
    : Math.round(
        available.reduce((sum, [key, value]) => sum + value * WEIGHTS[key], 0) /
        availableWeight
      );

  const missingComponents = Object.entries(components)
    .filter(([, value]) => !Number.isFinite(value))
    .map(([key]) => key);

  // Interview performance is optional before the first interview; requiring it would create a deadlock.
  const coreComponents = ["skillStrength", "roadmapProgress", "testPerformance", "consistency"];
  const hasCoreEvidence = coreComponents.every((key) => Number.isFinite(components[key]));

  return {
    score,
    status: hasCoreEvidence ? "COMPLETE" : "PROVISIONAL",
    components,
    weights: WEIGHTS,
    missingComponents,
    availableWeight: Number(availableWeight.toFixed(2))
  };
};
