
const SECTION_HEADINGS = {
  education: /^(education|academic background|educational qualification)s?$/i,
  projects: /^(projects?|project experience|academic projects|personal projects|key projects)$/i,
  experience: /^(experience|work experience|professional experience|internship experience|internships?)$/i,
  skills: /^(technical skills|skills|core competencies)$/i
};

const cleanLine = (line) =>
  String(line || "")
    .replace(/[\uF0B7\uF020]/g, " ")
    .replace(/^[\s•●▪◦\-*]+/, "")
    .replace(/\s+/g, " ")
    .trim();

const isSectionHeading = (line) => {
  const value = cleanLine(line).replace(/:$/, "");
  return Object.values(SECTION_HEADINGS).some((regex) => regex.test(value));
};

const getSection = (text, sectionRegex) => {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim());

  const startIndex = lines.findIndex((line) =>
    sectionRegex.test(cleanLine(line).replace(/:$/, ""))
  );

  if (startIndex === -1) return [];

  const sectionLines = [];

  for (let i = startIndex + 1; i < lines.length; i += 1) {
    if (isSectionHeading(lines[i])) break;

    if (cleanLine(lines[i])) {
      sectionLines.push(lines[i]);
    }
  }

  return sectionLines;
};

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// ---------------- EDUCATION ----------------

const EDUCATION_DATE_REGEX =
  /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{4}\s*(?:-|–|—|to)\s*(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)?\.?\s*\d{4}\b/i;

exports.extractEducation = (text) => {
  const lines = getSection(text, SECTION_HEADINGS.education)
    .map(cleanLine);

  if (!lines.length) return [];

  const degreeIndex = lines.findIndex((line) =>
    /\b(?:B\.?\s?Tech|Bachelor of Technology|B\.?\s?E\.?|Bachelor of Engineering|M\.?\s?Tech|Master of Technology|M\.?\s?E\.?|Master of Engineering|BCA|Bachelor of Computer Applications|MCA|Master of Computer Applications|B\.?\s?Sc|Bachelor of Science|M\.?\s?Sc|Master of Science|BBA|Bachelor of Business Administration|MBA|Master of Business Administration|Diploma)\b/i.test(line)
  );

  if (degreeIndex === -1) return [];

  const degreeLine = lines[degreeIndex];
  const dateMatch = degreeLine.match(EDUCATION_DATE_REGEX);

  const year = dateMatch
    ? dateMatch[0].replace(/\s+/g, " ").trim()
    : "";

  const degree = degreeLine
    .replace(dateMatch ? dateMatch[0] : "", "")
    .replace(/[.\s]+$/, "")
    .trim();

  const cgpaLine = lines.find((line) => /^CGPA\s*:/i.test(line));

  const cgpa = cgpaLine
    ? cgpaLine.replace(/^CGPA\s*:/i, "").trim()
    : "";

  const college =
    lines.find((line, index) =>
      index !== degreeIndex &&
      !/^CGPA\s*:/i.test(line) &&
      !EDUCATION_DATE_REGEX.test(line) &&
      !/^\d+(?:\.\d+)?\s*\/\s*\d+/i.test(line)
    ) || "";

  return [{
    college,
    degree,
    year,
    cgpa
  }];
};

// ---------------- PROJECTS ----------------

exports.extractProjects = (text) => {
  const lines = getSection(text, SECTION_HEADINGS.projects);

  const projects = [];
  let currentProject = null;

  const saveCurrentProject = () => {
    if (!currentProject) return;

    currentProject.title = currentProject.title.trim();

    currentProject.description = currentProject.description
      .replace(/\s+/g, " ")
      .trim();

    currentProject.techStack = [
      ...new Map(
        currentProject.techStack
          .map(cleanLine)
          .filter(Boolean)
          .map((tech) => [normalize(tech), tech])
      ).values()
    ];

    if (
      currentProject.title &&
      !projects.some(
        (item) =>
          normalize(item.title) === normalize(currentProject.title)
      )
    ) {
      projects.push(currentProject);
    }

    currentProject = null;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = cleanLine(lines[i]);

    if (!line) continue;

    const nextLine = cleanLine(lines[i + 1] || "");

    // A project title is identified by the Tech Stack line
    // immediately following it in this resume format.
    if (/^tech\s*stack\s*:/i.test(nextLine)) {
      saveCurrentProject();

      currentProject = {
        title: line.replace(/\s*\|\s*Link\s*$/i, "").trim(),
        description: "",
        techStack: []
      };

      continue;
    }

    if (!currentProject) continue;

    if (/^tech\s*stack\s*:/i.test(line)) {
      const stackText = line.replace(/^tech\s*stack\s*:/i, "");

      currentProject.techStack.push(
        ...stackText.split(/[,|]/).map(cleanLine).filter(Boolean)
      );

      continue;
    }

    // Bullet lines and wrapped continuation lines
    // remain part of the current project's description.
    currentProject.description +=
      `${currentProject.description ? " " : ""}${line}`;
  }

  saveCurrentProject();

  return projects;
};

// ---------------- EXPERIENCE ----------------

exports.extractExperience = (text) => {
  const lines = getSection(text, SECTION_HEADINGS.experience);

  if (!lines.length) return [];

  const entries = [];
  let current = null;

  const durationRegex =
    /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}\s*(?:-|–|to)\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|present|current)\b|\b\d{4}\s*(?:-|–|to)\s*(?:\d{4}|present|current)\b/i;

  const saveCurrent = () => {
    if (!current) return;

    current.description = current.description.trim();

    if (
      current.position ||
      current.company ||
      current.description
    ) {
      entries.push(current);
    }

    current = null;
  };

  for (const rawLine of lines) {
    const line = cleanLine(rawLine);

    if (!line) continue;

    const durationMatch = line.match(durationRegex);

    if (!current) {
      current = {
        position: "",
        company: "",
        duration: "",
        description: ""
      };
    }

    if (durationMatch) {
      current.duration = durationMatch[0].trim();

      const remaining = line.replace(durationRegex, "").trim();

      if (remaining) {
        if (!current.position) {
          current.position = remaining;
        } else {
          current.description += `${remaining} `;
        }
      }
    } else if (!current.position) {
      current.position = line;
    } else if (!current.company) {
      current.company = line;
    } else {
      current.description += `${line} `;
    }
  }

  saveCurrent();

  return entries;
};
