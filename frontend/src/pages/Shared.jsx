import { usePageReady } from "../components/ui/CipherLoader";
import { useState, useEffect } from "react";
import { request } from "../api/client";
import { Answer } from "../components/chat/MessageList";
import Brand from "../components/ui/Brand";
export default function Shared() {
  const [row, setRow] = useState(null);
  usePageReady(row !== null);
  useEffect(() => {
    const [, id, token] = location.hash.split("/");
    const c = new AbortController();
    if (!id || !token || !/^[\w%-]+$/.test(id)) {
      setRow(false);
      return;
    }
    request("/shared/" + id, {
      method: "POST",
      body: { token },
      signal: AbortSignal.any([c.signal, AbortSignal.timeout(15000)]),
    })
      .then(setRow)
      .catch(() => {
        if (!c.signal.aborted) setRow(false);
      });
    return () => c.abort();
  }, []);
  return (
    <main className="turns">
      <Brand />
      <p>Shared conversation · Read only</p>
      {row === null ? (
        <p>Opening…</p>
      ) : !row ? (
        <p>This link is unavailable or expired.</p>
      ) : (
        <>
          <h1>{row.title}</h1>
          {row.messages.map((m, i) => (
            <article key={i} className="message">
              <strong>{m.role === "user" ? "User" : "Cipher AI"}</strong>
              <Answer text={m.content} />
            </article>
          ))}
        </>
      )}
      <a className="primary" href="/">
        Open Cipher AI
      </a>
    </main>
  );
}
