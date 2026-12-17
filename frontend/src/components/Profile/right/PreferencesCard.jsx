
const PreferencesCard = ({
  form,
  handleChange,
  handleUpdate,
  skillInput,
  setSkillInput,
  skillLevel,
  setSkillLevel,
  handleAddSkill,
  roles
}) => {
  return (
    <div className="w-full min-w-0 bg-gradient-to-br from-[#d9d4ff]/40 to-[#ffecde]/40 backdrop-blur-xl border border-white/60 p-6 sm:p-8 rounded-[2rem] shadow-xl">

      <h3 className="text-lg sm:text-xl font-extrabold text-[#3b3a4a] mb-6">
        Update Preferences
      </h3>

      {/* TARGET ROLE */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

        <select
          name="targetRole"
          value={form.targetRole}
          onChange={handleChange}
          // className="w-full min-w-0 px-5 py-4 rounded-2xl bg-white/80 shadow-md text-slate-600 outline-none focus:ring-2 focus:ring-[#9689ff]/30"
          className="w-full px-4 py-2.5 border rounded-2xl text-gray-700 focus:outline-none shadow-md bg-indigo-100 placeholder:text-gray-500 cursor-pointer"
        >
          <option value="">Select Role</option>

          {roles.map((role) => (
            <option key={role._id} value={role.name}>
              {role.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleUpdate}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#818cf8] to-[#a78bfa] text-white font-bold shadow-lg hover:opacity-90 transition"
        >
          Save Preferences
        </button>

      </div>

      {/* ADD SKILL */}
      <div className="pt-6 border-t border-slate-200/70">

        <h4 className="text-sm font-bold text-[#3b3a4a] mb-4">
          Add a Skill
        </h4>

        <div className="flex flex-col lg:flex-row gap-3 w-full">

          <input
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            placeholder="Skill Name"
            className="flex-1 min-w-0 px-5 py-4 rounded-2xl bg-white/80 shadow-md outline-none focus:ring-2 focus:ring-[#9689ff]/30"
          />

          <select
            value={skillLevel}
            onChange={(e) => setSkillLevel(e.target.value)}
            className="w-full lg:w-40 px-5 py-4 rounded-2xl text-gray-700 focus:outline-none shadow-md bg-indigo-100 placeholder:text-gray-500 cursor-pointer"
          >
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>

          <button
            type="button"
            onClick={handleAddSkill}
            className="w-full lg:w-auto px-8 py-4 bg-gradient-to-r from-[#818cf8] to-[#a78bfa] text-white font-bold rounded-2xl shadow-lg hover:opacity-90 transition"
          >
            Add
          </button>

        </div>

      </div>

    </div>
  );
};

export default PreferencesCard;
