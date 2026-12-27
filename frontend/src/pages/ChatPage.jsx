import { useAuth } from "../hooks/useAuth";
import { usePageReady } from "../components/ui/CipherLoader";
import ConversationOptions from "../components/layout/ConversationOptions";
import WorkspaceDialogs from "../components/layout/WorkspaceDialogs";
import { ChevronDown, Share, SquarePen, PanelLeft } from "lucide-react";
import "../styles/workspace.css";
import { useState, useEffect, useRef } from "react";
import Atmosphere from "../components/atmosphere/Atmosphere";
import { useAtmosphere } from "../components/atmosphere/useAtmosphere";
import { Menu } from "../components/ui/Icons";
import { useChat } from "../hooks/useChat";
import Sidebar from "../components/layout/Sidebar";
import MessageList from "../components/chat/MessageList";
import Composer from "../components/chat/Composer";
export default function ChatPage() {
  const { offline, visitor } = useAuth();

  const field = useRef(null);
  const sky = useAtmosphere();
  const chat = useChat(visitor, sky.signal);
  usePageReady(!chat.initializing);
  const open = chat.open;
  const [collapsed, setCollapsed] = useState(
    () => localStorage.cipher_collapsed === "true",
  );
  useEffect(() => {
    localStorage.cipher_collapsed = String(collapsed);
  }, [collapsed]);
  useEffect(() => {
    function shortcut(e) {
      if (document.querySelector("dialog[open], :popover-open")) return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === "k") {
        e.preventDefault();
        if (innerWidth < 850) setDrawer(true);
        else setCollapsed(false);
        requestAnimationFrame(() =>
          document.querySelector(".chat-search")?.focus(),
        );
      } else if (e.altKey && (key === "n" || key === "m")) {
        e.preventDefault();
        if (key === "n") open();
        setDrawer(false);
        requestAnimationFrame(() =>
          document.querySelector(".prompt-bar__input")?.focus(),
        );
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [open]);
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    if (chat.action?.type === "rename") {
      if (innerWidth < 850) setDrawer(true);
      else setCollapsed(false);
    }
  }, [chat.action]);
  useEffect(() => {
    function escape(e) {
      if (
        e.key === "Escape" &&
        !document.querySelector("dialog[open]") &&
        !e.target.closest(
          ".rename, .conversation-options, [aria-expanded=true]",
        )
      )
        setDrawer(false);
    }
    const desktop = matchMedia("(min-width:850px)");
    const reset = () => setDrawer(false);
    desktop.addEventListener("change", reset);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("keydown", escape);
      desktop.removeEventListener("change", reset);
    };
  }, []);
  return (
    <div
      className={
        "workspace" +
        (collapsed ? " collapsed" : "") +
        (!chat.loading && !chat.plan && !chat.thread.messages.length
          ? " empty"
          : "")
      }
    >
      <Sidebar
        collapse={() => setCollapsed(true)}
        chat={chat}
        visible={drawer}
        close={() => setDrawer(false)}
      />
      <main inert={drawer}>
        {offline && (
          <div role="status" className="visitor-offline">
            Reconnecting to your demo session…
          </div>
        )}
        <header className="between">
          <button
            className="mobile icon"
            aria-label="Open sidebar"
            onClick={() => setDrawer(true)}
          >
            <Menu />
          </button>
          {collapsed && (
            <button
              className="icon desktop"
              aria-label="Expand sidebar"
              onClick={() => setCollapsed(false)}
            >
              <PanelLeft />
            </button>
          )}
          <button
            aria-label="Choose workspace model"
            className="top-model"
            disabled={chat.pending || !chat.models.length}
            onClick={() => chat.setAction({ type: "models" })}
          >
            {chat.model?.name || "Cipher AI"}
            {!!chat.models.length && <ChevronDown />}
          </button>
          <h2>{chat.thread.id ? chat.thread.title : ""}</h2>
          {chat.thread.parentId &&
            chat.history?.some((row) => row.id === chat.thread.parentId) && (
              <button
                className="link original"
                onClick={() =>
                  chat.open(
                    chat.history.find((row) => row.id === chat.thread.parentId),
                  )
                }
              >
                Original
              </button>
            )}
          {chat.thread.id ? (
            <>
              <button
                className="share-button"
                disabled={chat.pending || chat.loading}
                onClick={() =>
                  chat.setAction({ type: "share", row: chat.thread })
                }
                aria-label="Share"
              >
                <Share />
                <span>Share</span>
              </button>
              <ConversationOptions chat={chat} row={chat.thread} toolbar />
            </>
          ) : (
            <button
              className="icon"
              aria-label="Start new conversation"
              onClick={() => chat.open()}
            >
              <SquarePen />
            </button>
          )}
        </header>
        {visitor && (
          <small className="public-demo">
            Shared public demo workspace - Avoid sensitive information
            {chat.syncError && " - Reconnecting-"}
          </small>
        )}
        <MessageList chat={chat} greetingEvent={sky.greetingEvent} />
        {chat.error && (
          <p className="chat-error" role="alert">
            {chat.error}{" "}
            <button className="link" onClick={() => chat.open()}>
              New chat
            </button>
          </p>
        )}
        <Atmosphere field={field} sky={sky} />
        <Composer key={chat.revision} chat={chat} fieldRef={field} />
        {(chat.loading || chat.plan || !!chat.thread.messages.length) && (
          <small className="caution">
            Cipher can make mistakes. Check important details.
          </small>
        )}
      </main>
      {chat.action && chat.action.type !== "rename" && (
        <WorkspaceDialogs
          sky={{
            ...sky,
            previewTheme(id) {
              setDrawer(false);
              sky.previewTheme(id);
            },
          }}
          key={chat.action.type}
          chat={chat}
        />
      )}
    </div>
  );
}
