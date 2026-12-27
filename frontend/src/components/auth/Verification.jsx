import { useEffect, useState, useRef } from "react";
import { Check, LoaderCircle, ArrowRight } from "lucide-react";
import { authApi } from "../../api/authApi";
import { useAuth } from "../../hooks/useAuth";
import CodeSlots from "./CodeSlots";

const LENGTH = 6;

export default function Verification({
  challenge,
  busy,
  wait,
  feedback,
  resend,
  back,
}) {
  const { signIn } = useAuth();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(() => remaining(challenge));
  const active = useRef(false);
  const timer = useRef();
  const pending = status === "checking" || status === "success";
  useEffect(() => {
    active.current = true;
    const tick = setInterval(() => setSeconds(remaining(challenge)), 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(timer.current);
      active.current = false;
    };
  }, [challenge]);

  async function submit(e) {
    e.preventDefault();
    if (
      busy ||
      status !== "idle" ||
      code.length !== LENGTH ||
      !remaining(challenge)
    )
      return;
    setStatus("checking");
    setError("");
    try {
      const session = await authApi.verifyOtp(challenge.email, code);
      if (!active.current || location.hash !== "#otp") return;
      if (!session?.token)
        throw new Error("Could not start your session. Please sign in again.");
      setStatus("success");
      timer.current = setTimeout(
        () => {
          if (active.current && location.hash === "#otp") signIn(session);
        },
        matchMedia("(prefers-reduced-motion: reduce)").matches ? 100 : 720,
      );
    } catch (err) {
      setStatus(err.status === 401 ? "error" : "idle");
      setError(err.message);
    }
  }
  return (
    <>
      <h1>Check your email</h1>
      <form onSubmit={submit}>
        <fieldset disabled={pending || busy}>
          <p>
            Enter the six-digit code sent to <strong>{challenge.masked}</strong>
            .
          </p>
          <CodeSlots
            length={LENGTH}
            ariaLabel="Verification code"
            autoFocus
            value={code}
            status={status === "checking" ? "idle" : status}
            disabled={
              busy ||
              status === "checking" ||
              (!seconds && status !== "success")
            }
            slotSize={56}
            gap={8}
            accentColor="#58cfff"
            slotColor="#121720"
            inkColor="#a6ccff"
            onChange={(value) => {
              setCode(value);
              setStatus("idle");
              if (value) setError("");
            }}
          />
          <div className="between">
            <small>
              {seconds
                ? "Expires in " +
                  Math.floor(seconds / 60) +
                  ":" +
                  String(seconds % 60).padStart(2, "0")
                : "Code expired"}
            </small>
            <button
              type="button"
              className="link"
              disabled={!!wait}
              onClick={() => {
                setError("");
                resend();
              }}
            >
              {busy ? "Requesting…" : "Resend code"}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {feedback}
          <button
            className="primary"
            disabled={code.length !== LENGTH || !seconds || status !== "idle"}
          >
            {status === "success" ? (
              <>
                <Check />
                Verified
              </>
            ) : pending ? (
              <>
                <LoaderCircle className="spin" />
                Verifying…
              </>
            ) : (
              <>
                Verify code
                <ArrowRight />
              </>
            )}
          </button>
          <button className="link" type="button" onClick={back}>
            Back to login
          </button>
        </fieldset>
      </form>
    </>
  );
}

function remaining(challenge) {
  return Math.max(0, Math.ceil((challenge.until - Date.now()) / 1000));
}
