import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchDashboard, completeProgress } from "../redux/slices/dashboardSlice";
import { useNavigate } from "react-router-dom";

export const useDashboard = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const {
    data,
    loading,
    updatingProgress
  } = useSelector((state) => state.dashboard);

  useEffect(() => {
    dispatch(fetchDashboard());
  }, [dispatch]);

  // The backend is the source of truth for roadmap progress.
  const percent = Number.isFinite(Number(data?.progressPercent))
    ? Number(data.progressPercent)
    : 0;

  const handleStartPractice = () => {
    if (data?.currentPhase !== "TEST" && data?.currentPhase !== "INTERVIEW_READY") {
      window.alert(
        `Practice test is locked. Current roadmap progress: ${percent}%`
      );
      return;
    }

    navigate("/practice");
  };

  const handleInterview = () => {
    if (!data?.canUnlockInterview) {
      window.alert(
        "Interview is locked. Complete the readiness requirements first."
      );
      return;
    }

    navigate("/interview");
  };

  const markComplete = async (topic, type) => {
    try {
      await dispatch(completeProgress({ topic, type })).unwrap();
    } catch (error) {
      window.alert(
        typeof error === "string"
          ? error
          : "Could not update roadmap progress."
      );
    }
  };

  return {
    data,
    loading,
    updatingProgress,
    percent,
    markComplete,
    handleStartPractice,
    handleInterview,
    navigate
  };
};
