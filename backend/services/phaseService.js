
const determinePhase = (
  user,
  progressPercent,
  interviewUnlocked
) => {
  if (!user) throw new Error("User required");

  if (!user.isProfileComplete) {
    return "PROFILE_SETUP";
  }

  if (
    !user.skillGap ||
    !Array.isArray(user.skillGap.requiredSkills)
  ) {
    return "SKILL_ANALYSIS";
  }

  if (!Array.isArray(user.roadmap) || user.roadmap.length === 0) {
    return "ROADMAP";
  }

  // Interview eligibility takes priority over the practice phase.
  if (interviewUnlocked) {
    return "INTERVIEW_READY";
  }

  if (progressPercent < 70) {
    return "PRACTICE";
  }

  return "TEST";
};

module.exports = { determinePhase };
