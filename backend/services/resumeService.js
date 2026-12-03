
const fs = require("fs");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

const { extractSkills } = require("./skills/skillExtractionService");

const {
  extractEducation,
  extractProjects,
  extractExperience
} = require("./resumeParserService");

const User = require("../models/User");
const Resume = require("../models/Resume");
const { runEngine } = require("./engineService");

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const mergeUnique = (existingItems = [], extractedItems = [], getKey) => {
  const merged = [];
  const seen = new Set();

  for (const item of [...existingItems, ...extractedItems]) {
    if (!item) continue;

    const key = normalize(getKey(item));
    if (!key || seen.has(key)) continue;

    seen.add(key);
    merged.push(item);
  }

  return merged;
};

const mergeEducation = (existing = [], extracted = []) => {
  const remaining = [...existing];
  const merged = [];

  for (const extractedItem of extracted) {
    const collegeKey = normalize(extractedItem.college);

    const matchingIndex = remaining.findIndex(
      (item) => normalize(item.college) === collegeKey
    );

    let finalItem = { ...extractedItem };

    if (matchingIndex !== -1) {
      const existingItem = remaining.splice(matchingIndex, 1)[0];

      finalItem = {
        ...existingItem,
        ...extractedItem,
        college: extractedItem.college || existingItem.college,
        degree: extractedItem.degree || existingItem.degree,
        year: extractedItem.year || existingItem.year,
        cgpa: extractedItem.cgpa || existingItem.cgpa
      };
    }

    // Consolidate legacy fragments only when their content
    // clearly belongs to this exact extracted education record.
    for (let i = remaining.length - 1; i >= 0; i -= 1) {
      const item = remaining[i];
      const collegeText = String(item.college || "");

      const isCgpaFragment = /^CGPA\s*:/i.test(collegeText);

      const cgpaValue = isCgpaFragment
        ? collegeText.replace(/^CGPA\s*:/i, "").trim()
        : "";

      const isDegreeFragment =
        extractedItem.degree &&
        normalize(collegeText).includes(normalize(extractedItem.degree));

      if (isCgpaFragment && normalize(cgpaValue) === normalize(extractedItem.cgpa)) {
        remaining.splice(i, 1);
      } else if (isDegreeFragment) {
        remaining.splice(i, 1);
      }
    }

    merged.push(finalItem);
  }

  return [...remaining, ...merged];
};

const normalizeProjectTitle = (value) =>
  normalize(String(value || "").replace(/\s*\|\s*Link\s*$/i, ""));

const mergeProjects = (existing = [], extracted = []) => {
  const remaining = [...existing];
  const merged = [];

  for (const extractedItem of extracted) {
    const titleKey = normalizeProjectTitle(extractedItem.title);

    const matchingIndex = remaining.findIndex(
      (item) => normalizeProjectTitle(item.title) === titleKey
    );

    let finalItem = { ...extractedItem };

    if (matchingIndex !== -1) {
      const existingItem = remaining.splice(matchingIndex, 1)[0];

      finalItem = {
        ...existingItem,
        ...extractedItem,
        title: extractedItem.title || existingItem.title,
        description:
          extractedItem.description?.length >=
          (existingItem.description || "").length
            ? extractedItem.description
            : existingItem.description,
        techStack: [
          ...new Map(
            [
              ...(existingItem.techStack || []),
              ...(extractedItem.techStack || [])
            ].map((tech) => [normalize(tech), tech])
          ).values()
        ]
      };
    }

    merged.push(finalItem);
  }

  // Remove only old parser fragments whose title AND description
  // are already represented in one of the newly extracted projects.
  const cleanedRemaining = remaining.filter((item) => {
    const fragmentTitle = normalize(item.title);
    const fragmentDescription = normalize(item.description);

    if (!fragmentTitle || fragmentTitle.length < 5) return true;

    const belongsToExtractedProject = extracted.some((project) => {
      const fullDescription = normalize(project.description);

      return (
        fullDescription.includes(fragmentTitle) &&
        (
          !fragmentDescription ||
          fullDescription.includes(fragmentDescription)
        )
      );
    });

    return !belongsToExtractedProject;
  });

  return [...cleanedRemaining, ...merged];
};

