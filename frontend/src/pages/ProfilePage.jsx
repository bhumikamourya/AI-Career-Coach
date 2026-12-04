
import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import {
  fetchProfile,
  fetchRoles,
  updateUserProfile,
  addSkillToProfile,
  deleteSkillFromProfile
} from "../redux/slices/profileSlice";

import ProfileLayout from "../components/Profile/ProfileLayout";
import ProfileTopBar from "../components/Profile/ProfileTopBar";
import ProfileProgress from "../components/Profile/ProfileProgress";

import AIInsightsCard from "../components/Profile/left/AIInsightsCard";
import ProfileCard from "../components/Profile/left/ProfileCard";
import SkillsCard from "../components/Profile/left/SkillsCard";

import PreferencesCard from "../components/Profile/right/PreferencesCard";
import ProjectsCard from "../components/Profile/right/ProjectsCard";
import EducationCard from "../components/Profile/right/EducationCard";
import ExperienceCard from "../components/Profile/right/ExperienceCard";
import ResumeCard from "../components/Profile/right/ResumeCard";

import Loader from "../components/common/Loader";

const ProfilePage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user, roles, loading } = useSelector(
    (state) => state.profile
  );

  const [form, setForm] = useState({
    targetRole: ""
  });

  const [skillInput, setSkillInput] = useState("");
  const [skillLevel, setSkillLevel] = useState("Beginner");

  useEffect(() => {
    dispatch(fetchProfile());
    dispatch(fetchRoles());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      setForm({
        targetRole: user.targetRole || ""
      });
    }
  }, [user]);

  const profileCompletion = useMemo(() => {
    if (!user) return 0;

    let score = 0;

    if (user.targetRole) score += 25;
    if (user.skills?.length > 0) score += 25;
    if (user.projects?.length > 0) score += 25;
    if (user.education?.length > 0) score += 25;

    return score;
  }, [user]);

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  };

  const handleUpdate = async () => {
    try {
      const payload = {
        targetRole: form.targetRole,
        skills: user.skills || []
      };

      await dispatch(updateUserProfile(payload)).unwrap();

      toast.success("Profile updated");
    } catch (err) {
      toast.error(err.message || "Failed to update profile");
    }
  };

  const handleAddSkill = async () => {
    if (!skillInput.trim()) return;

    const exists = (user.skills || []).some(
      (skill) =>
        skill.name.toLowerCase() === skillInput.trim().toLowerCase()
    );

    if (exists) {
      toast.warning("Skill already added");
      return;
    }

    try {
      await dispatch(
        addSkillToProfile({
          name: skillInput.trim(),
          level: skillLevel
        })
      ).unwrap();

      setSkillInput("");
      toast.success("Skill added successfully");
    } catch (err) {
      toast.error(err.message || "Failed to add skill");
    }
  };

  const handleDeleteSkill = async (name) => {
    try {
      await dispatch(deleteSkillFromProfile(name)).unwrap();
    } catch (err) {
      toast.error(err.message || "Failed to delete skill");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  if (loading || !user) {
    return <Loader />;
  }

  return (
    <ProfileLayout>
      <ToastContainer
        position="top-right"
        autoClose={2500}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
        toastClassName="!rounded-2xl !bg-white/80 !backdrop-blur-xl !text-slate-700 !shadow-xl"
      />

      <ProfileTopBar logout={logout} />

      <ProfileProgress
        profileCompletion={profileCompletion}
        user={user}
      />

      <div className="space-y-6 mt-6">

        {/* ROW 1: PROFILE AND PREFERENCES */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          <ProfileCard user={user} />

          <PreferencesCard
            form={form}
            handleChange={handleChange}
            handleUpdate={handleUpdate}
            skillInput={skillInput}
            setSkillInput={setSkillInput}
            skillLevel={skillLevel}
            setSkillLevel={setSkillLevel}
            handleAddSkill={handleAddSkill}
            roles={roles || []}
          />
        </div>

        {/* ROW 2: SKILLS, EDUCATION AND AI INSIGHTS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

          <div className="flex flex-col gap-6 min-w-0">
            <SkillsCard
              user={user}
              onDelete={handleDeleteSkill}
            />

            <EducationCard
              education={user.education}
            />
          </div>

          <div className="min-w-0">
            <AIInsightsCard
              evaluatedSkills={user.evaluatedSkills}
            />
          </div>
        </div>

        {/* ROW 3: PROJECTS, EXPERIENCE AND RESUME */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">

          <div className="flex flex-col gap-6 min-w-0">
            <ProjectsCard projects={user.projects} />
          </div>

          <div className="flex flex-col gap-6 min-w-0">

            <ExperienceCard experience={user.experience} />
            <ResumeCard user={user} />
          </div>
        </div>

      </div>
    </ProfileLayout>
  );
};

export default ProfilePage;
