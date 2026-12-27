import Avatar from "../ui/Avatar";
import { useAuth } from "../../hooks/useAuth";
import { lazy, Suspense } from "react";
import ReplyActions from "./ReplyActions";
import { Pencil, ArrowUpRight } from "lucide-react";
import { useRef, useEffect, useState, useLayoutEffect, memo } from "react";
import { ArrowDown, Check, Copy, User } from "../ui/Icons";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import highlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import Brand from "../ui/Brand";
import { greeting } from "../../utils/greeting";
import ReplyPlan from "./ReplyPlan";

function CopyButton({ text, label }) {
  const [result, setResult] = useState("");
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        typeof text === "function" ? text() : text,
      );
      setResult("Copied");
    } catch {
      setResult("Copy unavailable");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResult(""), 2000);
  }
  return (
    <button
      className="copy"
      title={result || label}
      aria-label={result || label}
      onClick={copy}
    >
      {result === "Copied" ? <Check /> : <Copy />}
      {result || (label === "Copy code" && label)}
    </button>
  );
}
function CodeBlock({ children }) {
  const ref = useRef(null);
  const language = children?.props?.className?.match(/language-([\w+-]+)/)?.[1];
  return (
    <div className="code">
      <div className="between">
        <small>{language || "Code"}</small>
        <CopyButton text={() => ref.current.innerText} label="Copy code" />
      </div>
      <pre ref={ref}>{children}</pre>
    </div>
  );
}
function RemoteImage({ src, alt }) {
  const [load, setLoad] = useState(false);
  return load ? (
    <a href={src} target="_blank" rel="noreferrer">
      <img
        className="attachment"
        loading="lazy"
        referrerPolicy="no-referrer"
        src={src}
        alt={alt || "View image"}
      />
    </a>
  ) : (
    <button className="link" title={src} onClick={() => setLoad(true)}>
      Load external image · {alt || src}
    </button>
  );
}
const components = {
  pre: CodeBlock,
  a: ({ href, children }) =>
    /^https?:\/\//i.test(href || "") ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  img: ({ src, alt }) =>
    /^https:\/\//i.test(src || "") ? (
      <RemoteImage key={src} src={src} alt={alt} />
    ) : null,
  table: ({ children }) => (
    <div className="table-scroll" tabIndex={0}>
      <table>{children}</table>
    </div>
  ),
};
const MathAnswer = lazy(() => import("./MathAnswer"));
export const Answer = memo(function Answer({ text }) {
  const plain = (
    <Markdown
      remarkPlugins={[gfm]}
      rehypePlugins={[highlight]}
      components={components}
      skipHtml
    >
      {text}
    </Markdown>
  );
  return (
    <div className="markdown">
      {text?.includes("$") ? (
        <Suspense fallback={plain}>
          <MathAnswer
            text={text}
            components={components}
            gfm={gfm}
            highlight={highlight}
          />
        </Suspense>
      ) : (
        plain
      )}
    </div>
  );
});
function promptText(message) {
  return (message.content || "")
    .replace(/^\[System Override: .*?\]\n\n/, "")
    .split("\n\n[User's Message]: ")
    .at(-1);
}

