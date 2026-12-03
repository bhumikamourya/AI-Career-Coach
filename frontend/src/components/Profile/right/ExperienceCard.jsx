
const ExperienceCard = ({ experience }) => {
  const experienceList = experience || [];

  return (
    <div className="w-full min-w-0 bg-gradient-to-br from-[#d9d4ff]/40 to-[#ffecde]/40 backdrop-blur-xl border border-white/60 p-6 sm:p-7 rounded-[2rem] shadow-xl">

      <div className="mb-5">
        <h3 className="text-lg font-extrabold text-[#3b3a4a]">
          Experience
        </h3>

        <p className="text-xs text-slate-400 mt-1">
          Your internships and professional experience
        </p>
      </div>

      <div className="space-y-3">
        {experienceList.length > 0 ? (
          experienceList.map((item, index) => (
            <div
              key={`${item.position}-${item.company}-${index}`}
              className="p-4 bg-white/60 rounded-2xl border border-white/70"
            >
              {item.position && (
                <p className="font-bold text-sm text-[#3b3a4a] break-words">
                  {item.position}
                </p>
              )}

              {item.company && (
                <p className="text-xs text-slate-600 mt-1 break-words">
                  {item.company}
                </p>
              )}

              {item.duration && (
                <p className="text-xs text-indigo-500 mt-1">
                  {item.duration}
                </p>
              )}

              {item.description && (
                <p className="text-xs text-slate-500 mt-2 leading-relaxed break-words">
                  {item.description}
                </p>
              )}
            </div>
          ))
        ) : (
          <div className="bg-white/50 rounded-2xl p-4">
            <p className="text-sm text-slate-400 font-medium italic">
              No experience added yet
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExperienceCard;
