import { motion } from "framer-motion";
import { FiTrendingUp } from "react-icons/fi";

const labels = {
  skillStrength: "Skill strength",
  roadmapProgress: "Roadmap progress",
  testPerformance: "Test performance",
  consistency: "Learning consistency",
  interviewPerformance: "Interview performance"
};

const ReadinessCard = ({ score, details, canUnlockInterview = false }) => {
  const hasScore = Number.isFinite(score);
  const displayScore = hasScore ? Math.max(0, Math.min(100, score)) : null;
  const isComplete = details?.status === "COMPLETE";

  const getStatus = () => {
    if (!hasScore) return "Not enough evidence";
    if (!isComplete) return "Provisional";
    if (canUnlockInterview) return "Interview Ready";
    if (score >= 70) return "More requirements";
    if (score >= 50) return "Almost Ready";
    return "Needs Improvement";
  };

  const getColor = () => {
    if (!hasScore || !isComplete) return "text-amber-600";
    if (canUnlockInterview) return "text-green-600";
    if (score >= 70) return "text-amber-600";
    if (score >= 50) return "text-yellow-600";
    return "text-red-500";
  };

  const componentValues = details?.components || {};

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col"
    >
      <div className="flex items-center justify-between">
        <h3>Readiness Score</h3>
        <FiTrendingUp className="text-indigo-500" />
      </div>

      <div className="mt-4 flex items-end justify-between">
        <p className="text-3xl font-bold text-slate-800">
          {displayScore === null ? "--" : `${displayScore}%`}
        </p>
        <span className={`text-sm font-semibold ${getColor()}`}>
          {getStatus()}
        </span>
      </div>

      <div className="w-full bg-slate-200 h-2.5 rounded-full mt-3 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${displayScore || 0}%` }}
          transition={{ duration: 0.8 }}
          className="h-2.5 rounded-full bg-indigo-500"
        />
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Weighted score: Skills 35%, roadmap 25%, tests 25%, consistency 10%, interviews 5%.
      </p>

      <div className="mt-4 pt-3 border-t border-slate-200 space-y-2">
        {Object.entries(labels).map(([key, label]) => {
          const value = componentValues[key];
          return (
            <div key={key} className="flex justify-between gap-3 text-xs">
              <span className="text-slate-500">{label}</span>
              <span className="font-semibold text-slate-700">
                {Number.isFinite(value) ? `${Math.round(value)}%` : "Not available"}
              </span>
            </div>
          );
        })}
      </div>

      {!isComplete && (
        <p className="mt-3 text-xs text-amber-700">
          Provisional score: missing evidence is excluded, not counted as zero.
          {details?.missingComponents?.length
            ? ` Missing: ${details.missingComponents.map((item) => labels[item] || item).join(", ")}.`
            : ""}
        </p>
      )}
    </motion.div>
  );
};

export default ReadinessCard;
