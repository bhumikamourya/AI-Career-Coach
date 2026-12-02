
import { motion } from "framer-motion";
import {
  FiTarget,
  FiAlertCircle,
  FiTrendingUp,
  FiCheckCircle,
  FiBookOpen
} from "react-icons/fi";

const SkillGapCard = ({ skillGap }) => {
  // Remove duplicate skill names without changing backend data
  const getUniqueSkills = (skills = []) => {
    const unique = new Map();

    skills.forEach((skill) => {
      if (typeof skill !== "string" || !skill.trim()) return;

      const normalized = skill.trim().toLowerCase();

      if (!unique.has(normalized)) {
        unique.set(normalized, skill.trim());
      }
    });

    return Array.from(unique.values());
  };

  const missing = getUniqueSkills(skillGap?.missingSkills);
  const weak = getUniqueSkills(skillGap?.weakSkills).filter(
    (skill) =>
      !missing.some(
        (item) => item.toLowerCase() === skill.toLowerCase()
      )
  );

  const hasNoData = missing.length === 0 && weak.length === 0;

  const firstPriority = missing[0] || weak[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full"
    >
      {/* HEADER */}
      <div className="mb-5">
        <div className="flex items-center gap-2">
          <FiTarget className="text-indigo-500" size={19} />

          <h3 className="font-bold text-slate-700">
            Skill Gap Analysis
          </h3>
        </div>

        <p className="text-xs text-slate-400 mt-1">
          Understand which skills you need to learn and improve
        </p>
      </div>

      {hasNoData ? (
        /* EMPTY STATE */
        <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 p-5">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold">
            <FiCheckCircle size={18} />
            No skill gaps detected
          </div>

          <p className="text-sm text-slate-500 mt-2">
            Your evaluated skills are currently aligned with the
            requirements available for your target role.
          </p>
        </div>
      ) : (
        <div className="space-y-5">

          {/* SUMMARY CARDS */}
          <div className="grid grid-cols-2 gap-3">

            <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-3 sm:p-4">
              <div className="flex items-center gap-2 text-rose-600">
                <FiAlertCircle size={15} />

                <span className="text-xs font-semibold">
                  Missing Skills
                </span>
              </div>

              <p className="text-2xl font-extrabold text-slate-700 mt-2">
                {missing.length}
              </p>

              <p className="text-[11px] text-slate-400 mt-1">
                Need to learn
              </p>
            </div>

            <div className="bg-amber-50/70 border border-amber-100 rounded-2xl p-3 sm:p-4">
              <div className="flex items-center gap-2 text-amber-600">
                <FiTrendingUp size={15} />

                <span className="text-xs font-semibold">
                  Needs Improvement
                </span>
              </div>

              <p className="text-2xl font-extrabold text-slate-700 mt-2">
                {weak.length}
              </p>

              <p className="text-[11px] text-slate-400 mt-1">
                Need practice
              </p>
            </div>

          </div>

          {/* SKILL LISTS - TWO COLUMNS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* MISSING SKILLS */}
            {missing.length > 0 && (
              <div className="min-w-0">

                <div className="flex items-center gap-2 mb-3">
                  <FiAlertCircle
                    className="text-rose-500"
                    size={15}
                  />

                  <h4 className="text-sm font-bold text-slate-700">
                    Skills to Learn
                  </h4>
                </div>

                <div className="flex flex-wrap gap-2">
                  {missing.map((skill, index) => (
                    <span
                      key={skill.toLowerCase()}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-100 text-xs font-medium text-slate-700"
                    >
                      <span className="text-rose-500 font-bold">
                        {index + 1}.
                      </span>

                      <span className="break-words">
                        {skill}
                      </span>
                    </span>
                  ))}
                </div>

              </div>
            )}

            {/* WEAK SKILLS */}
            {weak.length > 0 && (
              <div className="min-w-0">

                <div className="flex items-center gap-2 mb-3">
                  <FiTrendingUp
                    className="text-amber-500"
                    size={15}
                  />

                  <h4 className="text-sm font-bold text-slate-700">
                    Skills to Improve
                  </h4>
                </div>

                <div className="flex flex-wrap gap-2">
                  {weak.map((skill, index) => (
                    <span
                      key={skill.toLowerCase()}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-100 text-xs font-medium text-slate-700"
                    >
                      <span className="text-amber-600 font-bold">
                        {index + 1}.
                      </span>

                      <span className="break-words">
                        {skill}
                      </span>
                    </span>
                  ))}
                </div>

              </div>
            )}

          </div>

          {/* RECOMMENDED NEXT STEP */}
          {firstPriority && (
            <div className="pt-4 border-t border-slate-200">

              <div className="flex items-start gap-3 p-3 sm:p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100">

                <div className="p-2 bg-white rounded-xl text-indigo-500 shrink-0">
                  <FiBookOpen size={17} />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider">
                    Recommended Next Step
                  </p>

                  <p className="text-sm font-bold text-slate-700 mt-1">
                    Start with {firstPriority}
                  </p>

                  <p className="text-xs text-slate-500 mt-1">
                    Focus on this skill first to work towards
                    your target role.
                  </p>
                </div>

              </div>

            </div>
          )}

        </div>
      )}
    </motion.div>
  );
};

export default SkillGapCard;
