// Adapted from the supplied React Bits PromptBar for the Cipher workspace.
import {
  useCallback,
  useId,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  Attachment01Icon,
  Globe02Icon,
  Mic01Icon,
  PlusSignIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { X, FileText, LoaderCircle, Model } from "../ui/Icons";
import { useDictation } from "../../hooks/useDictation";
import { useAttachments } from "../../hooks/useAttachments";
import ElectricBorder from "./ElectricBorder";
import "./PromptBar.css";

const efforts = ["Low", "Medium", "High"];
export const personas = [
  {
    key: "standard",
    name: "Standard AI",
    description: "General questions and everyday tasks",
  },
  {
    key: "coder",
    name: "Senior Developer",
    description: "Technical explanations and optimized code",
  },
  {
    key: "creative",
    name: "Creative Writer",
    description: "Expressive writing and storytelling",
  },
];
const commands = [
  {
    key: "summarize",
    name: "/summarize",
    description: "Summarize this thread",
    prompt: "Summarize the conversation so far.",
  },
  {
    key: "explain",
    name: "/explain",
    description: "Explain a topic",
    prompt: "Explain in plain language: ",
  },
  {
    key: "compare",
    name: "/compare",
    description: "Compare options",
    prompt: "Compare the following options: ",
  },
  {
    key: "draft",
    name: "/draft",
    description: "Write a first version",
    prompt: "Write a first draft of ",
  },
  {
    key: "tasks",
    name: "/tasks",
    description: "Extract action items",
    prompt: "List the action items from this conversation.",
  },
];
const ARROW_UP = [
  12, 4, 19, 11, 12.35, 4.35, 12.35, 20, 11.65, 20, 11.65, 4.35, 5, 11,
];
const SQUARE = [12, 6, 18, 6, 18, 12, 18, 18, 6, 18, 6, 12, 6, 6];
const LINE = 22;
const mix = (a, b, t) => a + (b - a) * t;
const pathAt = (a, b, t) => {
  let d = "";
  for (let i = 0; i < a.length; i += 2) {
    d += `${i ? "L" : "M"}${mix(a[i], b[i], t).toFixed(2)} ${mix(a[i + 1], b[i + 1], t).toFixed(2)}`;
  }
  return `${d}Z`;
};

const parseToken = (draft) => {
  const m = /(^|\s)([@/])([\w-]*)$/.exec(draft);
  if (!m) return null;
  return {
    kind: m[2] === "@" ? "at" : "slash",
    query: m[3].toLowerCase(),
    start: m.index + m[1].length,
  };
};

// Morph the supplied paths without adding a motion runtime.
function SendGlyph({ busy }) {
  const pathRef = useRef(null);
  const progress = useRef(0);
  useLayoutEffect(() => {
    const path = pathRef.current;
    const start = progress.current;
    const target = Number(busy);
    const time = performance.now();
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    let frame;
    function tick(now) {
      const t =
        reduced || target === start
          ? 1
          : Math.min(1, Math.max(0, (now - time) / 240));
      const v = mix(start, target, t * t * (3 - 2 * t));
      progress.current = v;
      path.setAttribute("d", pathAt(ARROW_UP, SQUARE, v));
      const bend = Math.sin(v * Math.PI);
      const scale = 1 - 0.12 * bend;
      path.parentNode.style.transform =
        t === 1
          ? ""
          : "rotate(" +
            (busy ? 8 : -8) * bend +
            "deg) scale(" +
            scale +
            "," +
            1 / scale +
            ")";
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    tick(time);
    return () => {
      if (frame) cancelAnimationFrame(frame);
    };
  }, [busy]);
  return (
    <svg
      className="prompt-bar__glyph"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path ref={pathRef} />
    </svg>
  );
}
export default function Composer({ chat, fieldRef }) {
  const { pending: busy = false, model, effort: level = "Medium", web } = chat;
  const { file, error, loading, progress, select, attach, clear } =
    useAttachments();
  const upload = useRef(null);
  const [draft, setDraft] = useState("");
  const voice = useDictation(setDraft, busy);
  const sources = useMemo(
    () => [
      {
        key: "files",
        name: "Photos & files",
        description: "Images up to 3 MB or a PDF up to 15 MB",
        icon: Attachment01Icon,
      },
      {
        key: "web",
        name: "Web search",
        description: web
          ? "Enabled · Turn off"
          : "Find current information online",
        icon: Globe02Icon,
      },
      ...(voice.supported
        ? [
            {
              key: "voice",
              name: "Dictate",
              description:
                "Use your microphone with browser speech recognition",
              icon: Mic01Icon,
            },
          ]
        : []),
    ],
    [web, voice.supported],
  );
  const models = useMemo(
    () =>
      (chat.models ?? []).map((m) => ({
        key: m.id,
        name: m.name,
        description: [m.description, m.images ? "Images + text" : "Text"]
          .filter(Boolean)
          .join(" · "),
        disabled: !m.available,
        tag: !m.available
          ? "Unavailable"
          : m.context
            ? Math.round(m.context / 1024) + "K context"
            : "",
      })),
    [chat.models],
  );
  const maxRows = 5;
  const effortIndex = efforts.indexOf(level);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const glowRef = useRef(null);
  const rowRefs = useRef([]);
  const lastOpen = useRef(null);

  const [menu, setMenu] = useState(null);
  const plusOpen = menu === "at",
    personaOpen = menu === "persona",
    modelOpen = menu === "model",
    effortOpen = menu === "effort";
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(0);
  const [pressed, setPressed] = useState(false);
  const id = useId();
  const persona = personas.find((p) => p.key === chat.persona) ?? personas[0];
  const pickerOpen = modelOpen || personaOpen;
  const selectedKey = personaOpen ? persona.key : model?.id;
  const menuId = modelOpen ? "models-panel" : id;
  const token =
    busy || dismissed || pickerOpen || effortOpen ? null : parseToken(draft);
  const open = busy ? null : (menu ?? token?.kind);
  const query = plusOpen ? "" : (token?.query ?? "");
  const list = useMemo(() => {
    if (open === "at")
      return sources.filter((s) => s.name.toLowerCase().includes(query));
    if (open === "slash")
      return commands.filter((c) =>
        c.name.replace(/^\//, "").toLowerCase().startsWith(query),
      );
    if (open === "model") return models;
    if (open === "persona") return personas;
    return [];
  }, [open, query, sources, models]);
  const cursor = Math.min(active, Math.max(0, list.length - 1));

  const canSend =
    !voice.listening && !chat.loading && !loading && (!!draft.trim() || !!file);
  const armed = busy || canSend;
  const fraction = effortIndex / Math.max(1, efforts.length - 1);
  const maxed = efforts.length > 1 && effortIndex === efforts.length - 1;

  useLayoutEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    const menu = root.querySelector(".prompt-bar__menu");
    function place() {
      const box = root.getBoundingClientRect();
      const above = box.top - 20;
      const below = innerHeight - box.bottom - 20;
      const flip = above < 240 && below > above;
      menu.dataset.side = flip ? "below" : "above";
      menu.style.setProperty(
        "--menu-height",
        Math.max(60, flip ? below : above) + "px",
      );
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(root);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [open]);
  const focusInput = () => inputRef.current?.focus({ preventScroll: true });
  const closeMenus = useCallback(() => {
    setMenu(null);
  }, []);

  useLayoutEffect(() => {
    if (open === "effort") {
      rootRef.current
        ?.querySelector('[role="slider"]')
        ?.focus({ preventScroll: true });
      return;
    }
    const glow = glowRef.current;
    if (!glow || !open) return;
    const row = rowRefs.current[cursor];
    if (!row) {
      glow.style.opacity = "0";
      return;
    }
    const fresh = lastOpen.current !== open;
    lastOpen.current = open;
    if (fresh) glow.style.transition = "none";
    const menu = row.parentElement;
    if (menu) {
      if (row.offsetTop < menu.scrollTop) menu.scrollTop = row.offsetTop;
      if (row.offsetTop + row.offsetHeight > menu.scrollTop + menu.clientHeight)
        menu.scrollTop = row.offsetTop + row.offsetHeight - menu.clientHeight;
    }
    glow.style.top = `${row.offsetTop}px`;
    glow.style.height = `${row.offsetHeight}px`;
    glow.style.opacity = "1";
    if (fresh) {
      void glow.offsetHeight;
      glow.style.transition = "";
    }
  }, [open, cursor, list]);
  useEffect(() => {
    if (!open) lastOpen.current = null;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) {
        closeMenus();
        setDismissed(true);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, closeMenus]);

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "0px";
    const max = LINE * maxRows;
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, [draft, maxRows]);

  const setEffort = (i) => {
    const next = Math.max(0, Math.min(efforts.length - 1, i));
    if (next === effortIndex) return;

    chat.setEffort(efforts[next]);
  };
  const effortFromPointer = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const k = (e.clientX - rect.left - 14) / Math.max(1, rect.width - 28);
    const position = efforts.length > 1 ? Math.min(1, Math.max(0, k)) : 0;
    e.currentTarget.style.setProperty("--pb-drag", String(position));
    setEffort(Math.round(position * (efforts.length - 1)));
  };
  const onEffortKey = (e) => {
    const step =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? 1
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? -1
          : 0;
    if (step) {
      e.preventDefault();
      setEffort(effortIndex + step);
    } else if (e.key === "Home") {
      e.preventDefault();
      setEffort(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setEffort(efforts.length - 1);
    } else if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setDismissed(true);
      closeMenus();
      focusInput();
    }
  };

  function togglePicker(kind, options, selected) {
    setDismissed(true);
    setActive(
      Math.max(
        0,
        options.findIndex((row) => row.key === selected),
      ),
    );
    setMenu(menu === kind ? null : kind);
    focusInput();
  }

  const pick = (row) => {
    if (row.disabled || busy) return;
    if (open === "model") chat.setModel(row.key);
    else if (open === "persona") chat.setPersona(row.key);
    else {
      const head = token ? draft.slice(0, token.start) : draft;
      setDraft((head + (row.prompt || "")).slice(0, 2000));
      if (row.key === "voice") voice.start();
      if (row.key === "files") upload.current.click();
      if (row.key === "web") chat.setWeb(!web);
    }
    closeMenus();
    setDismissed(true);
    focusInput();
  };
  const send = async () => {
    if (!canSend || busy) return;
    closeMenus();
    setDismissed(true);
    setDraft("");
    if (await chat.send(draft.trim(), file)) clear();
    else setDraft(draft);
    focusInput();
  };
  const onKeyDown = (e) => {
    if (busy || e.nativeEvent.isComposing) return;
    if (e.key === "Tab" && menu) {
      closeMenus();
      return;
    }
    if (open && list.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive(
          (cursor + (e.key === "ArrowDown" ? 1 : list.length - 1)) %
            list.length,
        );
        return;
      }
      if (
        (e.key === "Enter" && !e.shiftKey && !e.altKey) ||
        (e.key === "Tab" && !e.shiftKey && !e.altKey)
      ) {
        e.preventDefault();
        pick(list[cursor]);
        return;
      }
    }
    if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setDismissed(true);
        closeMenus();
      }
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      send();
    }
  };

  const down = (e) => {
    if (e.button !== 0 || !armed) return;
    setPressed(true);
  };
  const up = () => setPressed(false);

  return (
    <div
      ref={rootRef}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = busy ? "none" : "copy";
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (!busy) attach(e.dataTransfer.files);
      }}
      onPaste={(e) => {
        if (e.clipboardData.files.length) {
          e.preventDefault();
          if (!busy) attach(e.clipboardData.files);
        }
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) {
          closeMenus();
          setDismissed(true);
        }
      }}

      className="composer prompt-bar"
      data-max={maxed ? "" : undefined}
    >
      <input
        type="file"
        ref={upload}
        hidden
        accept="image/png,image/jpeg,image/webp,application/pdf"
        onChange={select}
      />
      {open ? (
        <div
          className="prompt-bar__menu"
          key={open}
          id={menuId}
          role={
            open === "effort" ? "dialog" : list.length ? "listbox" : "status"
          }
          aria-label={
            open === "at"
              ? "Sources"
              : open === "slash"
                ? "Commands"
                : open === "model"
                  ? "Models"
                  : open === "persona"
                    ? "Personas"
                    : "Effort"
          }
          data-kind={open}
        >
          {open === "effort" ? (
            <>
              <div className="prompt-bar__level">
                <span key={level}>{level}</span>
                <small>
                  {
                    ["Brief answer", "Key details", "Full response"][
                      effortIndex
                    ]
                  }
                </small>
              </div>
              <div
                className="prompt-bar__effort-track"
                role="slider"
                tabIndex={0}
                aria-label="Response effort"
                aria-valuemin={0}
                aria-valuemax={efforts.length - 1}
                aria-valuenow={effortIndex}
                aria-valuetext={level}
                style={{ "--pb-position": `var(--pb-drag, ${fraction})` }}
                onPointerDown={(e) => {
                  if (e.button !== 0 || !e.isPrimary) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  e.currentTarget.focus({ preventScroll: true });
                  effortFromPointer(e);
                }}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId))
                    effortFromPointer(e);
                }}
                onLostPointerCapture={(e) =>
                  e.currentTarget.style.removeProperty("--pb-drag")
                }
                onKeyDown={onEffortKey}
              >
                <span className="prompt-bar__rail">
                  <span className="prompt-bar__fill">
                    <span
                      className="prompt-bar__tint"
                      data-max={maxed ? "" : undefined}
                    />
                  </span>
                  {efforts.map((label, i) => (
                    <span
                      key={label}
                      className="prompt-bar__tick"
                      data-on={i <= effortIndex ? "" : undefined}
                      style={{
                        left: (100 * i) / Math.max(1, efforts.length - 1) + "%",
                      }}
                    />
                  ))}
                  <span className="prompt-bar__thumb" />
                </span>
              </div>
            </>
          ) : (
            <>
              <span
                ref={glowRef}
                className="prompt-bar__glow"
                aria-hidden="true"
              />
              {list.map((row, i) => (
                <button
                  key={row.key}
                  ref={(el) => {
                    rowRefs.current[i] = el;
                  }}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  id={`${menuId}-${i}`}
                  aria-disabled={row.disabled}
                  aria-selected={
                    pickerOpen ? selectedKey === row.key : i === cursor
                  }
                  className="prompt-bar__row"
                  onMouseDown={(e) => e.preventDefault()}
                  onPointerMove={(e) => {
                    if (e.pointerType === "mouse") setActive(i);
                  }}
                  onClick={() => pick(row)}
                >
                  {open === "at" ? (
                    <span className="prompt-bar__row-icon">
                      <HugeiconsIcon icon={row.icon} size={15} />
                    </span>
                  ) : null}
                  <span className="prompt-bar__row-name">{row.name}</span>
                  {row.description ? (
                    <span className="prompt-bar__row-desc">
                      {row.description}
                    </span>
                  ) : null}
                  {pickerOpen ? (
                    <>
                      <span className="prompt-bar__row-tag">{row.tag}</span>
                      <span
                        className="prompt-bar__row-check"
                        data-on={row.key === selectedKey ? "" : undefined}
                      >
                        <HugeiconsIcon
                          icon={Tick02Icon}
                          size={13}
                          strokeWidth={2.5}
                        />
                      </span>
                    </>
                  ) : null}
                </button>
              ))}
              {list.length === 0 ? (
                <div className="prompt-bar__empty">
                  No matches for “{query}”
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      <ElectricBorder
        borderRadius={22}
        active={maxed}
        color="#63dbff"
        glowColor="#3575ff"
        offset={2}
        spread={0.38}
        flicker={0.22}
        glow={0.44}
      >
        <div
          className="prompt-bar__field"
          ref={fieldRef}
          role="presentation"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget || e.target === inputRef.current)
              closeMenus();
          }}
          onClick={(e) => {
            if (!e.target.closest("button,select,label")) focusInput();
          }}
        >
          {voice.listening && (
            <button className="link" onClick={voice.stop}>
              Listening… Stop dictation
            </button>
          )}
          {voice.warning && <p role="alert">{voice.warning}</p>}
          {error && <p role="alert">{error}</p>}
          {(loading || file) && (
            <div className="prompt-bar__chips">
              <span className="prompt-bar__chip">
                {loading ? (
                  <LoaderCircle className="spin" />
                ) : file.image ? (
                  <img src={file.image} alt="Attachment preview" />
                ) : (
                  <FileText />
                )}
                <span className="prompt-bar__chip-name">
                  {file?.name || progress || "Reading file…"}
                </span>
                <button
                  type="button"
                  className="prompt-bar__chip-x"
                  disabled={busy}
                  aria-label="Remove attachment"
                  onClick={() => {
                    clear();
                    focusInput();
                  }}
                >
                  <X />
                </button>
              </span>
            </div>
          )}
          <textarea
            ref={inputRef}
            className="prompt-bar__input"
            rows={1}
            value={draft}
            placeholder="Ask anything"
            maxLength={2000}
            readOnly={busy}
            aria-label="Message"
            aria-autocomplete="list"
            aria-controls={open ? menuId : undefined}
            aria-activedescendant={
              open && list.length ? `${menuId}-${cursor}` : undefined
            }
            onChange={(e) => {
              setDraft(e.target.value);

              setDismissed(false);
              closeMenus();
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />

          <div className="prompt-bar__bar">
            <button
              type="button"
              className="prompt-bar__tool"
              aria-label="Add files and sources"
              disabled={busy}
              aria-haspopup="listbox"
              aria-expanded={plusOpen}
              data-on={plusOpen ? "" : undefined}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setDismissed(true);
                setActive(0);
                setMenu(plusOpen ? null : "at");
                focusInput();
              }}
            >
              <HugeiconsIcon icon={PlusSignIcon} size={20} strokeWidth={2} />
            </button>

            <button
              type="button"
              className="prompt-bar__pick"
              disabled={busy || !models.length}
              aria-description="Choose model"
              title="Choose model"
              aria-haspopup="listbox"
              aria-expanded={modelOpen}
              data-on={modelOpen ? "" : undefined}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => togglePicker("model", models, model?.id)}
            >
              <span>
                {model?.name || (models.length ? "Unavailable" : "Default")}
              </span>
              <HugeiconsIcon icon={ArrowDown01Icon} size={14} strokeWidth={2} />
            </button>

            <button
              type="button"
              className="prompt-bar__pick"
              aria-label="Choose effort"
              disabled={busy}
              title="Response detail"
              aria-description={level}
              data-max={maxed ? "" : undefined}
              aria-haspopup="dialog"
              aria-expanded={effortOpen}
              aria-controls={effortOpen ? menuId : undefined}
              data-on={effortOpen ? "" : undefined}
              onClick={() => {
                setDismissed(true);
                setMenu(effortOpen ? null : "effort");
                if (effortOpen) focusInput();
              }}
            >
              <svg
                className="effort-bars"
                viewBox="0 0 18 16"
                aria-hidden="true"
              >
                {efforts.map((label, i) => (
                  <rect
                    key={label}
                    x={1 + i * 6}
                    y={11 - i * 5}
                    width="4"
                    height={4 + i * 5}
                    rx=".65"
                    stroke="currentColor"
                    strokeWidth="1"
                    fill={i <= effortIndex ? "currentColor" : "none"}
                    opacity={i <= effortIndex ? 1 : 0.55}
                  />
                ))}
              </svg>
              <span>{level}</span>
            </button>

            <span className="prompt-bar__spacer" />
            <button
              type="button"
              className="prompt-bar__pick prompt-persona"
              title={`Persona: ${persona.name}`}
              aria-label={`Persona: ${persona.name}`}
              aria-haspopup="listbox"
              aria-expanded={personaOpen}
              aria-controls={personaOpen ? menuId : undefined}
              data-on={personaOpen ? "" : undefined}
              data-custom={persona.key !== "standard" ? "" : undefined}
              disabled={busy}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => togglePicker("persona", personas, persona.key)}
            >
              <Model />
              <span>{persona.name}</span>
              <HugeiconsIcon icon={ArrowDown01Icon} size={14} strokeWidth={2} />
            </button>
            <button
              className="prompt-bar__tool web-tool"
              onFocus={() => {
                setDismissed(true);
                closeMenus();
              }}
              type="button"
              aria-label="Web search"
              aria-pressed={web}
              title={web ? "Turn web search off" : "Turn web search on"}
              disabled={busy}
              onClick={() => {
                closeMenus();
                chat.setWeb(!web);
              }}
            >
              <HugeiconsIcon icon={Globe02Icon} size={19} />
            </button>
            <button
              type="button"
              className="prompt-bar__send"
              disabled={!armed}
              aria-label={busy ? "Stop generation" : "Send message"}
              data-armed={armed ? "" : undefined}
              data-pressed={pressed ? "" : undefined}
              onMouseDown={(e) => e.preventDefault()}
              onPointerDown={down}
              onPointerUp={up}
              onPointerCancel={up}
              onPointerLeave={up}
              onClick={() => {
                if (busy) chat.stop();
                else send();
              }}
            >
              <SendGlyph busy={busy} />
            </button>
          </div>
        </div>
      </ElectricBorder>
      {draft.length > 0 && (
        <small
          className={"prompt-count" + (draft.length >= 1950 ? " danger" : "")}
        >
          {draft.length} / 2000
        </small>
      )}
    </div>
  );
}
