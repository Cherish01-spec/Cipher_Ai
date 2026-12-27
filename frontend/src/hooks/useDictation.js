import { useState, useRef, useEffect } from "react";

export function useDictation(setDraft, busy) {
  const recognition = useRef(null);
  const [listening, setListening] = useState(false);
  const [warning, setWarning] = useState("");
  const Engine = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(
    () => () => {
      const current = recognition.current;
      if (current) {
        recognition.current = null;
        current.abort();
      }
    },
    [],
  );
  useEffect(() => {
    if (busy) recognition.current?.abort();
  }, [busy]);
  function start() {
    if (!Engine || recognition.current || busy) return;
    setWarning("");
    try {
      const current = new Engine();
      recognition.current = current;
      current.lang = navigator.language;
      current.onresult = (e) => {
        if (recognition.current !== current) return;
        const text = e.results[0][0].transcript;
        setDraft((old) => (old + (old ? " " : "") + text).slice(0, 2000));
      };
      current.onerror = (e) => {
        if (e.error !== "aborted")
          setWarning(
            e.error === "not-allowed"
              ? "Microphone access denied."
              : "Could not transcribe speech. Try again or type.",
          );
      };
      current.onend = () => {
        recognition.current = null;
        setListening(false);
      };
      current.start();
      setListening(true);
    } catch {
      recognition.current = null;
      setWarning("Browser dictation unavailable.");
    }
  }
  return {
    supported: !!Engine && window.isSecureContext,
    listening,
    warning,
    start,
    stop: () => recognition.current?.stop(),
  };
}
