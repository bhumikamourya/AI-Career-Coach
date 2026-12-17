
const { askAI } = require("./ai.Service");

const QUESTION_COUNT = 25;

const ALLOWED_DIFFICULTIES = new Set([
  "easy",
  "medium",
  "hard"
]);

// Extract JSON array from Gemini response
function extractJSONArray(raw) {
  if (typeof raw !== "string") {
    throw new Error("AI returned an invalid response.");
  }

  const cleaned = raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");

  if (start < 0 || end <= start) {
    throw new Error("AI response does not contain a valid JSON array.");
  }

  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch (error) {
    console.error("ASSESSMENT JSON PARSE ERROR:", error.message);
    throw new Error("Unable to parse AI-generated assessment questions.");
  }
}

// Build role-specific assessment prompt
function buildAssessmentPrompt(role, skills) {
  const skillDetails = skills.map((skill) => ({
    name: skill.name,
    expectedLevel: skill.level || "Intermediate",
    weight: Number(skill.weight) || 1
  }));

  return `
You are an expert technical assessment designer.

Create a professional role-specific technical MCQ assessment.

ROLE:
${role}

ROLE SKILLS:
${JSON.stringify(skillDetails, null, 2)}

Generate EXACTLY ${QUESTION_COUNT} unique questions.

QUESTION DISTRIBUTION:
- Distribute questions across all available role skills.
- Give more questions to skills having higher weights.
- Cover every skill at least once whenever possible.
- Use a sensible mixture of easy, medium and hard questions.
- Consider each skill's expected level.

QUESTION RULES:
1. Every question must be relevant to the selected role.
2. Questions must test practical technical knowledge.
3. Include conceptual, application-based and scenario-based questions.
4. Avoid duplicate questions.
5. Avoid ambiguous questions.
6. Each question must have exactly four distinct options.
7. Exactly one option must be correct.
8. The answer must exactly match one of the four options.
9. The topic must exactly match one of the provided skill names.
10. Difficulty must be lowercase: easy, medium or hard.
11. Do not generate coding questions requiring written code.
12. Do not include explanations or hints.

Return ONLY a valid JSON array.

Required format:

[
  {
    "question": "Question text",
    "options": [
      "Option A",
      "Option B",
      "Option C",
      "Option D"
    ],
    "answer": "Option B",
    "type": "mcq",
    "difficulty": "medium",
    "topic": "Exact skill name"
  }
]

Do not include markdown, introductory text or code blocks.
`;
}

// Validate generated questions before creating a session
function validateQuestions(questions, skills) {
  if (
    !Array.isArray(questions) ||
    questions.length !== QUESTION_COUNT
  ) {
    throw new Error(
      `AI must generate exactly ${QUESTION_COUNT} questions.`
    );
  }

  const skillNames = new Map(
    skills.map((skill) => [
      skill.name.trim().toLowerCase(),
      skill.name.trim()
    ])
  );

  const seenQuestions = new Set();

  return questions.map((item, index) => {
    if (
      !item ||
      typeof item.question !== "string" ||
      !item.question.trim()
    ) {
      throw new Error(
        `Question ${index + 1} has invalid question text.`
      );
    }

    if (
      !Array.isArray(item.options) ||
      item.options.length !== 4
    ) {
      throw new Error(
        `Question ${index + 1} must have exactly four options.`
      );
    }

    const options = item.options.map((option) =>
      String(option).trim()
    );

    const normalizedOptions = options.map((option) =>
      option.toLowerCase()
    );

    if (
      options.some((option) => !option) ||
      new Set(normalizedOptions).size !== 4
    ) {
      throw new Error(
        `Question ${index + 1} contains invalid or duplicate options.`
      );
    }

    const answer =
      typeof item.answer === "string"
        ? item.answer.trim()
        : "";

    const correctOption = options.find(
      (option) =>
        option.toLowerCase() === answer.toLowerCase()
    );

    if (!correctOption) {
      throw new Error(
        `Question ${index + 1} has an invalid correct answer.`
      );
    }

    const topicKey =
      typeof item.topic === "string"
        ? item.topic.trim().toLowerCase()
        : "";

    const topic = skillNames.get(topicKey);

    if (!topic) {
      throw new Error(
        `Question ${index + 1} has an unknown skill topic.`
      );
    }

    const difficulty = String(
      item.difficulty || "medium"
    ).toLowerCase();

    if (!ALLOWED_DIFFICULTIES.has(difficulty)) {
      throw new Error(
        `Question ${index + 1} has invalid difficulty.`
      );
    }

    const normalizedQuestion =
      item.question.trim().toLowerCase();

    if (seenQuestions.has(normalizedQuestion)) {
      throw new Error(
        "AI generated duplicate questions."
      );
    }

    seenQuestions.add(normalizedQuestion);

    return {
      question: item.question.trim(),
      options,
      answer: correctOption,
      type: "mcq",
      difficulty,
      topic
    };
  });
}

// Generate assessment questions
exports.generateAssessmentQuestions = async (
  role,
  skills = []
) => {
  if (
    !role ||
    !Array.isArray(skills) ||
    !skills.length
  ) {
    throw new Error(
      "A valid role and its skills are required."
    );
  }

  console.log(
    `AI ASSESSMENT GENERATION STARTED: ${role}`
  );

  const prompt = buildAssessmentPrompt(
    role,
    skills
  );

  const response = await askAI(prompt, {
    maxOutputTokens: 8192
  });

  const parsed = extractJSONArray(response);

  const questions = validateQuestions(
    parsed,
    skills
  );

  console.log(
    `AI ASSESSMENT GENERATED: ${questions.length} questions for ${role}`
  );

  return questions;
};

exports.QUESTION_COUNT = QUESTION_COUNT;
