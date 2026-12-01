const buildCombinedSkills = (user, targetRole = user?.targetRole) => {
  const skillMap = new Map();

  (user.skills || []).forEach((skill) => {
    if (skill?.name) skillMap.set(skill.name.trim().toLowerCase(), { ...(skill.toObject ? skill.toObject() : skill) });
  });

  // Assessment evidence only overrides profile/resume evidence for the role it belongs to.
  (user.evaluatedSkills || [])
    .filter((skill) => skill?.name && (
      !skill.role ||
      skill.role.trim().toLowerCase() === String(targetRole || "").trim().toLowerCase()
    ))
    .forEach((skill) => {
      skillMap.set(skill.name.trim().toLowerCase(), { ...(skill.toObject ? skill.toObject() : skill), source: "assessment" });
    });

  return Array.from(skillMap.values());
};

module.exports = { buildCombinedSkills };
