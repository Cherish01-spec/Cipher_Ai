import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ArrowDown, ArrowLeft, ArrowUp } from "lucide-react";
import { usePageReady } from "../components/ui/CipherLoader";
import { Answer } from "../components/chat/MessageList";
import Brand from "../components/ui/Brand";
import PortfolioLink from "../components/ui/PortfolioLink";
import { examples } from "../components/landing/WorkspacePreview";
import useScrollChapters from "../hooks/useScrollChapters";
import SkyScene from "../components/landing/SkyScene";
import portrait from "../../assets/creator-portrait.jpg";
import "../styles/creator.css";

const chapters = [
  ["story", "Story"],
  ["work", "Product"],
  ["system", "Architecture"],
];
const notes = [
  "Your browser extracts the text. The assistant can work with the words on the page without storing the original PDF.",
  "A forecast changes by the hour. Turn on web search to bring current information into the conversation.",
  "Some questions need the photograph itself. Veronica routes an attached image to the vision model, which can examine the streaks in the sky.",
  "A short answer can be useful on its own. A code block makes the next step easier to take back to the editor.",
];

function Showcase() {
  const [track, index, select] = useScrollChapters(examples.length);
  const sample = examples[index];
  const code =
    "~~~python\nfrom datetime import datetime, timezone\nnow = datetime.now(timezone.utc)\n~~~";
  return (
    <section id="work" className="cr-work">
      <h2>
        An idea becomes <i>an interface.</i>
      </h2>
      <div className="cr-tour" ref={track}>
        <div className="cr-stage">
          <div
            className="cr-track"
            role="group"
            aria-label="Explore capabilities"
          >
            {examples.map(({ tag, icon: Icon }, i) => (
              <button
                key={tag}
                aria-pressed={index === i}
                onClick={() => select(i)}
              >
                <Icon />
                {tag}
              </button>
            ))}
          </div>
          <div className="cr-frame" aria-live="polite">
            <div className="cr-horizon" key={index}>
              <SkyScene scene={index} />
            </div>
            <div className="cr-display">
              <div className="cr-window">
                <Brand />
                <h3>{sample.title}</h3>
                <small>Example chat</small>
              </div>
              <div className="cr-dialogue" key={sample.title}>
                <div className="message mine">
                  {sample.file && (
                    <small>
                      <sample.icon /> {sample.file}
                    </small>
                  )}
                  <p>{sample.question}</p>
                </div>
                <div className="message">
                  <Brand symbol decorative size={32} />
                  <Answer
                    text={
                      sample.answer +
                      "\n\n" +
                      (sample.tag === "Code" ? code : sample.detail)
                    }
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="cr-caption">
            <small>0{index + 1} / 04</small>
            <p key={index}>{notes[index]}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const layers = [
  [
    "Workspace",
    "Your question",
    "Write a prompt, attach a file or select a model. The answer appears here as it arrives, with formatting for text and code.",
  ],
  [
    "Chat service",
    "Your request",
    "Cipher checks that the conversation belongs to you and brings your question, settings and previous messages together.",
  ],
  [
    "AI models",
    "Text and images",
    "The selected model uses the conversation to answer your question. With a compatible model, you can also ask about a photo.",
  ],
  [
    "Web search",
    "Optional context",
    "When you turn on web search, Cipher can include relevant results alongside your question.",
  ],
  [
    "History",
    "Saved chats",
    "Reopen a saved conversation to review earlier messages and pick up where you left off.",
  ],
];

const paths = [
  "M100 180H300",
  "M300 180H350Q385 180 385 145V95Q385 60 420 60H500",
  "M300 180H500",
  "M300 180H350Q385 180 385 215V265Q385 300 420 300H500",
];
function Architecture() {
  const [active, select] = useState(1);
  return (
    <section id="system" className="cr-system">
      <small>System architecture</small>
      <h2>
        Inside every <i>answer.</i>
      </h2>
      <div
        className="cr-map"
        role="group"
        aria-label="Inspect system connections"
      >
        <svg
          viewBox="0 0 600 360"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {paths.map((d, i) => (
            <g key={d}>
              <path d={d} />
              {(active === 1 || active === [0, 2, 3, 4][i]) && (
                <path key={active} pathLength="100" className="cr-flow" d={d} />
              )}
            </g>
          ))}
        </svg>
        {layers.map(([name, role], i) => (
          <button
            key={name}
            data-name={name}
            aria-pressed={i === active}
            onClick={() => select(i)}
          >
            <span>{name}</span>
            <em>{role}</em>
          </button>
        ))}
      </div>
      <div className="cr-detail" aria-live="polite">
        <small>
          0{active + 1} / {layers[active][0]}
        </small>
        <p key={active}>{layers[active][2]}</p>
      </div>
    </section>
  );
}

function useScenes(root) {
  const [current, setCurrent] = useState("");
  useEffect(() => {
    const page = root.current;
    const title = document.title;
    document.title = "Cherish Kumar Satpathy · Creator of Cipher AI";
    const sections = [...page.querySelectorAll("main > section,footer")];
    let frame;
    let last = "";
    const update = () => {
      frame = 0;
      const progress =
        scrollY /
        Math.max(1, document.documentElement.scrollHeight - innerHeight);
      page.classList.toggle("cr-scrolled", scrollY > 48);
      page.style.setProperty("--progress", Math.min(1, Math.max(0, progress)));
      const id =
        sections.findLast(
          (el) => el.getBoundingClientRect().top < innerHeight * 0.45,
        )?.id || "";
      if (last !== id) {
        last = id;
        setCurrent(id);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    document
      .getElementById(location.hash.slice(1))
      ?.scrollIntoView({ behavior: "instant" });
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.title = title;
    };
  }, [root]);
  return current;
}

function follow(event) {
  if (
    event.pointerType !== "mouse" ||
    !matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
    ).matches
  )
    return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  const reset = event.type === "pointerleave";
  el.style.setProperty(
    "--x",
    reset ? 0 : (event.clientX - rect.left) / rect.width - 0.5,
  );
  el.style.setProperty(
    "--y",
    reset ? 0 : (event.clientY - rect.top) / rect.height - 0.5,
  );
}
const pointer = { onPointerMove: follow, onPointerLeave: follow };

export default function CreatorPage() {
  const interactive = usePageReady(true);
  const root = useRef(null);
  const current = useScenes(root);
  return (
    <div className="creator" id="creator" ref={root} data-open={interactive}>
      <header>
        <a href="/" aria-label="Cipher AI home">
          <Brand />
        </a>
        <nav aria-label="Creator chapters">
          {chapters.map(([id, name]) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={current === id ? "location" : undefined}
            >
              {name}
            </a>
          ))}
          <PortfolioLink />
        </nav>
        <a href="/" className="cr-home">
          <ArrowLeft /> Home
        </a>
      </header>
      <main>
        <section className="cr-hero" {...pointer}>
          <div className="cr-photo">
            <img
              src={portrait}
              alt="Cherish Kumar Satpathy"
              fetchPriority="high"
              width="1840"
              height="3264"
            />
          </div>
          <div className="cr-title">
            <div className="cr-label">Creator of Cipher AI</div>
            <h1>
              <span>
                <b>Cherish</b>
              </span>{" "}
              <span>
                <b>Kumar</b>
              </span>{" "}
              <span>
                <i>Satpathy</i>
              </span>
            </h1>
            <p>Lead Full-Stack Engineer</p>
            <PortfolioLink hero />
          </div>
          <a href="#story" className="cr-scroll">
            <ArrowDown /> Behind the build
          </a>
        </section>

        <section id="story" className="cr-story">
          <div className="cr-sky">
            <SkyScene scene={0} />
          </div>
          <div className="cr-script">
            <h2>
              <span>Every system</span> <span>begins with</span>{" "}
              <i>a question.</i>
            </h2>
            <p>Where do you look first on the Moon?</p>
            <p>
              A field guide might point you to the boundary between light and
              shadow. A photograph might show you why. I built Cipher AI so you
              can bring both into one conversation.
            </p>
          </div>
        </section>
        <Showcase />
        <Architecture />
        <section id="principles" className="cr-principles">
          <small>One design decision</small>
          <h2>
            <span>Change the question.</span> <i>Keep the original.</i>
          </h2>
          <div className="cr-branch" aria-hidden="true">
            <svg viewBox="0 0 800 120" preserveAspectRatio="none">
              <path d="M0 20H800" />
              <path d="M250 20C390 20 340 100 470 100H800" />
            </svg>
          </div>
          <p>
            When you resubmit an edit, Cipher copies the conversation up to that
            point and saves the new answer in a separate thread. You can follow
            a new idea and still find your way back.
          </p>
        </section>
      </main>
      <footer>
        <div className="cr-credit">
          <Brand symbol decorative size={42} /> Cipher AI{" "}
          <span>by Cherish Kumar Satpathy</span>
        </div>
        <h2>
          An idea is only <i>the beginning.</i>
        </h2>
        <a href="/#login" className="cr-launch" {...pointer}>
          Open Cipher AI <ArrowUpRight />
        </a>
        <div className="cr-end">
          <a href="/">Back home</a>
          <a href="#creator">
            Back to top <ArrowUp />
          </a>
        </div>
      </footer>
    </div>
  );
}
