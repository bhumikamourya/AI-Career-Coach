const syncRoadmapWithProgress = (user, roadmap) => {
  const previous = new Map(
    (user.progress || []).flatMap((item) => {
      const saved = {
        topicId: item.topicId,
        topic: item.topic,
        theoryDone: Boolean(item.theoryDone),
        practiceDone: Boolean(item.practiceDone)
      };
      return [
        ...(item.topicId ? [[item.topicId, saved]] : []),
        [String(item.topic || "").trim().toLowerCase(), saved]
      ];
    })
  );

  const activeProgress = [];
  const updatedRoadmap = (roadmap || []).map((item) => {
    const key = item.topicId || String(item.topic || "").trim().toLowerCase();
    const saved = previous.get(key) ||
      previous.get(String(item.topic || "").trim().toLowerCase());
    const theoryDone = Boolean(saved?.theoryDone);
    const practiceDone = Boolean(saved?.practiceDone);

    activeProgress.push({
      topicId: item.topicId,
      topic: item.topic,
      theoryDone,
      practiceDone
    });

    const status = theoryDone && practiceDone
      ? "COMPLETED"
      : theoryDone || practiceDone
        ? "IN_PROGRESS"
        : "NOT_STARTED";

    return {
      ...item,
      status,
      progress: { theoryDone, practiceDone }
    };
  });

  // Keep only topics in the current active roadmap. Role-specific snapshots are stored separately.
  user.progress = activeProgress;
  return updatedRoadmap;
};

module.exports = { syncRoadmapWithProgress };
