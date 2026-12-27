import { useState } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import Dialog from "./Dialog";
import { useAuth } from "../../hooks/useAuth";
import "./avatar.css";

const gallery = {
  Portraits: {
    pilot: "#93c5fd",
    studio: "#fdba9a",
    scholar: "#b8e1cd",
    artist: "#dfc2fb",
    beard: "#f9ca94",
    curls: "#a5dfef",
    glasses: "#d6d2ff",
    cap: "#ace4c7",
  },
  Animals: { fox: "#ffe2ae", panda: "#97d9ce", cat: "#f3b9b1", owl: "#b6caff" },
  Abstract: {
    orbit: "#172141",
    prism: "#31204e",
    wave: "#16494c",
    bloom: "#602142",
  },
};

const men = {
  beard: { skin: "#d98b60", hair: "#392434", shirt: "#225354" },
  curls: { skin: "#995843", hair: "#211d2c", shirt: "#e7993d" },
  glasses: { skin: "#ffcea0", hair: "#302636", shirt: "#3a4682" },
  cap: { skin: "#bc7451", hair: "#272332", shirt: "#344563" },
};

function MalePortrait({ name }) {
  const { skin, hair, shirt } = men[name];
  return (
    <>
      <path fill={shirt} d="M5 66Q8 49 32 49T59 66Z" />
      <rect fill={skin} x="25" y="41" width="14" height="15" rx="6" />
      <rect fill={skin} x="12" y="27" width="40" height="10" rx="5" />
      <rect fill={skin} x="16" y="10" width="32" height="39" rx="15" />
      <g fill={hair}>
        {name === "beard" && (
          <>
            <path d="M15 30C9 9 21 8 31 8Q42 8 47 3Q53 14 46 17Q50 20 48 30L43 19Q32 23 21 19Z" />
            <path d="M16 30Q21 41 26 38Q32 35 38 38Q44 41 48 30V36C48 57 16 57 16 36Z" />
          </>
        )}
        {name === "curls" && (
          <>
            <path d="M15 30V17H49V30L44 21H20Z" />
            {[
              [17, 17],
              [23, 11],
              [32, 10],
              [41, 11],
              [47, 17],
              [30, 16],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="7" />
            ))}
          </>
        )}
        {name === "glasses" && (
          <>
            <path d="M15 28Q10 8 28 7Q46 4 51 15L48 29L44 20Q32 19 26 14L20 21Z" />
            <path d="M32 37Q28 34 22 40Q28 42 32 39Q36 42 42 40Q36 34 32 37" />
            <path
              fill="none"
              stroke={hair}
              strokeWidth="2.2"
              d="M17 29a6 6 0 1 0 12 0a6 6 0 1 0-12 0M35 29a6 6 0 1 0 12 0a6 6 0 1 0-12 0M29 28h6"
            />
          </>
        )}
        {name === "cap" && (
          <>
            <path d="M15 31V15H49V31L44 20H20Z" />
            <path fill="#ba4238" d="M13 21C13 0 50 0 50 21Z" />
            <path fill="#832a30" d="M13 21Q30 12 56 20L53 23L31 20Z" />
            <path d="M26 45Q32 47 38 45L36 49H28Z" />
          </>
        )}
        <circle cx="23" cy="29" r="2" />
        <circle cx="41" cy="29" r="2" />
      </g>
      <path
        fill="white"
        d={name === "glasses" ? "M28 42Q32 46 36 42Z" : "M26 39Q32 47 38 39Z"}
      />
    </>
  );
}