const mergeExperience = (existing = [], extracted = []) =>
  mergeUnique(existing, extracted, (item) =>
    `${item.position} ${item.company} ${item.duration}`
  );

exports.processResumeUpload = async (userId, file) => {
  if (!file) throw new Error("No file uploaded");

  const filePath = file.path;
  let extractedText = "";

  try {
    if (file.mimetype === "application/pdf") {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      extractedText = data.text || "";
    } else if (
      file.mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const result = await mammoth.extractRawText({ path: filePath });
      extractedText = result.value || "";
    } else {
      throw new Error("Only PDF and DOCX allowed");
    }

    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");

    // EXTRACTION
    const extractedSkillsRaw =
      (await extractSkills(extractedText, user.targetRole)) || [];

    const extractedSkills = [
      ...new Set(
        extractedSkillsRaw
          .map((skill) =>
            typeof skill === "string" ? skill : skill?.name || ""
          )
          .map((skill) => skill.trim().toLowerCase())
          .filter(Boolean)
      )
    ];

    const extractedEducation = extractEducation(extractedText);
    const extractedProjects = extractProjects(extractedText);
    const extractedExperience = extractExperience(extractedText);

    // SKILL LEVEL DETECTION
    const detectLevel = (text, skill) => {
      const lower = text.toLowerCase();
      const value = skill.toLowerCase();

      if (lower.includes(`advanced ${value}`)) return "Advanced";
      if (lower.includes(`intermediate ${value}`)) return "Intermediate";

      return "Beginner";
    };

    const resumeSkills = extractedSkills.map((skill) => ({
      name: skill,
      level: detectLevel(extractedText, skill),
      source: "resume"
    }));

    // MERGE SKILLS WITHOUT DOWNGRADING MANUAL SKILLS
    const skillMap = new Map();

    (user.skills || []).forEach((skill) => {
      const key = normalize(skill.name);
      if (key) skillMap.set(key, skill);
    });

    resumeSkills.forEach((skill) => {
      const key = normalize(skill.name);
      const existing = skillMap.get(key);

      if (!existing || existing.source === "resume") {
        skillMap.set(key, skill);
      }
    });

    user.skills = Array.from(skillMap.values());

    // OPTION A: PRESERVE EXISTING DATA AND MERGE EXTRACTED DATA
    const mergedEducation = mergeEducation(
      user.education || [],
      extractedEducation
    );

    const mergedProjects = mergeProjects(
      user.projects || [],
      extractedProjects
    );

    const mergedExperience = mergeExperience(
      user.experience || [],
      extractedExperience
    );

    user.education = mergedEducation;
    user.projects = mergedProjects;
    user.experience = mergedExperience;

    user.resumeType = "upload";
    user.resumeUrl = filePath;

    user.isProfileComplete = user.calculateProfileCompletion();

    // RUN ENGINE AFTER THE MERGED USER DATA IS READY
    const result = await runEngine(user);

    // SAVE THE UPLOADED RESUME AND THE MERGED PROFILE DATA
    const resume = await Resume.findOneAndUpdate(
      { userId },
      {
        userId,
        rawText: extractedText,
        parsedData: {
          name: user.name,
          email: user.email,

          education: mergedEducation,
          skills: extractedSkills,
          projects: mergedProjects,

          // Keep the original text for the existing Resume Builder field.
          experience: extractedExperience
            .map((item) =>
              [
                item.position,
                item.company,
                item.duration,
                item.description
              ].filter(Boolean).join(" - ")
            )
            .join("\n"),

          experienceEntries: mergedExperience
        },
        source: "upload"
      },
      { upsert: true, new: true, runValidators: true }
    );

    await user.save();

    return {
      message: "Resume uploaded and processed successfully",

      extractedSkills,
      resumeSkills: resumeSkills.map((skill) => skill.name),

      // Return extracted and final merged data separately.
      extractedEducation,
      extractedProjects,
      extractedExperience,

      education: mergedEducation,
      projects: mergedProjects,
      experience: mergedExperience,

      resumeId: resume._id,

      ...result
    };
  } catch (error) {
    // Do not hide the original processing error.
    throw error;
  }
};
