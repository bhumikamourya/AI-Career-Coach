import { motion } from "framer-motion";

const normalize = (value) => String(value || "").trim().toLowerCase();

const ProgressBar = ({ percent, progress = [], roadmap = [] }) => {
  const total = Array.isArray(roadmap) ? roadmap.length : 0;

  const completed = (roadmap || []).filter((topic) => {
    const saved = (progress || []).find((entry) =>
      (topic.topicId && entry.topicId === topic.topicId) ||
      normalize(entry.topic) === normalize(topic.topic)
    );

    return Boolean(saved?.theoryDone && saved?.practiceDone);
  }).length;

  // Prefer the backend percentage. Fall back to the visible topic records
  // only when the backend did not provide a valid percentage.
  const backendPercent = Number(percent);
  const hasBackendPercent =
    percent !== null &&
    percent !== undefined &&
    percent !== "" &&
    Number.isFinite(backendPercent);

  const calculatedPercent = total > 0
    ? Math.round((completed / total) * 100)
    : 0;

  const safePercent = Math.max(
    0,
    Math.min(100, hasBackendPercent ? backendPercent : calculatedPercent)
  );

  const status = safePercent >= 80
    ? "On Track"
    : safePercent >= 50
      ? "Making Progress"
      : "Needs Focus";

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 font-medium">Roadmap Progress</p>
        <span className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-600">
          {status}
        </span>
      </div>

      <div className="mt-6">
        <p className="text-4xl font-bold text-slate-800 tracking-tight">
          {safePercent}<span className="text-lg text-slate-400">%</span>
        </p>
        <p className="text-xs text-slate-400 mt-1">
          {completed} of {total} roadmap topics completed
        </p>
      </div>

      <div className="mt-6 w-full h-2 bg-slate-200 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${safePercent}%` }}
          transition={{ duration: 0.5 }}
          className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
        />
      </div>

      <p className="text-xs text-slate-400 mt-3">
        A topic is complete only after both theory and practice are marked done.
      </p>
    </div>
  );
};

export default ProgressBar;
