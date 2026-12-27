import { createContext, useState, useEffect, useRef } from "react";
import { authApi } from "../api/authApi";
import { readSession, saveSession, personalSceneKey } from "../utils/storage";
export const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession);
  const [expired, setExpired] = useState(false);
  const [offline, setOffline] = useState(false);
  const avatarRevision = useRef(0);
  const visitor = user?.token?.startsWith("visitor.");
  const token = user?.token;
  const interval = user?.heartbeatSeconds;
  async function saveAvatar(name) {
    const revision = ++avatarRevision.current;
    const result = await authApi.avatar(name);
    if (revision !== avatarRevision.current || readSession()?.token !== token)
      return;
    avatarRevision.current++;
    const updated = { ...user, avatar: result.avatar };
    saveSession(updated);
    setUser(updated);
  }
  useEffect(() => {
    if (!visitor) return;
    const controller = new AbortController();
    let timer,
      busy = false,
      last = Date.now(),
      activity = last;
    function active() {
      activity = Date.now();
    }
    const events = ["pointerdown", "keydown", "wheel", "touchstart"];
    for (const event of events)
      window.addEventListener(event, active, { passive: true });
    async function beat() {
      if (busy || controller.signal.aborted) return;
      clearTimeout(timer);
      if (Date.now() - activity >= 300000) {
        if (readSession()?.token === token) {
          authApi.logout().catch(() => {});
          window.dispatchEvent(new Event("cipher:expired"));
        }
        return;
      }
      busy = true;
      const revision = avatarRevision.current;
      let delay = interval * 1000;
      try {
        const data = await authApi.heartbeat(
          AbortSignal.any([controller.signal, AbortSignal.timeout(9000)]),
        );
        if (controller.signal.aborted || readSession()?.token !== token) return;
        last = Date.now();
        setOffline(false);
        if (
          revision === avatarRevision.current &&
          data.avatar !== readSession().avatar
        ) {
          const restored = { ...readSession(), avatar: data.avatar };
          saveSession(restored);
          setUser(restored);
        }
      } catch {
        if (!controller.signal.aborted) {
          setOffline(true);
          delay = 10000;
        }
      } finally {
        busy = false;
        if (!controller.signal.aborted) timer = setTimeout(beat, delay);
      }
    }
    function reconnect() {
      if (!document.hidden && Date.now() - last > 5000) beat();
    }
    timer = setTimeout(beat, 0);
    window.addEventListener("online", reconnect);
    document.addEventListener("visibilitychange", reconnect);
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener("online", reconnect);
      for (const event of events) window.removeEventListener(event, active);
      document.removeEventListener("visibilitychange", reconnect);
    };
  }, [visitor, token, interval]);
  function update(session) {
    sessionStorage.removeItem(personalSceneKey);
    if (!session || session.token.startsWith("visitor."))
      sessionStorage.removeItem("cipher_instructions");
    setOffline(false);
    saveSession(session);
    setUser(session);
    setExpired(false);
    if (["#login", "#otp"].includes(location.hash)) location.replace("#top");
  }
  useEffect(() => {
    function expire() {
      update(null);
      setExpired(true);
      location.replace("#login");
    }
    window.addEventListener("cipher:expired", expire);
    return () => window.removeEventListener("cipher:expired", expire);
  }, []);
  function logout() {
    authApi.logout().catch(() => {
      // A disconnected visitor's lease expires automatically.
    });
    update(null);
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        expired,
        signIn: update,
        logout,
        visitor,
        saveAvatar,
        offline,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
