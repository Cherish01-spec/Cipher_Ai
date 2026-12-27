import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Ellipsis,
  Pin,
  PinOff,
  Trash2,
  Pencil,
  Share2,
} from "lucide-react";

export default function ConversationOptions({ chat, row, toolbar = false }) {
  const id = useId();
  const trigger = useRef(null);
  const menu = useRef(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const label = toolbar ? "More options" : "Conversation options";

  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    if (!open) return;
    const panel = menu.current;
    const anchor = trigger.current;
    const place = () => {
      const box = anchor.getBoundingClientRect();
      if (!box.width || box.bottom < 0 || box.top > innerHeight) {
        panel.hidePopover();
        return;
      }
      const below = innerHeight - box.bottom - 12;
      const above = box.top - 12;
      const up = below < panel.scrollHeight + 4 && above > below;
      panel.style.maxHeight = Math.max(above, below) + "px";
      panel.style.left =
        Math.max(
          8,
          Math.min(
            innerWidth - panel.offsetWidth - 8,
            toolbar ? box.right - panel.offsetWidth : box.left - 8,
          ),
        ) + "px";
      panel.style.top =
        (up ? box.top - panel.offsetHeight - 4 : box.bottom + 4) + "px";
    };
    const observer = new ResizeObserver(place);
    observer.observe(panel);
    const stop = new AbortController();
    window.addEventListener("resize", place, { signal: stop.signal });
    window.addEventListener("scroll", place, {
      capture: true,
      signal: stop.signal,
    });
    // beforetoggle fires while the browser still considers the panel hidden.
    const frame = requestAnimationFrame(() => {
      if (!panel.matches(":popover-open")) return;
      place();
      panel.querySelector("button")?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(frame);
      stop.abort();
      observer.disconnect();
    };
  }, [open, toolbar]);

  function close() {
    menu.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  }
  function keys(e) {
    const items = Array.from(menu.current.querySelectorAll("button"));
    const index = items.indexOf(e.target);
    const next = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index + items.length - 1) % items.length,
      Home: 0,
      End: items.length - 1,
    }[e.key];
    if (e.key === "Escape" || e.key === "Tab") {
      e.stopPropagation();
      if (e.key === "Escape") e.preventDefault();
      close();
    } else if (next !== undefined) {
      e.preventDefault();
      items[next].focus();
    }
  }
  async function choose(action) {
    if (busy) return;
    if (typeof action === "string") {
      close();
      chat.setAction({ type: action, row });
      return;
    }
    setBusy(true);
    try {
      await chat.update(row.id, action);
      if (menu.current?.matches(":popover-open")) close();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const actions = [
    ["Rename", Pencil, "rename"],
    row.pinned
      ? ["Unpin", PinOff, { pinned: false }]
      : ["Pin", Pin, { pinned: true }],
    ["Share", Share2, "share"],
    row.archived
      ? ["Restore", ArchiveRestore, { archived: false }]
      : ["Archive", Archive, { archived: true }],
    ["Delete", Trash2, "delete"],
  ];
  return (
    <>
      <button
        className="icon"
        ref={trigger}
        title={label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        popoverTarget={id}
        disabled={toolbar && (chat.pending || chat.loading)}
        onClick={() => setError("")}
      >
        <Ellipsis />
      </button>
      <div
        ref={menu}
        id={id}
        role="menu"
        aria-label={row.title || "Conversation"}
        popover="auto"
        className="conversation-options"
        onBeforeToggle={(e) => setOpen(e.newState === "open")}
        onKeyDown={keys}
      >
        {open &&
          actions.map(([name, Icon, action]) => (
            <button
              key={name}
              role="menuitem"
              tabIndex={-1}
              aria-disabled={busy}
              className={action === "delete" ? "danger" : undefined}
              onClick={() => choose(action)}
            >
              <Icon />
              {name}
            </button>
          ))}
        {error && <small role="alert">{error}</small>}
      </div>
    </>
  );
}
