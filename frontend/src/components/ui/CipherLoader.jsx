import {
  Component,
  createContext,
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import Brand from "./Brand";
import "./CipherLoader.css";

const ReadyContext = createContext(null);
const InteractiveContext = createContext(true);

// Signal once per destination. Later retries, edits and navigation inside a
// destination retain their own inline loading feedback.
export function usePageReady(ready) {
  const complete = useContext(ReadyContext);
  useLayoutEffect(() => {
    if (ready) complete?.(true);
  }, [ready, complete]);
  return useContext(InteractiveContext);
}

// Keep the intro mounted across redirects. Only the page and its readiness
// reset when the destination changes, including navigation between shares.
export function RouteReveal({ destination, routeKey, children }) {
  const [page, setPage] = useState(routeKey);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [phase, setPhase] = useState("intro");

  if (page !== routeKey) {
    setPage(routeKey);
    setReady(false);
    setFailed(false);
  }

  useEffect(() => {
    if (ready || failed) return;
    const timeout = setTimeout(() => setFailed(true), 25000);
    return () => clearTimeout(timeout);
  }, [ready, failed, routeKey]);

  const settled = ready || failed;
  const stage = phase === "hold" && settled ? "exit" : phase;
  const interactive = phase === "done" && settled;

  // Animation events normally drive the timeline. Bound the wait if a
  // browser suppresses them, without bypassing destination readiness.
  useEffect(() => {
    if (stage !== "intro" && stage !== "exit") return;
    const intro = stage === "intro";
    const fallback = setTimeout(
      () => setPhase(intro ? "hold" : "done"),
      intro ? 3200 : 600,
    );
    return () => clearTimeout(fallback);
  }, [stage]);

  return (
    <>
      <ReadyContext.Provider value={setReady}>
        <InteractiveContext.Provider value={interactive}>
          <div className="route-content" inert={!interactive}>
            <PageBoundary key={routeKey} onFailure={setFailed}>
              {failed ? (
                <Recovery />
              ) : (
                <Suspense fallback={null}>{children}</Suspense>
              )}
            </PageBoundary>
          </div>
        </InteractiveContext.Provider>
      </ReadyContext.Provider>
      {!interactive && (
        <CipherLoader
          destination={destination}
          stage={stage}
          setPhase={setPhase}
        />
      )}
    </>
  );
}

function Recovery() {
  return (
    <main className="cipher-recovery">
      <Brand symbol size={50} />
      <p role="alert">
        Cipher AI couldn’t open this page. Check your connection and retry.
      </p>
      <button className="primary" onClick={() => location.reload()}>
        Retry
      </button>
    </main>
  );
}
class PageBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure(true);
  }
  render() {
    return this.state.failed ? <Recovery /> : this.props.children;
  }
}

function CipherLoader({ destination, stage, setPhase }) {
  return (
    <div
      className="cipher-loader"
      role="status"
      aria-label="Loading Cipher AI"
      data-destination={destination}
      data-stage={stage === "done" ? "route" : stage}
      onAnimationEnd={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.animationName === "cipher-trace" && stage === "intro")
          setPhase("hold");
        if (event.animationName === "cipher-exit" && stage === "exit")
          setPhase("done");
      }}
    >
      {stage === "done" ? (
        <Brand symbol decorative size={48} />
      ) : (
        <div className="cipher-signature" aria-hidden="true">
          <div className="cipher-leaf">
            <svg viewBox="64 31 104 120">
              <use href="/cipher.svg#tall-leaf" />
            </svg>
            <svg viewBox="64 31 104 120">
              <use href="/cipher.svg#small-leaf" />
            </svg>
          </div>
          <div className="cipher-name">
            <span>Cipher</span> <span>AI</span>
          </div>
        </div>
      )}
    </div>
  );
}
