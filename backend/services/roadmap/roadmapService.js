const Role = require("../../models/Role");

const toTopicId = (topic) =>
  String(topic || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

exports.generateRoadmap = async (targetRole, missingSkills = [], weakSkills = []) => {
  const role = await Role.findOne({
    name: new RegExp(`^${String(targetRole).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")
  });

  if (!role || !Array.isArray(role.skills)) {
    throw new Error(`Role not found or invalid skills for: ${targetRole}`);
  }

  const missingSet = new Set((missingSkills || []).map((skill) => skill.toLowerCase()));
  const weakSet = new Set((weakSkills || []).map((skill) => skill.toLowerCase()));

  const roadmap = role.skills.map((skill, index) => {
    const skillName = skill.name.toLowerCase();
    let status = "Revise";
    let priority = "Low";

    if (missingSet.has(skillName)) {
      status = "Start Learning";
      priority = "High";
    } else if (weakSet.has(skillName)) {
      status = "Improve";
      priority = "Medium";
    }

    return {
      topicId: toTopicId(skill.name),
      order: index + 1,
      topic: skill.name,
      level: skill.level,
      status,
      priority,
      resources: [{
        title: `${skill.name} Tutorial`,
        link: `https://www.youtube.com/results?search_query=${encodeURIComponent(skill.name)}`
      }]
    };
  });

  return { roadmap };
};
