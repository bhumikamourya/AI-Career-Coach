const canUnlockInterview = ({
  readinessScore,
  readinessStatus,
  gap,
  testPerformance,
  progressPercent
}) => {
  return (
    readinessStatus === "COMPLETE" &&
    Number.isFinite(readinessScore) &&
    readinessScore >= 70 &&
    (gap?.weakSkills?.length || 0) <= 2 &&
    Number.isFinite(testPerformance) &&
    testPerformance >= 60 &&
    progressPercent >= 70
  );
};

module.exports = { canUnlockInterview };
