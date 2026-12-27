import Avatar from "../ui/Avatar";
import ConversationOptions from "./ConversationOptions";
import { useMemo, useState, useEffect } from "react";
import {
  PanelLeft,
  SquarePen,
  Search,
  Archive,
  Settings,
  X,
  Pin,
  Check,
} from "lucide-react";
import Brand from "../ui/Brand";
import { useAuth } from "../../hooks/useAuth";
function highlight(text, query) {
  const at = text.toLowerCase().indexOf(query.toLowerCase());
  if (!query || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}
function Rename({ chat, row }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="rename"
      onSubmit={async (e) => {
        e.preventDefault();
        const value = e.target.elements.title.value.trim();
        if (!value) return;
        setBusy(true);
        try {
          await chat.rename(row.id, value);
          chat.setAction(null);
        } catch (e) {
          setError(e.message);
          setBusy(false);
        }
      }}
    >
      <input
        name="title"
        autoFocus
        required
        maxLength={120}
        aria-label="Conversation name"
        defaultValue={row.title}
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => {
          if (e.key === "Escape") chat.setAction(null);
        }}
      />
      <button className="icon" aria-label="Save changes" disabled={busy}>
        <Check />
      </button>
      <button
        className="icon"
        type="button"
        aria-label="Cancel"
        onClick={() => chat.setAction(null)}
      >
        <X />
      </button>
      {error && <small role="alert">{error}</small>}
    </form>
  );
}
function groupHistory(rows, query) {
  const day = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const today = day(new Date());
  const groups = [
    "Pinned",
    "Today",
    "Yesterday",
    "Previous 7 days",
    "Previous 30 days",
    "Older",
  ].map((name) => ({ name, items: [] }));
  const matches = (value) =>
    value?.toLowerCase().includes(query.trim().toLowerCase());
  for (const row of rows || []) {
    if (
      query &&
      !matches(row.title) &&
      !row.messages?.some((m) => matches(m.content))
    )
      continue;
    const age = (today - day(new Date(row.updatedAt))) / 86400000;
    groups[
      row.pinned
        ? 0
        : age <= 0
          ? 1
          : age === 1
            ? 2
            : age <= 7
              ? 3
              : age <= 30
                ? 4
                : 5
    ].items.push(row);
  }
  return groups.filter((group) => group.items.length);
}
export default function Sidebar({ chat, visible, close, collapse }) {
  const [query, setQuery] = useState("");
  const [archive, setArchive] = useState(false);
  const { action, setAction } = chat;
  useEffect(() => {
    if (action?.type === "rename") {
      setQuery("");
      setArchive(!!action.row.archived);
    }
  }, [action]);
  const groups = useMemo(
    () =>
      groupHistory(
        chat.history?.filter((r) => !!r.archived === archive),
        query.trim(),
      ),
    [chat.history, query, archive],
  );
  const { user, visitor } = useAuth();

  function select(row) {
    if (!row) {
      setQuery("");
      setArchive(false);
    }
    chat.open(row);
    close();
  }
  return (
    <>
      {visible && (
        <button className="scrim" aria-label="Hide sidebar" onClick={close} />
      )}
      <aside className={visible ? "visible" : ""}>
        <div className="between">
          <Brand />
          <button
            className="icon desktop"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            onClick={collapse}
          >
            <PanelLeft />
          </button>
          <button
            className="icon mobile"
            aria-label="Close sidebar"
            onClick={close}
          >
            <X />
          </button>
        </div>
        <button className="outline" onClick={() => select()}>
          <SquarePen /> New chat
        </button>
        <div className="search-box">
          <Search />
          <input
            className="chat-search"
            type="search"
            aria-label="Search conversations"
            placeholder="Search chats"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {!query && <kbd>Ctrl K</kbd>}
        </div>
        {archive && (
          <button className="link" onClick={() => setArchive(false)}>
            ← All chats
          </button>
        )}
        <div className="history">
          {chat.historyError ? (
            <button className="link" onClick={chat.reload}>
              Retry loading history
            </button>
          ) : chat.history === null ? (
            <p>{chat.error ? "Unable to load history." : "Loading history…"}</p>
          ) : chat.history.length === 0 ? (
            <p>No recent chats</p>
          ) : !groups.length ? (
            <p>
              {query
                ? "No matching chats"
                : archive
                  ? "No archived chats"
                  : "No recent chats"}
            </p>
          ) : (
            groups.map((group) => (
              <section key={group.name}>
                <small>{group.name}</small>
                {group.items.map((row) => (
                  <div
                    key={row.id}
                    className={
                      "row " + (row.id === chat.thread.id ? "active" : "")
                    }
                  >
                    {action?.type === "rename" && action.row.id === row.id ? (
                      <Rename chat={chat} row={row} />
                    ) : (
                      <>
                        <button
                          className="select-row"
                          aria-current={
                            row.id === chat.thread.id ? "page" : undefined
                          }
                          title={row.title}
                          aria-label={row.title || "New chat"}
                          onClick={() => select(row)}
                        >
                          {row.pinned && <Pin />}
                          <span>
                            {highlight(row.title || "New chat", query.trim())}
                            {query.trim() && (
                              <Snippet row={row} query={query.trim()} />
                            )}
                          </span>
                        </button>
                        <ConversationOptions chat={chat} row={row} />
                      </>
                    )}
                  </div>
                ))}
              </section>
            ))
          )}
        </div>
        <button
          className="archive-link"
          aria-pressed={archive}
          onClick={() => {
            setArchive(!archive);
            setQuery("");
          }}
        >
          <Archive />
          Archived chats
        </button>
        <button
          className="profile"
          onClick={() => setAction({ type: "settings" })}
          aria-label="Account settings"
        >
          {visitor ? (
            <Avatar name={user.avatar} />
          ) : (
            <span className="tile">
              {user.name?.charAt(0).toUpperCase() || "C"}
            </span>
          )}
          <span>
            {user.name || "My account"}
            <small>{visitor ? "Shared demo" : user.email}</small>
          </span>
          <Settings />
        </button>
      </aside>
    </>
  );
}
function Snippet({ row, query }) {
  const text = row.messages?.find((m) =>
    m.content?.toLowerCase().includes(query.toLowerCase()),
  )?.content;
  if (!text) return null;
  const start = Math.max(
    0,
    text.toLowerCase().indexOf(query.toLowerCase()) - 9,
  );
  return <small>{highlight(text.slice(start, start + 80), query)}</small>;
}
