const calculateProgressPercent = (user) => {
  const activeTopics = Array.isArray(user?.roadmap) ? user.roadmap : [];
  if (activeTopics.length === 0) return 0;

  const progressMap = new Map(
    (user.progress || []).flatMap((item) => [
      ...(item.topicId ? [[item.topicId, item]] : []),
      [String(item.topic || "").trim().toLowerCase(), item]
    ])
  );

  const completedTopics = activeTopics.filter((topic) => {
    const saved = (topic.topicId && progressMap.get(topic.topicId)) ||
      progressMap.get(String(topic.topic || "").trim().toLowerCase());
    return Boolean(saved?.theoryDone && saved?.practiceDone);
  }).length;

  return Math.round((completedTopics / activeTopics.length) * 100);
};

module.exports = { calculateProgressPercent };
