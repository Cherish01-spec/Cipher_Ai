import { usePageReady } from "../ui/CipherLoader";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, LoaderCircle, ShieldCheck, ShieldAlert, Shield } from "lucide-react";
import { authApi } from "../../api/authApi";
import { useAuth } from "../../hooks/useAuth";
import Brand from "../ui/Brand";
import DemoLogin, { DemoButton } from "./DemoLogin";
import Verification from "./Verification";
import BrandPanel from "./BrandPanel";
import "./auth.css";

const titles = {
  login: "Welcome back",
  register: "Create an account",
  lookup: "Find your account",
};

export default function AuthPage({ otp }) {
  const { expired, signIn } = useAuth();
  const [challenge, setChallenge] = useState(null);
  const [stage, setStage] = useState("login");
  const [mode, setMode] = useState(null);
  const [failed, setFailed] = useState(false);
  const interactive = usePageReady(Boolean(mode) || failed);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    expired ? "Your session ended. Sign in again." : "",
  );
  const [wait, setWait] = useState(0);
  const retryAt = useRef(0);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    const c = new AbortController();
    authApi
      .mode(AbortSignal.any([c.signal, AbortSignal.timeout(15000)]))
      .then((data) => {
        if (!c.signal.aborted) setMode(data);
      })
      .catch(() => {
        if (!c.signal.aborted) {
          setFailed(true);
          setError("Could not load sign-in options. Check your connection.");
        }
      });
    return () => {
      active.current = false;
      c.abort();
    };
  }, [retry]);
  useEffect(() => {
    if (!wait) return;
    const timer = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((retryAt.current - Date.now()) / 1000),
      );
      setWait(remaining);
      if (!remaining) setError("");
    }, 1000);
    return () => clearInterval(timer);
  }, [wait]);
  useEffect(() => {
    if (otp && !challenge) location.replace("#login");
    if (!otp && location.hash !== "#otp") setChallenge(null);
    window.scrollTo({ top: 0, behavior: "instant" });
    function escape(e) {
      if (e.key === "Escape") location.replace(otp ? "#login" : "#top");
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [otp, challenge]);
  useEffect(() => {
    if (!otp || !challenge?.session) return;
    const timer = setTimeout(() => {
      if (location.hash === "#otp") signIn(challenge.session);
    }, 950);
    return () => clearTimeout(timer);
  }, [challenge, otp, signIn]);
  function go(next) {
    setStage(next);
    setError("");
  }
  async function run(task) {
    if (busy || wait) return;
    setError("");
    setBusy(true);
    try {
      await task();
    } catch (err) {
      setError(err.message);
      if (err.status === 429) {
        retryAt.current = Date.now() + err.retryAfter * 1000;
        setWait(err.retryAfter);
      }
    } finally {
      setBusy(false);
    }
  }
  async function issue({ email, name = "", masked }) {
    if (!active.current) return;
    const route = location.hash;
    const start = Date.now();
    if (mode.demo) {
      setChallenge({ demo: true });
      if (!otp) location.hash = "otp";
      const session = await authApi.loginDemo();
      if (!session?.token?.startsWith("visitor."))
        throw new Error("Could not verify the demo session.");
      if (active.current && location.hash === "#otp")
        setChallenge({ demo: true, session });
      return;
    }
    await authApi.requestOtp(email, name);
    const next = { email, masked, expiresIn: 300 };
    if (!active.current || location.hash !== route) return;
    setChallenge({ ...next, until: start + next.expiresIn * 1000 });
    setStage("login");
    if (!otp) location.hash = "otp";
  }
  const verifying = otp && challenge;
  const props = { go, stage, issue, run, setError };
  const feedback = (
    <>
      {error && <p role="alert">{error}</p>}
      {wait > 0 && <small>Try again in {wait}s</small>}
    </>
  );
  return (
    <main className="auth-page">
      <div className="auth-side">
        <header>
          <a href="#top" aria-label="Cipher AI home">
            <Brand />
          </a>
          <a href="#top">
            <ArrowLeft /> Home
          </a>
        </header>
        <div
          className="auth-content"
          key={verifying ? "verify" : "credentials"}
        >
          {!mode ? (
            <>
              {failed ? (
                <>
                  <p role="alert">{error}</p>
                  <button
                    className="outline"
                    onClick={() => {
                      setError("");
                      setFailed(false);
                      setRetry(retry + 1);
                    }}
                  >
                    Retry
                  </button>
                </>
              ) : (
                <p role="status">Loading sign-in options…</p>
              )}
            </>
          ) : verifying && challenge.demo ? (
            <DemoVerification
              verified={Boolean(challenge.session)}
              busy={busy}
              wait={wait}
              feedback={feedback}
              retry={() => run(() => issue({}))}
              back={() => {
                go("login");
                location.replace("#login");
              }}
            />
          ) : verifying ? (
            <Verification
              key={challenge.until}
              challenge={challenge}
              busy={busy}
              wait={wait}
              feedback={feedback}
              resend={() => run(() => issue(challenge))}
              back={() => {
                go("login");
                location.replace("#login");
              }}
            />
          ) : (
            <>
              <h1>{titles[stage]}</h1>
              <LoginForm
                interactive={interactive}
                {...props}
                account={mode.demo}
                busy={busy}
                wait={wait}
                feedback={feedback}
              />
            </>
          )}
        </div>
        <footer>© {new Date().getFullYear()} Cipher AI</footer>
      </div>
      <BrandPanel />
    </main>
  );
}

function DemoVerification({ verified, busy, wait, feedback, retry, back }) {
  const Icon = verified ? ShieldCheck : busy ? Shield : ShieldAlert;
  return (
    <div className="demo-verification">
      <div role="status" aria-live="polite">
        <Icon size={42} strokeWidth={1.5} aria-hidden="true" />
        <h1>{verified ? "Demo verified" : busy ? "Verifying demo access" : "Verification failed"}</h1>
        <p>
          {verified
            ? "Opening the shared workspace?"
            : busy
              ? "Cipher AI is checking a one-time code on the server. No code entry needed."
              : "We couldn?t confirm your demo access."}
        </p>
      </div>
      {feedback}
      {!busy && !verified && (
        <button className="primary" disabled={!!wait} onClick={retry}>
          Try again <ArrowRight />
        </button>
      )}
      {!verified && (
        <button className="link" onClick={back}>
          <ArrowLeft size={16} /> Back to login
        </button>
      )}
    </div>
  );
}

function LoginForm({
  interactive,
  stage,
  go,
  account,
  busy,
  wait,
  feedback,
  run,
  issue,
  setError,
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const input = useRef(null);
  useEffect(() => {
    if (interactive) input.current?.focus();
  }, [stage, interactive]);
  function submit(event, match) {
    event.preventDefault();
    run(async () => {
      if (account) return issue({});
      if (stage === "lookup" && !match) {
        setResults(await authApi.lookupAccount(query.trim()));
        return;
      }
      const target = match?.realEmail || email.trim();
      if (stage === "login" && !(await authApi.lookupAccount(target)).length) {
        go("register");
        setError("No account found. Enter your name to get started.");
        return;
      }
      await issue({
        email: target,
        name: stage === "register" ? name.trim() : "",
        masked:
          match?.maskedEmail ||
          target.slice(0, Math.min(2, target.indexOf("@"))) +
            "••••" +
            target.slice(target.indexOf("@")),
      });
    });
  }
  return (
    <form onSubmit={submit} autoComplete={account ? "off" : "on"}>
      <fieldset disabled={busy}>
        {account ? (
          <DemoLogin />
        ) : stage === "lookup" ? (
          <>
            <label>
              Name or email
              <input
                required
                ref={input}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setResults(null);
                }}
              />
            </label>
            {results?.map((user) => (
              <button
                key={user.realEmail}
                type="button"
                className="result"
                onClick={(e) => submit(e, user)}
              >
                {user.name} <small>{user.maskedEmail}</small>
              </button>
            ))}
            {results?.length === 0 && <p>No accounts found.</p>}
          </>
        ) : (
          <>
            <p>Sign in with a one-time code. No password required.</p>
            {stage === "register" && (
              <label>
                Your name
                <input
                  ref={input}
                  autoComplete="name"
                  required
                  pattern=".*\S.*"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            <label>
              Email address
              <input
                ref={stage === "login" ? input : null}
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          </>
        )}
        {feedback}
        <button className="primary" type="submit" disabled={!!wait}>
          {busy ? (
            <>
              <LoaderCircle className="spin" /> Please wait…
            </>
          ) : account ? (
            <DemoButton />
          ) : (
            <>
              {stage === "lookup" ? "Search" : "Send code"}
              <ArrowRight />
            </>
          )}
        </button>
        {!account &&
          (stage === "login" ? (
            <div className="between">
              <button
                type="button"
                className="link"
                onClick={() => go("register")}
              >
                Create an account
              </button>
              <button
                type="button"
                className="link"
                onClick={() => {
                  setResults(null);
                  go("lookup");
                }}
              >
                Forgot account?
              </button>
            </div>
          ) : (
            <button type="button" className="link" onClick={() => go("login")}>
              Back to login
            </button>
          ))}
      </fieldset>
    </form>
  );
}
