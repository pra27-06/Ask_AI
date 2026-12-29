import { useState } from "react";
import api from "../services/api";

export const ENHANCE_MODES = [
  { id: "balanced", label: "Balanced" },
  { id: "detailed", label: "Detailed" },
  { id: "concise", label: "Concise" },
  { id: "coding", label: "Coding" },
];

const CODE_HINT_REGEX =
  /(\b(function|const|let|var|import|export|class|def|return|async|await|SELECT|INSERT|UPDATE|CREATE TABLE|npm|pip|react|typescript|javascript|python|sql|docker|bug|stack trace|exception)\b|=>|\{\s*\n|;\s*\n|```)/i;

export function detectPromptMode(text) {
  if (typeof text !== "string" || !text.trim()) return "balanced";
  return CODE_HINT_REGEX.test(text) ? "coding" : "balanced";
}

export function usePromptEnhancer() {
  const [mode, setModeState] = useState("balanced");
  const [manualMode, setManualMode] = useState(false);
  const [autoDetectedCoding, setAutoDetectedCoding] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [previousPrompt, setPreviousPrompt] = useState(null);
  const [enhancedPrompt, setEnhancedPrompt] = useState(null);
  const [showCompare, setShowCompare] = useState(false);
  const [enhanceError, setEnhanceError] = useState("");

  function setMode(nextMode) {
    setManualMode(true);
    setAutoDetectedCoding(false);
    setModeState(nextMode);
  }

  function handlePromptInputChange(nextText) {
    if (manualMode) return;
    const suggested = detectPromptMode(nextText);
    if (suggested === "coding") {
      setModeState("coding");
      setAutoDetectedCoding(true);
    } else if (autoDetectedCoding) {
      setModeState("balanced");
      setAutoDetectedCoding(false);
    }
  }

  async function enhance(currentPrompt, applyPrompt) {
    if (!currentPrompt?.trim() || enhancing) return;

    try {
      setEnhanceError("");
      setEnhancing(true);

      const res = await api.post("/enhance", {
        prompt: currentPrompt,
        mode,
      });

      if (res.data?.success && res.data?.enhanced) {
        setPreviousPrompt(currentPrompt);
        setEnhancedPrompt(res.data.enhanced);
        setShowCompare(false);
        applyPrompt(res.data.enhanced);
      } else {
        setEnhanceError(res.data?.message || "Unable to enhance prompt.");
      }
    } catch (err) {
      console.error(err);
      setEnhanceError(
        err.response?.data?.message ||
          "Unable to enhance prompt. Make sure the backend server is running."
      );
    } finally {
      setEnhancing(false);
    }
  }

  function undo(applyPrompt) {
    if (previousPrompt === null) return;
    applyPrompt(previousPrompt);
    setPreviousPrompt(null);
    setEnhancedPrompt(null);
    setShowCompare(false);
    setEnhanceError("");
  }

  function resetUndo() {
    setPreviousPrompt(null);
    setEnhancedPrompt(null);
    setShowCompare(false);
    setEnhanceError("");
  }

  return {
    mode,
    setMode,
    autoDetectedCoding,
    enhancing,
    canUndo: previousPrompt !== null,
    previousPrompt,
    enhancedPrompt,
    showCompare,
    toggleCompare: () => setShowCompare((prev) => !prev),
    enhanceError,
    setEnhanceError,
    handlePromptInputChange,
    enhance,
    undo,
    resetUndo,
  };
}
