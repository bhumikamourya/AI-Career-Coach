
const ProjectsCard = ({ projects }) => {
  const projectList = projects || [];

  return (
    <div className="w-full min-w-0 bg-gradient-to-br from-[#d9d4ff]/40 to-[#ffecde]/40 backdrop-blur-xl border border-white/60 p-6 sm:p-7 rounded-[2rem] shadow-xl">

      <div className="mb-5">
        <h3 className="text-lg font-extrabold text-[#3b3a4a]">
          Projects
        </h3>

        <p className="text-xs text-slate-400 mt-1">
          Your practical work and projects
        </p>
      </div>

      <div className="space-y-3">

        {projectList.length > 0 ? (
          projectList.map((proj, i) => (
            <div
              key={i}
              className="p-4 bg-white/60 rounded-2xl border border-white/70"
            >
              <p className="font-bold text-[#3b3a4a] text-sm break-words">
                {proj.title}
              </p>

              <p className="text-xs text-slate-500 mt-2 leading-relaxed break-words">
                {proj.description}
              </p>
            </div>
          ))
        ) : (
          <div className="bg-white/50 rounded-2xl p-4">
            <p className="text-sm text-slate-400 font-medium italic">
              No projects yet
            </p>
          </div>
        )}

      </div>

    </div>
  );
};

export default ProjectsCard;