function Message({ message, chat, previous, latest, preview, index }) {
  const editing = chat.edit?.index === index && !chat.pending;
  const cancel = () => chat.setEdit(null);
  const auth = useAuth();
  const user = message.role === "user";
  const mine = !auth.visitor || message.mine;
  return (
    <article className={"message " + (user ? "mine" : "")}>
      {user && auth.visitor && (
        <Avatar size={30} name={mine ? auth.user.avatar : message.avatar} />
      )}
      <div className="actions">
        {user ? <User /> : <Brand symbol decorative size={22} />}
        <strong>{user ? (mine ? "You" : "Visitor") : "Cipher AI"}</strong>
        {!preview && (
          <small>
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </small>
        )}
      </div>
      {message.image && (
        <img
          loading="lazy"
          className="attachment"
          src={message.image}
          alt="Uploaded image"
        />
      )}
      {user ? (
        <>
          {message.file?.name && (
            <small className="pdf-tag">{message.file.name}</small>
          )}
          {editing ? (
            <form
              className="inline-edit"
              onSubmit={(e) => {
                e.preventDefault();
                const text = chat.edit.text.trim();
                if (text) chat.send(text, message.file, chat.web, null, index);
              }}
            >
              <textarea
                autoFocus
                aria-label="Edit prompt"
                rows={3}
                maxLength={2000}
                value={chat.edit.text}
                onChange={(e) => chat.setEdit({ index, text: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Escape") cancel();
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                    e.currentTarget.form.requestSubmit();
                }}
              />
              <div className="actions">
                <small>
                  {auth.visitor && index === chat.thread.messages.length - 2
                    ? "Updates this shared turn"
                    : "Opens a new branch · Original kept"}
                </small>
                <button type="button" className="outline" onClick={cancel}>
                  Cancel
                </button>
                <button className="primary" disabled={!chat.edit.text.trim()}>
                  Send revision
                </button>
              </div>
            </form>
          ) : (
            <>
              <p>{promptText(message) || "Attachment"}</p>
              <div className="actions tools">
                <CopyButton label="Copy" text={promptText(message)} />
                {mine && (
                  <button
                    className="icon"
                    aria-label="Edit and resubmit"
                    title="Edit"
                    disabled={chat.pending}
                    onClick={() =>
                      chat.setEdit({ index, text: promptText(message) })
                    }
                  >
                    <Pencil />
                  </button>
                )}
              </div>
            </>
          )}
        </>
      ) : (
        <>
          {preview && <ReplyPlan plan={chat.plan} />}
          {message.content && <Answer text={message.content} />}
          {message.searchUnavailable && (
            <small>
              Web search returned no sources. This answer may lack current
              information.
            </small>
          )}
          {message.sources?.length > 0 && (
            <details className="sources">
              <summary>Search sources · {message.sources.length}</summary>
              {message.sources
                .filter((url) => /^https?:\/\//i.test(url))
                .map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer">
                    {url}
                    <ArrowUpRight />
                  </a>
                ))}
            </details>
          )}
          {!preview && (
            <div className="actions tools">
              <CopyButton label="Copy text" text={message.content} />
              <ReplyActions {...{ chat, index, message, previous, latest }} />
            </div>
          )}
        </>
      )}
    </article>
  );
}
function Welcome({ greetingEvent }) {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const field = document.querySelector(".prompt-bar__input");
    const refresh = () => {
      if (!field?.value || document.activeElement !== field)
        setHour(new Date().getHours());
    };
    const timer = setInterval(refresh, 30000);
    field?.addEventListener("blur", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      field?.removeEventListener("blur", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const [title, subtitle] = greeting(hour, greetingEvent);
  return (
    <div className="welcome">
      <h1>
        <Brand symbol size={36} />
        {title}
      </h1>
      <p>{subtitle}</p>
    </div>
  );
}

function nearEnd(el) {
  return el.scrollHeight - el.scrollTop - el.clientHeight < 24;
}
export default function MessageList({ chat, greetingEvent }) {
  const pane = useRef(null);
  const [below, setBelow] = useState(false);
  const messages = chat.thread.messages;
  // Only the temporary reply has a progress panel.
  const turns = chat.plan
    ? [...messages, { role: "assistant", content: chat.partial }]
    : messages;
  function bottom() {
    const el = pane.current;
    follow.current = true;
    el.scrollTop = el.scrollHeight;
    setBelow(false);
  }
  const id = chat.thread.id;
  const positions = chat.positions;
  const follow = useRef(true);
  const lastId = useRef(null);
  useLayoutEffect(() => {
    if (chat.loading) return;
    const el = pane.current;
    // A new chat receives its ID at the end of its first streamed answer.
    const finishing = !lastId.current && id && !follow.current;
    if (!finishing) el.scrollTop = positions.current.get(id) ?? el.scrollHeight;
    lastId.current = id;
    follow.current = nearEnd(el);
    setBelow(!follow.current);
  }, [id, chat.loading, positions]);
  useLayoutEffect(() => {
    if (follow.current) bottom();
  }, [messages, chat.partial, chat.pending]);
  return (
    <div className="feed">
      <div
        ref={pane}
        className="scroll"
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current = nearEnd(el);
          if (id && !chat.loading) positions.current.set(id, el.scrollTop);
          setBelow(!follow.current);
        }}
      >
        {chat.loading ? (
          <p className="loading" role="status">
            <Brand symbol decorative />
            Loading conversation…
          </p>
        ) : !turns.length && !chat.thread.incoming ? (
          <Welcome key={chat.revision} greetingEvent={greetingEvent} />
        ) : (
          <div className="turns">
            {turns.map((message, i) => (
              <Message
                key={chat.revision + "-" + i}
                index={i}
                message={message}
                chat={chat}
                preview={i === messages.length}
                previous={messages[i - 1]}
                latest={!chat.pending && i === messages.length - 1}
              />
            ))}
            {!chat.pending && chat.thread.incoming && (
              <p role="status" className="public-demo">
                Visitor asked {promptText({ content: chat.thread.incoming })}{" "}
                &mdash; generating a reply...
              </p>
            )}
          </div>
        )}
      </div>
      {below && (
        <button
          aria-label="Scroll to bottom"
          className="icon down"
          onClick={bottom}
        >
          <ArrowDown />
        </button>
      )}
    </div>
  );
}
