const User = require("../models/User");
const Role = require("../models/Role");

const normalizeRole = (role) => String(role || "").trim().toLowerCase();

exports.getUserProfile = async (userId) => {
  return User.findById(userId).select("-password");
};

exports.updateUserProfile = async (userId, data) => {
  const { targetRole, skills } = data;
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  if (targetRole && normalizeRole(targetRole) !== normalizeRole(user.targetRole)) {
    const roleData = await Role.findOne({
      name: { $regex: new RegExp(`^${String(targetRole).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }
    });
    if (!roleData) throw new Error("Invalid role selected");

    const oldRole = user.targetRole;
    if (oldRole) {
      const oldSnapshot = (user.roleProgress || []).find(
        (entry) => normalizeRole(entry.role) === normalizeRole(oldRole)
      );
      const snapshot = {
        role: oldRole,
        progress: (user.progress || []).map((item) => ({
          topicId: item.topicId,
          topic: item.topic,
          theoryDone: Boolean(item.theoryDone),
          practiceDone: Boolean(item.practiceDone)
        }))
      };

      if (oldSnapshot) oldSnapshot.progress = snapshot.progress;
      else user.roleProgress.push(snapshot);

      // Preserve legacy, unscoped assessment records by assigning them to the role active at migration time.
      (user.evaluatedSkills || []).forEach((skill) => {
        if (!skill.role) skill.role = oldRole;
      });
    }

    const nextSnapshot = (user.roleProgress || []).find(
      (entry) => normalizeRole(entry.role) === normalizeRole(targetRole)
    );

    user.targetRole = roleData.name;
    user.progress = nextSnapshot
      ? nextSnapshot.progress.map((item) => ({
          topicId: item.topicId,
          topic: item.topic,
          theoryDone: Boolean(item.theoryDone),
          practiceDone: Boolean(item.practiceDone)
        }))
      : [];
    user.roadmap = [];
    user.skillGap = {};
    user.readinessScore = null;
    user.readinessDetails = null;
  }

  if (skills && Array.isArray(skills)) {
    user.skills = skills
      .map((skill) => ({
        name: typeof skill === "string" ? skill.trim() : String(skill.name || "").trim(),
        level: typeof skill === "string" ? "Beginner" : skill.level || "Beginner",
        source: "manual"
      }))
      .filter((skill) => skill.name);
  }

  user.isProfileComplete = user.calculateProfileCompletion();
  await user.save();
  return user;
};

exports.deleteUserSkill = async (userId, skillName) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  user.skills = (user.skills || []).filter(
    (skill) => skill.name.toLowerCase() !== skillName.toLowerCase()
  );
  // Assessment records remain as historical evidence; the profile skill can be re-added later.
  user.isProfileComplete = user.calculateProfileCompletion();
  await user.save();
  return user;
};
