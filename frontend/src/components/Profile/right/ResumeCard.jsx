
import { useNavigate } from "react-router-dom";

const ResumeCard = ({ user }) => {
  const navigate = useNavigate();

  return (
    <div className="w-full min-w-0 bg-gradient-to-br from-[#d9d4ff]/40 to-[#ffecde]/40 backdrop-blur-xl border border-white/60 p-6 sm:p-7 rounded-[2rem] shadow-xl">

      <div className="mb-6">
        <h3 className="text-lg font-extrabold text-[#3b3a4a]">
          Resume Assets
        </h3>

        <p className="text-xs text-slate-400 mt-1">
          Manage and build your professional resume
        </p>
      </div>

      <div className="space-y-3">

        <button
          type="button"
          onClick={() => navigate("/resume")}
          className="w-full py-3.5 bg-white border border-[#9689ff] text-[#9689ff] font-bold rounded-xl hover:bg-[#f8f7ff] transition"
        >
          Upload New
        </button>

        <button
          type="button"
          onClick={() => navigate("/resume-builder")}
          className="w-full py-3.5 bg-gradient-to-r from-[#818cf8] to-[#a78bfa] text-white font-bold rounded-xl shadow-lg hover:opacity-90 transition"
        >
          Resume Builder
        </button>

      </div>

    </div>
  );
};

export default ResumeCard;
