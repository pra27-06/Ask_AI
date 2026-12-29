const TEMPLATES_STORAGE_KEY = "askai-prompt-templates";

const DEFAULT_TEMPLATES = [
  {
    id: "tpl-code-review",
    name: "Code Reviewer",
    prompt:
      "Review this code for bugs, security risks, edge cases, and readability improvements. Suggest concrete refactored code.",
    builtIn: true,
  },
  {
    id: "tpl-interview-prep",
    name: "Interview Prep",
    prompt:
      "Ask me 5 progressively harder technical interview questions on this topic, then evaluate my understanding with clear explanations.",
    builtIn: true,
  },
  {
    id: "tpl-study-guide",
    name: "Study Guide",
    prompt:
      "Explain this concept step by step with a simple real-world analogy, key takeaways, and a 3-question self-check quiz.",
    builtIn: true,
  },
];

export function loadPromptTemplates() {
  try {
    const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) return DEFAULT_TEMPLATES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_TEMPLATES;
    return parsed;
  } catch {
    return DEFAULT_TEMPLATES;
  }
}

export function savePromptTemplates(templates) {
  try {
    localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
  } catch {
    // ignore storage errors
  }
}

export function createTemplateFromPrompt(name, prompt) {
  const cleanPrompt = (prompt || "").trim();
  const cleanName =
    (name || "").trim() ||
    (cleanPrompt.length > 26
      ? `${cleanPrompt.slice(0, 26)}…`
      : cleanPrompt) ||
    "Saved Prompt";

  return {
    id: `tpl_${Date.now()}`,
    name: cleanName,
    prompt: cleanPrompt,
    builtIn: false,
  };
}
