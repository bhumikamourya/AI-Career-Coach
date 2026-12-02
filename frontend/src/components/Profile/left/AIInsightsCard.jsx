
const AIInsightsCard = ({ evaluatedSkills = [] }) => {

  // Remove duplicate skills by name.
  // If a skill appears multiple times, keep its last entry.
  const uniqueSkills = Array.from(
    evaluatedSkills.reduce((map, skill) => {
      const key = skill.name?.trim().toLowerCase();

      if (key) {
        map.set(key, skill);
      }

      return map;
    }, new Map()).values()
  );

  return (
    <div className="w-full min-w-0 bg-gradient-to-br from-[#d9d4ff]/40 to-[#ffecde]/40 backdrop-blur-xl border border-white/60 p-6 sm:p-7 rounded-[2rem] shadow-xl">

      <div className="mb-5">
        <h3 className="text-lg font-extrabold text-[#3b3a4a]">
          AI Insights
        </h3>

        <p className="text-xs text-slate-400 mt-1">
          Your AI-evaluated skill levels
        </p>
      </div>

      {uniqueSkills.length > 0 ? (
        <div className="flex flex-wrap gap-2">

          {uniqueSkills.map((skill) => (
            <span
              key={skill.name.trim().toLowerCase()}
              className={`px-3 py-2 rounded-xl text-xs font-bold break-words ${
                skill.level === "Beginner"
                  ? "bg-rose-100 text-gray-700"
                  : skill.level === "Intermediate"
                  ? "bg-amber-100 text-gray-700"
                  : "bg-emerald-100 text-gray-700"
              }`}
            >
              {skill.name} ({skill.level})
            </span>
          ))}

        </div>
      ) : (
        <div className="bg-white/50 rounded-2xl p-4">
          <p className="text-sm text-slate-400 italic">
            Take a test to generate AI skill evaluation
          </p>
        </div>
      )}

    </div>
  );
};

export default AIInsightsCard;
