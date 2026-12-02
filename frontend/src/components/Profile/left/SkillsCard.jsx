
import { motion, AnimatePresence } from "framer-motion";

const SkillsCard = ({ user, onDelete }) => {
  const skills = user.skills || [];

  return (
    <div className="w-full min-w-0 bg-gradient-to-br from-[#d9d4ff]/40 to-[#ffecde]/40 backdrop-blur-xl border border-white/60 p-6 sm:p-7 rounded-[2rem] shadow-xl">

      <div className="mb-5">
        <h3 className="text-lg font-extrabold text-[#3b3a4a]">
          Technical Stack
        </h3>

        <p className="text-xs text-slate-400 mt-1">
          Your added technical skills
        </p>
      </div>

      <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-2">

        <AnimatePresence>
          {skills.map((skill) => (
            <motion.span
              key={skill.name}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              layout
              className={`group flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold shadow-sm ${
                skill.level === "Advanced"
                  ? "bg-emerald-100 text-gray-700"
                  : skill.level === "Intermediate"
                  ? "bg-amber-100 text-gray-700"
                  : "bg-rose-100 text-gray-700"
              }`}
            >
              <span className="break-all">
                {skill.name}
              </span>

              <button
                type="button"
                onClick={() => onDelete(skill.name)}
                aria-label={`Delete ${skill.name}`}
                className="hover:text-slate-900 opacity-50 group-hover:opacity-100 transition-opacity"
              >
                ✕
              </button>
            </motion.span>
          ))}
        </AnimatePresence>

        {skills.length === 0 && (
          <p className="text-sm text-slate-400 italic py-2">
            No skills added yet
          </p>
        )}

      </div>

    </div>
  );
};

export default SkillsCard;
