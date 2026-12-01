const determinePhase = (
  user,
  progressPercent,
  readinessScore,
  readinessStatus,
  interviewUnlocked
) => {
  if (!user) throw new Error("User required");
  if (!user.isProfileComplete) return "PROFILE_SETUP";
  if (!user.skillGap || !Array.isArray(user.skillGap.requiredSkills)) return "SKILL_ANALYSIS";
  if (!Array.isArray(user.roadmap) || user.roadmap.length === 0) return "ROADMAP";
  if (progressPercent < 70) return "PRACTICE";
  if (readinessStatus !== "COMPLETE" || readinessScore === null || readinessScore < 70) {
    return "TEST";
  }
  return interviewUnlocked ? "INTERVIEW_READY" : "TEST";
};

module.exports = { determinePhase };
