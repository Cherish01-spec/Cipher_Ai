import { usePageReady } from "../components/ui/CipherLoader";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  Menu,
  X,
  KeyRound,
  Model,
  MessageSquare,
} from "../components/ui/Icons";
import Brand from "../components/ui/Brand";
import PortfolioLink from "../components/ui/PortfolioLink";
import GradientASCII from "../components/landing/GradientASCII";
import WorkspacePreview, {
  examples,
} from "../components/landing/WorkspacePreview";
import Personas from "../components/landing/Personas";
import portrait from "../../assets/creator-portrait.jpg";

const links = [
  ["features", "Features"],
  ["models", "AI personas"],
  ["how-it-works", "How it works"],
  ["architect", "Developer"],
];
const steps = [
  [KeyRound, "Sign in", "Open the login panel and verify your six-digit code."],
  [
    Model,
    "Choose a persona",
    "Pick a voice for your task. Turn on web search for current information.",
  ],
  [
    MessageSquare,
    "Ask your question",
    "Write a prompt or attach a file. Return to the conversation from your chat history.",
  ],
];

function linkTo(id) {
  return id === "architect" ? "/creator" : "#" + id;
}

function Navigation({ open, active, choose }) {
  const [expanded, expand] = useState(false);
  const feature = useRef(null);
  const [menu, setMenu] = useState(false);
  const toggle = useRef(null);
  const header = useRef(null);
  useEffect(() => {
    if (!menu && !expanded) return;
    function closeOutside(e) {
      if (!header.current.contains(e.target)) setMenu(false);
      if (!feature.current?.contains(e.target)) expand(false);
    }
    function escape(e) {
      if (e.key === "Escape") {
        setMenu(false);
        if (expanded) {
          expand(false);
          feature.current.querySelector("button").focus();
        } else toggle.current.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu, expanded]);
  return (
    <header
      ref={header}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") expand(false);
      }}
    >
      <div className="wrap between">
        <a
          href="#top"
          aria-label="Cipher AI home"
          onClick={() => setMenu(false)}
        >
          <Brand />
        </a>
        <div className="actions">
          <button
            className="login-pill"
            onClick={() => {
              setMenu(false);
              open();
            }}
          >
            Log in <ArrowUpRight />
          </button>
          <button
            ref={toggle}
            className="icon mobile"
            aria-label="Menu"
            aria-controls="site-links"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        <nav
          id="site-links"
          aria-label="Main"
          className={menu ? "expanded" : ""}
        >
          {links.map(([id, title]) =>
            id === "features" ? (
              <div
                key={id}
                className="feature-link"
                ref={feature}
                onPointerEnter={(event) => {
                  if (
                    event.pointerType === "mouse" &&
                    matchMedia("(min-width: 850px)").matches
                  )
                    expand(true);
                }}
              >
                <a
                  aria-current={active === id ? "location" : undefined}
                  href="#features"
                  onClick={() => {
                    expand(false);
                    setMenu(false);
                  }}
                >
                  {title}
                </a>
                <button
                  className="feature-toggle"
                  aria-expanded={expanded}
                  aria-controls="feature-examples"
                  aria-label="Browse examples"
                  onClick={() => expand(!expanded)}
                >
                  <ArrowDown />
                </button>
                <div
                  id="feature-examples"
                  className="feature-menu"
                  inert={!expanded}
                >
                  <div>Explore the workspace</div>
                  {examples.map(({ icon: Icon, title, tag }, index) => (
                    <button
                      key={tag}
                      onClick={() => {
                        choose({ index });
                        expand(false);
                        setMenu(false);
                      }}
                    >
                      <Icon />
                      {title}
                      <small>{tag}</small>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <a
                key={id}
                aria-current={active === id ? "location" : undefined}
                href={linkTo(id)}
                onClick={() => setMenu(false)}
              >
                {title}
              </a>
            ),
          )}
          <PortfolioLink onClick={() => setMenu(false)} />
        </nav>
      </div>
    </header>
  );
}

function Hero({ open, interactive }) {
  return (
    <section className="hero">
      <div className="sky" aria-hidden="true">
        {/* Start the WebGL animation when the opening sequence releases the page. */}
        {interactive && (
          <GradientASCII
            shape="horizon"
            dpr={1}
            colors={["#1026c5", "#457bff", "#d9f9ff", "#25bfff"]}
            characters=" =+xX0S8#@"
            cellSize={14}
            density={0.76}
            gradientOpacity={0.95}
            glyphOpacity={0.74}
            speed={0.85}
            glow={0}
            flow={0.6}
          />
        )}
      </div>
      <div className="hero-copy">
        <h1>
          <span>
            <em>One AI workspace for </em>
          </span>
          <span>
            <em>research, code, and writing.</em>
          </span>
        </h1>
        <div className="actions">
          <button className="launch" onClick={open}>
            Start chatting <ArrowRight />
          </button>
          <a className="explore" href="#features">
            Explore features <ArrowDown />
          </a>
        </div>
      </div>
    </section>
  );
}
function Instructions() {
  return (
    <section className="wrap setup reveal" id="how-it-works">
      <div>
        <small>How it works</small>
        <h2>
          Start with what
          <br /> you have.
        </h2>
      </div>
      <ol>
        {steps.map(([Icon, title, body], i) => (
          <li key={title}>
            <span>0{i + 1}</span>
            <div>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
            <Icon />
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function LandingPage() {
  const [tour, choose] = useState(null);
  const interactive = usePageReady(true);
  const [active, setActive] = useState("");
  const page = useRef(null);
  useEffect(() => {
    const root = page.current;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("shown");
            observer.unobserve(entry.target);
          }
      },
      { rootMargin: "0px 0px -5%" },
    );
    root.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    const sections = links.map(([id]) => document.getElementById(id));
    // Lazy sections can mount after the browser's initial fragment scroll.
    sections
      .find((section) => "#" + section.id === location.hash)
      ?.scrollIntoView({ behavior: "instant" });
    const hero = root.querySelector(".hero");
    let frame;
    function update() {
      frame = 0;
      const distance = scrollY;
      const bottom = distance + innerHeight >= root.offsetHeight - 2;
      const current = sections.findLast(
        (section) => section.getBoundingClientRect().top <= innerHeight * 0.37,
      );
      setActive(bottom ? "architect" : current?.id || "");
      root.classList.toggle("scrolled", distance > 35);
      hero.style.setProperty(
        "--exit",
        Math.min(1, distance / hero.offsetHeight),
      );
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  function open() {
    location.hash = "login";
  }
  return (
    <div className="landing" id="top" ref={page}>
      <Navigation choose={choose} open={open} active={active} />
      <main>
        <Hero open={open} interactive={interactive} />
        <WorkspacePreview tour={tour} open={open} />
        <Personas />
        <Instructions />
        <section className="closing reveal">
          <h2>What will you ask first?</h2>
          <button className="launch" onClick={open}>
            Open Cipher AI <ArrowUpRight />
          </button>
        </section>
      </main>
      <footer id="architect">
        <div className="wrap">
          <div className="between credits">
            <a href="#top" aria-label="Back to top">
              Back to top ↑
            </a>
            <nav aria-label="Footer">
              {links.map(([id, title]) => (
                <a key={id} href={linkTo(id)}>
                  {title}
                </a>
              ))}
              <PortfolioLink />
            </nav>
          </div>
          <a className="signature" href="#top">
            <Brand />
          </a>
          <div className="between byline">
            <div className="actions">
              <img
                loading="lazy"
                width="48"
                height="48"
                src={portrait}
                alt=""
              />
              <div>
                Cherish Kumar Satpathy<small>Lead Full-Stack Engineer</small>
              </div>
            </div>
            <small>Built with React, Python, FastAPI and MongoDB.</small>
            <small>© 2026 Cherish Kumar Satpathy</small>
          </div>
        </div>
      </footer>
    </div>
  );
}
