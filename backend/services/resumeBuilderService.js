
const Resume = require("../models/Resume");
const User = require("../models/User");
const { runEngine } = require("./engineService");

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const mergeUnique = (existingItems = [], newItems = [], getKey) => {
  const merged = [];
  const seen = new Set();

  for (const item of [...existingItems, ...newItems]) {
    const key = normalize(getKey(item));

    if (!key || seen.has(key)) continue;

    seen.add(key);
    merged.push(item);
  }

  return merged;
};

const parseBuilderExperience = (experience = "") => {
  const text = String(experience || "").trim();
  if (!text) return [];

  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(" - ").map((part) => part.trim());

      return {
        position: parts[0] || "",
        company: "",
        duration: "",
        description: parts.slice(1).join(" - ")
      };
    });
};

exports.saveResumeData = async (userId, data) => {
  const {
    name,
    email,
    education,
    skills,
    experience,
    projects
  } = data;

  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  const finalName = name?.trim() || user.name;
  const finalEmail = email?.trim() || user.email;

  const projectList = (projects || "")
    .split(/\r?\n/)
    .map((project) => project.trim())
    .filter(Boolean)
    .map((project) => {
      const [title, ...descriptionParts] = project.split(" - ");

      return {
        title: title || "",
        description: descriptionParts.join(" - ") || "",
        techStack: []
      };
    });

  const builderExperience = parseBuilderExperience(experience);

  // Keep the existing builder behavior: the data explicitly entered
  // into the builder updates the user's profile.
  user.skills = (skills || [])
    .map((skill) => String(skill).toLowerCase().trim())
    .filter(Boolean)
    .map((skill) => ({
      name: skill,
      level: "Beginner",
      source: "manual"
    }));

  if (education?.trim()) {
    user.education = [
      {
        college: education.trim(),
        degree: "",
        year: ""
      }
    ];
  }

  if (projects !== undefined) {
    user.projects = projectList;
  }

  if (experience !== undefined) {
    user.experience = builderExperience;
  }

  user.isProfileComplete = user.calculateProfileCompletion();
  user.resumeType = "builder";

  await user.save();

  const resume = await Resume.findOneAndUpdate(
    { userId },
    {
      userId,
      parsedData: {
        name: finalName,
        email: finalEmail,

        education: user.education || [],
        skills: user.skills.map((skill) => skill.name),
        projects: user.projects || [],

        // Retain free-text experience for the existing builder UI.
        experience: experience || "",

        // Structured entries are available for the profile.
        experienceEntries: user.experience || []
      },
      source: "builder"
    },
    { new: true, upsert: true }
  );

  const result = await runEngine(user);

  return { user, resume, ...result };
};

exports.getResumeData = async (userId) => {
  const resume = await Resume.findOne({ userId });
  const user = await User.findById(userId);

  if (!user) throw new Error("User not found");

  if (resume && resume.parsedData) {
    return {
      source: resume.source || "builder",
      data: resume.parsedData
    };
  }

  return {
    source: user.resumeType || "upload",
    data: {
      name: user.name,
      email: user.email,
      education: user.education?.[0]?.college || "",
      skills: (user.skills || []).map((skill) => skill.name),
      experience: (user.experience || [])
        .map((item) =>
          [
            item.position,
            item.company,
            item.duration,
            item.description
          ].filter(Boolean).join(" - ")
        )
        .join("\n"),
      projects: (user.projects || [])
        .map((project) => {
          let line = project.title || "";
          if (project.description) line += " - " + project.description;
          return line;
        })
        .join("\n")
    }
  };
};
