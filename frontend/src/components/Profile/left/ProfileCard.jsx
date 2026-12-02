
const ProfileCard = ({ user }) => {
  return (
    <div className="relative overflow-hidden w-full min-h-[280px] bg-white/50 backdrop-blur-xl border border-white/60 p-6 sm:p-8 rounded-[2rem] shadow-xl flex flex-col justify-between">

      {/* DECORATIVE BACKGROUND */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#d9d4ff] to-[#ffecde] opacity-40 rounded-bl-full pointer-events-none" />

      {/* PROFILE DETAILS */}
      <div className="relative flex flex-col items-start w-full">

        <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-tr from-[#9689ff] to-[#ffbe94] rounded-2xl mb-5 flex items-center justify-center text-white text-3xl font-bold shadow-lg shrink-0">
          {user.name?.[0]?.toUpperCase() || "U"}
        </div>

        <div className="w-full min-w-0">

          <h2 className="text-xl sm:text-2xl font-extrabold text-[#3b3a4a] break-words leading-tight">
            {user.name}
          </h2>

          <p className="text-slate-500 text-sm mt-2 mb-5 break-all">
            {user.email}
          </p>

        </div>

      </div>

      {/* TARGET ROLE */}
      <div className="relative flex justify-between items-start gap-4 pt-4 border-t border-slate-200/70">

        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest shrink-0">
          Target Role
        </span>

        <span className="text-sm font-bold text-[#9689ff] text-right break-words">
          {user.targetRole || "Not Selected"}
        </span>

      </div>

    </div>
  );
};

export default ProfileCard;
