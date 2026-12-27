import SkyScene from "./SkyScene";
import { useRef } from "react";
import useScrollChapters from "../../hooks/useScrollChapters";
import Brand from "../ui/Brand";
import {
  Plus,
  Globe,
  FileText,
  ScanText,
  ArrowUpRight,
  Braces,
} from "../ui/Icons";

export const examples = [
  {
    icon: FileText,
    title: "Lunar field guide",
    tag: "PDF",
    file: "Moon guide.pdf",
    question: "What are the best tips in this guide for observing the Moon?",
    answer:
      "Start at the edge between light and shadow. That’s where you’ll see the most detail.",
    detail:
      "A first-quarter moon casts long shadows across craters and mountains. Try binoculars before reaching for a telescope.",
  },
  {
    icon: Globe,
    title: "Aurora forecast",
    tag: "Web search",
    question:
      "What should I check before heading out to see the northern lights?",
    answer: "Compare the latest aurora forecast with local cloud cover.",
    detail:
      "Check the NOAA aurora map for the next 30 minutes. Look for a clear view to the north, away from city lights.",
  },
  {
    icon: ScanText,
    title: "Night photography",
    tag: "Image",
    file: "Night sky.jpg",
    question: "Why do the stars look like little lines in my photo?",
    answer:
      "Your camera caught the apparent motion of the stars as Earth turned.",
    detail:
      "For sharper points of light, shorten the exposure. Try five seconds with a wide-angle lens and compare the result.",
  },
  {
    icon: Braces,
    title: "Python time zones",
    tag: "Code",
    question: "How do I get the current UTC time in Python?",
    answer: "Use a timezone-aware datetime so the time stays unambiguous.",
    detail: (
      <code>
        from datetime import datetime, timezone
        <br />
        now = datetime.now(timezone.utc)
      </code>
    ),
  },
];

export default function WorkspacePreview({ open, tour }) {
  const [stage, active, setActive] = useScrollChapters(examples.length, tour);
  const touch = useRef(null);
  const item = examples[active];
  function move(step) {
    setActive((n) => (n + step + examples.length) % examples.length);
  }
  return (
    <section id="features" aria-label="Workspace tour" ref={stage}>
      <div className="stage">
        <div
          className="tour-frame"
          onTouchStart={(e) => {
            touch.current = e.touches[0];
          }}
          onTouchEnd={(e) => {
            const end = e.changedTouches[0],
              start = touch.current;
            if (
              start &&
              Math.abs(start.clientX - end.clientX) > 55 &&
              Math.abs(start.clientY - end.clientY) < 45
            )
              move(start.clientX > end.clientX ? 1 : -1);
            touch.current = null;
          }}
        >
          <div className="sample-rail">
            <div className="between">
              <Brand />
              <button
                className="icon"
                aria-label="Sign in to start a new chat"
                onClick={open}
              >
                <Plus />
              </button>
            </div>
            <small>Example chats</small>
            <div className="samples">
              {examples.map(({ icon: Icon, title, tag }, i) => (
                <button
                  key={title}
                  aria-pressed={active === i}
                  onClick={() => setActive(i)}
                >
                  <Icon />
                  <span>{title}</span>
                  <b>{tag}</b>
                </button>
              ))}
            </div>
          </div>
          <div className="sample-main">
            <div className="scene">
              <SkyScene key={active} scene={active} />
              <div key={item.title} className="sample-top">
                <small>Interactive preview</small>
                <strong>{item.title}</strong>
              </div>
            </div>
            <div aria-live="polite" aria-atomic="true">
              <div className="exchange" key={item.title}>
                <div className="question">
                  {item.file && (
                    <small>
                      <item.icon />
                      {item.file}
                    </small>
                  )}
                  {item.question}
                </div>
                <div className="reply">
                  <Brand symbol decorative size={24} />
                  <div>
                    <p>{item.answer}</p>
                    <p>{item.detail}</p>
                  </div>
                </div>
              </div>
            </div>
            <button className="ask" onClick={open}>
              Sign in to ask your own question <ArrowUpRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
