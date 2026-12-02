
const { getSkillGap } = require("./skills/skillGapService");
const { generateRoadmap } = require("./roadmap/roadmapService");
const { calculateReadiness } = require("./readinessService");
const { determinePhase } = require("./phaseService");
const { buildCombinedSkills } = require("./skills/skillAggregationService");
const { syncRoadmapWithProgress } = require("./roadmap/roadmapSyncService");
const { calculateProgressPercent } = require("./progressFiles/progressAnalyticsService");
const { canUnlockInterview } = require("./interviewEligibilityService");
const { generateSkillGapInsight } = require("./skills/skillGapAIService");

exports.runEngine = async (user) => {
  if (!user) throw new Error("User Not Found");

  if (!user.targetRole) {
    user.readinessScore = null;

    user.readinessDetails = {
      status: "PROVISIONAL",
      components: {},
      missingComponents: ["targetRole"]
    };

    user.currentPhase = "PROFILE_SETUP";

    await user.save();

    return {
      gap: null,
      roadmap: [],
      readinessScore: null,
      readinessDetails: user.readinessDetails,
      progressPercent: 0,
      currentPhase: "PROFILE_SETUP",
      canUnlockInterview: false
    };
  }

  const combinedSkills = buildCombinedSkills(
    user,
    user.targetRole
  );

  const gap = await getSkillGap(
    combinedSkills,
    user.targetRole
  );

  let aiInsight = user.aiInsight;

  const shouldRegenerateAI =
    !aiInsight ||
    JSON.stringify(user.skillGap?.weakSkills) !==
      JSON.stringify(gap.weakSkills) ||
    JSON.stringify(user.skillGap?.missingSkills) !==
      JSON.stringify(gap.missingSkills);

  if (shouldRegenerateAI) {
    aiInsight = await generateSkillGapInsight(
      gap,
      user.targetRole
    );
  }

  const roadmapData = await generateRoadmap(
    user.targetRole,
    gap.missingSkills,
    gap.weakSkills
  );

  user.skillGap = gap;

  user.roadmap = syncRoadmapWithProgress(
    user,
    roadmapData.roadmap || []
  );

  const progressPercent = calculateProgressPercent(user);

  const readinessDetails = await calculateReadiness(
    user,
    gap
  );

  const readinessScore = readinessDetails.score;

  user.readinessScore = readinessScore;
  user.readinessDetails = readinessDetails;
  user.aiInsight = aiInsight;

  // Only COMPLETE status and a score of 70+ unlock the interview.
  const interviewUnlocked = canUnlockInterview({
    readinessScore,
    readinessStatus: readinessDetails.status
  });

  user.currentPhase = determinePhase(
    user,
    progressPercent,
    interviewUnlocked
  );

  await user.save();

  return {
    gap,
    roadmap: user.roadmap,
    readinessScore,
    readinessDetails,
    progressPercent,
    currentPhase: user.currentPhase,
    aiInsight,
    canUnlockInterview: interviewUnlocked
  };
};
