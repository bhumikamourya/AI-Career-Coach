
const canUnlockInterview = ({
  readinessScore,
  readinessStatus
}) => {
  return (
    readinessStatus === "COMPLETE" &&
    Number.isFinite(readinessScore) &&
    readinessScore >= 70
  );
};

module.exports = { canUnlockInterview };
