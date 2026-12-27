import { lazy, useEffect, useState } from "react";
import { useAuth } from "./hooks/useAuth";
import { RouteReveal } from "./components/ui/CipherLoader";
const LandingPage = lazy(() => import("./pages/LandingPage"));
const CreatorPage = lazy(() => import("./pages/CreatorPage"));
const AuthPage = lazy(() => import("./components/auth/AuthPage"));
const ChatPage = lazy(() => import("./pages/ChatPage"));
const Shared = lazy(() => import("./pages/Shared"));
export default function App() {
  const { user } = useAuth();
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const auth = hash === "#login" || hash === "#otp";
  const destination = /^\/creator\/?$/.test(location.pathname)
    ? "creator"
    : hash.startsWith("#share/")
      ? "shared"
      : user
        ? "workspace"
        : auth
          ? "auth"
          : "landing";
  return (
    <RouteReveal
      routeKey={destination === "shared" ? hash : destination}
      destination={destination}
    >
      {destination === "creator" ? (
        <CreatorPage />
      ) : destination === "shared" ? (
        <Shared />
      ) : user ? (
        <ChatPage key={user.token} />
      ) : auth ? (
        <AuthPage otp={hash === "#otp"} />
      ) : (
        <LandingPage />
      )}
    </RouteReveal>
  );
}
