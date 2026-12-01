const User = require("../../models/User");

const updateUserProgress = async (userId, topic, type) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");
  if (!user.targetRole) throw new Error("Set a target role before updating roadmap progress");

  const normalizedTopic = String(topic || "").trim().toLowerCase();
  const activeRoadmapTopic = (user.roadmap || []).find(
    (item) => String(item.topic || "").trim().toLowerCase() === normalizedTopic
  );

  if (!activeRoadmapTopic) {
    const error = new Error("This topic is not part of your active roadmap");
    error.statusCode = 400;
    throw error;
  }

  let item = (user.progress || []).find(
    (entry) =>
      (activeRoadmapTopic.topicId && entry.topicId === activeRoadmapTopic.topicId) ||
      String(entry.topic || "").trim().toLowerCase() === normalizedTopic
  );

  if (!item) {
    item = {
      topicId: activeRoadmapTopic.topicId,
      topic: activeRoadmapTopic.topic,
      theoryDone: false,
      practiceDone: false
    };
    user.progress.push(item);
  }

  const field = type === "theory" ? "theoryDone" : "practiceDone";
  if (item[field]) return { user, updated: false };

  item[field] = true;

  user.learningActivity = user.learningActivity || [];
  user.learningActivity.push({
    role: user.targetRole,
    topic: activeRoadmapTopic.topic,
    activityType: type,
    occurredAt: new Date()
  });

  // Retain a bounded activity history; consistency uses the latest 30 days.
  if (user.learningActivity.length > 500) {
    user.learningActivity = user.learningActivity.slice(-500);
  }

  await user.save();
  return { user, updated: true };
};

module.exports = { updateUserProgress };