function Portrait({ name }) {
  if (Object.hasOwn(men, name)) return <MalePortrait name={name} />;
  const skin = {
    pilot: "#ffcfaa",
    studio: "#985644",
    scholar: "#e79b6c",
    artist: "#ffddbd",
  }[name];
  return (
    <>
      <path fill="#232336" d="M10 45V27a22 22 0 0 1 44 0v18Z" />
      <path fill="#303f69" d="M5 67Q7 46 32 46T59 67" />
      <path
        fill={skin}
        d="M26 42v9q6 10 12 0v-9M15 26Q18 11 36 16L49 26v6a17 17 0 0 1-34 0Z"
      />
      <path fill="#232336" d="M13 28Q14 6 35 9Q50 12 51 28L36 18Q30 26 13 28" />
      {name === "pilot" && (
        <path
          d="M10 36V27a22 22 0 0 1 44 0v9"
          stroke="#fff"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {name === "scholar" && (
        <path
          d="M18 31a6 6 0 1 0 12 0a6 6 0 1 0-12 0M34 31a6 6 0 1 0 12 0a6 6 0 1 0-12 0M30 30h4"
          fill="none"
          stroke="#222"
          strokeWidth="2"
        />
      )}
      {name === "artist" && (
        <path fill="#d34d58" d="M10 24C-2 7 40 -2 48 12L51 17Z" />
      )}
      {name === "studio" && <circle cx="33" cy="8" r="10" fill="#232336" />}
      <path
        d="M24 31h.1M40 31h.1"
        stroke="#221d27"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M27 39q5 7 10 0" fill="#fff" />
    </>
  );
}
function Animal({ name }) {
  const fur = {
    fox: "#e56a32",
    panda: "#fafafa",
    cat: "#63506b",
    owl: "#925a32",
  }[name];
  return (
    <>
      {name === "panda" ? (
        <g fill="#232332">
          <circle cx="15" cy="17" r="10" />
          <circle cx="49" cy="17" r="10" />
        </g>
      ) : (
        <path d="M9 32L6 6L28 20H36L58 6L55 32" fill={fur} />
      )}
      <ellipse cx="32" cy="35" rx="25" ry="22" fill={fur} />
      {[22, 42].map((x) => (
        <g key={x}>
          <circle
            cx={x}
            cy={name === "owl" ? 32 : 38}
            r="11"
            fill={name === "panda" ? "#2a2738" : "#fff5de"}
          />
          <circle cx={x} cy="33" r={name === "owl" ? 7 : 4} fill="#211d27" />
          <circle cx={x - 1} cy="32" r="1.4" fill="white" />
        </g>
      ))}
      <path d="M27 41h10l-5 6Z" fill={name === "owl" ? "#ffb944" : "#211d27"} />
    </>
  );
}
function Abstract({ name }) {
  if (name === "orbit")
    return (
      <>
        <circle cx="32" cy="32" r="16" fill="#77adff" />
        <ellipse
          cx="32"
          cy="32"
          rx="30"
          ry="8"
          stroke="#fff"
          strokeWidth="2"
          fill="none"
          transform="rotate(-32 32 32)"
        />
      </>
    );
  if (name === "prism")
    return (
      <>
        <path fill="#bc99ff" d="M32 5L57 48H7Z" />
        <path fill="#ffe1ad" d="M32 5L40 48H22Z" />
      </>
    );
  if (name === "wave")
    return (
      <g fill="none" stroke="#8cf3c9" strokeWidth="4">
        {[20, 30, 40, 50].map((y) => (
          <path key={y} d={`M0 ${y}q16 18 32 0t32 0`} />
        ))}
      </g>
    );
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse
          key={i}
          cx="32"
          cy="18"
          rx="6"
          ry="12"
          fill="#ffacba"
          transform={`rotate(${45 * i} 32 32)`}
        />
      ))}
      <circle cx="32" cy="32" r="9" fill="#ffcf76" />
    </>
  );
}
export default function Avatar({ name = "pilot", size = 36 }) {
  const group =
    Object.values(gallery).find((g) => Object.hasOwn(g, name)) ||
    gallery.Portraits;
  return (
    <svg
      className="visitor-avatar"
      data-avatar={name}
      aria-hidden="true"
      viewBox="0 0 64 64"
      style={{ width: size, height: size, background: group[name] }}
    >
      {group === gallery.Portraits ? (
        <Portrait name={name} />
      ) : group === gallery.Animals ? (
        <Animal name={name} />
      ) : (
        <Abstract name={name} />
      )}
    </svg>
  );
}
export function AvatarPicker() {
  const { user, saveAvatar } = useAuth();
  const [open, setOpen] = useState(false);
  const [choice, select] = useState(user.avatar);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => setOpen(false);
  async function save() {
    setBusy(true);
    try {
      await saveAvatar(choice);
      close();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="outline"
        disabled={busy}
        onClick={() => {
          select(user.avatar);
          setError("");
          setOpen(true);
        }}
      >
        <Avatar name={user.avatar} />
        Customize avatar
      </button>
      {open &&
        createPortal(
          <Dialog title="Customize avatar" onClose={close}>
            <div className="avatar-picker">
              <Avatar size={74} name={choice} />
              {Object.entries(gallery).map(([label, items]) => (
                <fieldset disabled={busy} key={label}>
                  <legend>{label}</legend>
                  {Object.keys(items).map((name) => (
                    <button
                      key={name}
                      aria-label={name}
                      title={name}
                      aria-pressed={name === choice}
                      onClick={() => select(name)}
                    >
                      <Avatar size={46} name={name} />
                      {name === choice && <Check size={16} />}
                    </button>
                  ))}
                </fieldset>
              ))}
              {error && <small role="alert">{error}</small>}
              <div>
                <button disabled={busy} onClick={() => select("pilot")}>
                  Reset to default
                </button>
                <button disabled={busy} onClick={close}>
                  Cancel
                </button>
                <button disabled={busy} className="primary" onClick={save}>
                  {busy ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </Dialog>,
          document.querySelector(".workspace"),
        )}
    </>
  );
}
