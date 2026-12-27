import AtmosphereSettings from "../atmosphere/AtmosphereSettings";
import { AvatarPicker } from "../ui/Avatar";
import { useEffect, useState } from "react";
import {
  SlidersHorizontal,
  CloudMoon,
  UserRound,
  Database,
  Sparkles,
  Download,
  LogOut,
  ArrowUpRight,
  Keyboard,
  Check,
} from "lucide-react";
import { chatApi } from "../../api/chatApi";
import { useAuth } from "../../hooks/useAuth";
import Dialog from "../ui/Dialog";
import { personas } from "../chat/Composer";

function download(rows) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
  );
  link.download = "cipher-history.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function Settings({ chat, run, sky }) {
  const { user, visitor, logout } = useAuth();
  const [tab, setTab] = useState("General");
  return (
    <div className="preferences">
      <nav aria-label="Settings sections">
        {Object.entries({
          General: SlidersHorizontal,
          "Appearance & Atmosphere": CloudMoon,
          Personalization: Sparkles,
          "Data and privacy": Database,
          Account: UserRound,
        }).map(([name, Icon]) => (
          <button
            key={name}
            aria-pressed={name === tab}
            onClick={() => setTab(name)}
          >
            <Icon />
            {name}
          </button>
        ))}
      </nav>
      <section key={tab} aria-label={tab}>
        <h3>{tab}</h3>
        {tab === "Appearance & Atmosphere" && (
          <AtmosphereSettings sky={sky} close={() => chat.setAction(null)} />
        )}
        {tab === "General" && (
          <>
            <label>
              <span>
                Reply language<small>Applies to future replies.</small>
              </span>
              <select
                defaultValue={localStorage.cipher_language || ""}
                onChange={(e) =>
                  (localStorage.cipher_language = e.target.value)
                }
              >
                <option value="">Match my message</option>
                {[
                  "English",
                  "Hindi",
                  "Spanish",
                  "French",
                  "German",
                  "Japanese",
                  "Portuguese",
                  "Odia",
                ].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <label>
              <span>
                Default response detail<small>For new conversations.</small>
              </span>
              <select
                defaultValue={localStorage.cipher_effort || "Medium"}
                onChange={(e) => {
                  localStorage.cipher_effort = e.target.value;
                  if (!chat.thread.id) chat.setEffort(e.target.value);
                }}
              >
                {["Low", "Medium", "High"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <details>
              <summary>
                <Keyboard /> Keyboard shortcuts
              </summary>
              {[
                ["New chat", "Alt + N"],
                ["Search chats", "Ctrl / ⌘ + K"],
                ["Focus message", "Alt + M"],
                ["Send", "Enter"],
                ["New line", "Shift + Enter"],
                ["Send revision", "Ctrl / ⌘ + Enter"],
                ["Cancel", "Esc"],
              ].map(([name, key]) => (
                <p className="between" key={name}>
                  {name}
                  <kbd>{key}</kbd>
                </p>
              ))}
            </details>
          </>
        )}
        {tab === "Personalization" && (
          <>
            <label>
              Default persona
              <select
                defaultValue={localStorage.cipher_persona || "standard"}
                onChange={(e) => {
                  localStorage.cipher_persona = e.target.value;
                  if (!chat.thread.id) chat.setPersona(e.target.value);
                }}
              >
                {personas.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="instructions">
              Custom instructions for this session
              <textarea
                rows={5}
                maxLength={1400}
                value={chat.instructions}
                placeholder="How should Cipher respond?"
                onChange={(e) => {
                  sessionStorage.cipher_instructions = e.target.value;
                  chat.setInstructions(e.target.value);
                }}
              />
            </label>
            <small>Sent with each new message in this tab.</small>
          </>
        )}
        {tab === "Data and privacy" && (
          <>
            <p>
              Export {visitor ? "all shared demo chats" : "your saved chats"},
              including archived chats and attachments. Keep the downloaded file
              private.
            </p>
            <button
              className="outline"
              disabled={!chat.history?.length}
              onClick={() =>
                run(async () => {
                  const rows = [];
                  for (const row of chat.history)
                    rows.push(await chatApi.getConversation(row.id));
                  download(rows);
                })
              }
            >
              <Download />
              Export conversations
            </button>
            <p>
              Use conversation options to archive, permanently delete or revoke
              a shared link.
            </p>
          </>
        )}
        {tab === "Account" && (
          <>
            <strong>{user.name}</strong>
            <small>{user.email}</small>
            {visitor && <AvatarPicker />}
            <p>Cipher AI is maintained by Cherish Kumar Satpathy.</p>
            <a
              className="outline"
              href="https://www.cherishkumarsatpathy.me/#contact"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ArrowUpRight aria-hidden="true" />
              Contact developer
            </a>
            <button className="outline danger" onClick={logout}>
              <LogOut />
              Sign out
            </button>
          </>
        )}
      </section>
    </div>
  );
}

export default function WorkspaceDialogs({ chat, sky }) {
  const { type, row } = chat.action;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const [status, setStatus] = useState("");
  const close = () => chat.setAction(null);
  async function run(fn) {
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={
        {
          settings: "Account settings",
          delete: "Delete conversation?",
          share: "Share conversation",
          models: "Choose model",
        }[type]
      }
      onClose={close}
    >
      <fieldset
        className="workspace-options"
        data-section={type}
        disabled={busy}
      >
        {type === "settings" && <Settings {...{ chat, run, sky }} />}
        {type === "models" && <ModelChoices chat={chat} close={close} />}
        {type === "delete" && (
          <>
            <p>
              “{row.title}” and its share link will be permanently deleted
              {chat.shared ? " for all visitors" : ""}.
            </p>
            <button
              className="outline danger"
              onClick={() =>
                run(async () => {
                  await chat.remove(row.id);
                  close();
                })
              }
            >
              Delete
            </button>
            <button className="outline" onClick={close}>
              Cancel
            </button>
          </>
        )}
        {type === "share" && (
          <>
            <p>
              Anyone with the link can read this chat’s current text for seven
              days. Answers may include sensitive details from files. Creating a
              new link replaces the previous one.
            </p>
            {link ? (
              <>
                <input
                  aria-label="Share link"
                  readOnly
                  value={link}
                  onFocus={(e) => e.target.select()}
                />
                <button
                  className="primary"
                  onClick={() =>
                    run(async () => {
                      await navigator.clipboard.writeText(link);
                      setStatus("Copied");
                    })
                  }
                >
                  Copy link
                </button>
              </>
            ) : (
              <button
                className="primary"
                onClick={() =>
                  run(async () => {
                    const data = await chatApi.share(row.id);
                    setLink(
                      location.origin +
                        location.pathname +
                        "#share/" +
                        encodeURIComponent(row.id) +
                        "/" +
                        data.token,
                    );
                    setStatus("");
                  })
                }
              >
                Create link
              </button>
            )}
            <button
              className="outline"
              onClick={() =>
                run(async () => {
                  await chatApi.share(row.id, true);
                  setLink("");
                  setStatus("Sharing disabled");
                })
              }
            >
              Revoke link
            </button>
            <small role="status">{status}</small>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </Dialog>
  );
}
function ModelChoices({ chat, close }) {
  const [rows, setRows] = useState(chat.models);
  useEffect(() => {
    chatApi
      .details()
      .then((d) => {
        if (Array.isArray(d) && d.length) setRows(d);
      })
      .catch(() => {});
  }, []);
  return rows.map((m) => (
    <button
      key={m.id}
      disabled={!m.available}
      onClick={() => {
        chat.setModel(m.id);
        close();
      }}
    >
      <span>
        {m.name}
        <small>
          {m.description} · {m.images ? "Images + text" : "Text"}
          {!m.available ? " · Unavailable" : ""}
        </small>
        {m.model && (
          <small>
            {m.provider} · {m.model}
          </small>
        )}
      </span>
      {m.id === chat.model?.id && <Check />}
    </button>
  ));
}
