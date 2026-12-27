import { useState, useEffect, useRef } from "react";
import {
  ThumbsUp,
  ThumbsDown,
  Volume2,
  Square,
  RefreshCw,
  Play,
  Share2,
} from "lucide-react";

export default function ReplyActions({
  chat,
  index,
  message,
  previous,
  latest,
}) {
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const playingRef = useRef(null);
  useEffect(
    () => () => {
      if (playingRef.current) window.speechSynthesis.cancel();
    },
    [],
  );
  function speak() {
    if (playing) {
      playingRef.current = null;
      window.speechSynthesis.cancel();
      setPlaying(false);
      return;
    }
    const voice = new SpeechSynthesisUtterance(message.content);
    voice.onend = () => {
      playingRef.current = null;
      setPlaying(false);
    };
    voice.onerror = (e) => {
      setPlaying(false);
      playingRef.current = null;
      if (!["canceled", "interrupted"].includes(e.error))
        setError("Playback unavailable.");
    };
    window.speechSynthesis.cancel();
    setError("");
    playingRef.current = voice;
    setPlaying(true);
    window.speechSynthesis.speak(voice);
  }
  return (
    <>
      {[
        ["up", "Good response", ThumbsUp],
        ["down", "Bad response", ThumbsDown],
      ].map(([value, label, Icon]) => (
        <button
          className="icon"
          key={value}
          title={label}
          aria-label={label}
          aria-pressed={message.feedback === value}
          disabled={saving || chat.pending}
          onClick={async () => {
            setSaving(true);
            await chat.rate(index, message.feedback === value ? null : value);
            setSaving(false);
          }}
        >
          <Icon />
        </button>
      ))}
      {window.speechSynthesis && window.SpeechSynthesisUtterance && (
        <button
          className="icon"
          aria-label={playing ? "Stop reading" : "Read aloud"}
          title={playing ? "Stop reading" : "Read aloud"}
          onClick={speak}
        >
          {playing ? <Square /> : <Volume2 />}
        </button>
      )}
      {previous?.role === "user" && (
        <button
          className="icon"
          title={
            chat.shared && latest
              ? "Regenerate shared reply"
              : "Regenerate in a new branch"
          }
          aria-label="Regenerate"
          disabled={chat.pending}
          onClick={() => chat.send("", null, chat.web, previous, index - 1)}
        >
          <RefreshCw />
        </button>
      )}
      {latest && (
        <button
          className="icon"
          title="Continue"
          aria-label="Continue"
          onClick={() => chat.send("Continue from where you left off.")}
        >
          <Play />
        </button>
      )}
      <button
        className="icon"
        title="Share conversation"
        aria-label="Share conversation"
        disabled={chat.pending}
        onClick={() => chat.setAction({ type: "share", row: chat.thread })}
      >
        <Share2 />
      </button>
      {error && <small role="alert">{error}</small>}
    </>
  );
}
