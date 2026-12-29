import { useEffect, useRef, useState } from "react";

export function useSpeechToText({ onTranscript }) {
  const SpeechRecognition =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognition);
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState("");

  const recognitionRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);
  const baseTextRef = useRef("");

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore cleanup stop errors
        }
      }
    };
  }, []);

  function stopListening() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setListening(false);
  }

  function startListening(currentText = "") {
    if (!SpeechRecognition) {
      setSpeechError(
        "Voice input is not supported in this browser. Try Chrome or Edge."
      );
      return;
    }

    setSpeechError("");
    baseTextRef.current = currentText.trimEnd();

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        const spoken = transcript.trim();
        const combined = baseTextRef.current
          ? `${baseTextRef.current} ${spoken}`.trim()
          : spoken;
        onTranscriptRef.current?.(combined);
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setSpeechError("Microphone access denied. Please allow mic permission.");
        } else if (event.error !== "aborted") {
          setSpeechError(`Voice input error: ${event.error}`);
        }
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch (err) {
      setSpeechError(err.message || "Unable to start voice recognition.");
      setListening(false);
    }
  }

  function toggleListening(currentText = "") {
    if (listening) {
      stopListening();
    } else {
      startListening(currentText);
    }
  }

  return {
    isSupported,
    listening,
    speechError,
    setSpeechError,
    toggleListening,
    stopListening,
  };
}
