import { readSession } from "../utils/storage";
const origin = (
  import.meta.env.VITE_API_BASE_URL?.trim() ||
  (import.meta.env.DEV ? "http://127.0.0.1:8000" : "")
).replace(/\/+$/, "");
export async function request(
  path,
  { method = "GET", body, signal, onStreamStart, onDelta } = {},
) {
  const headers = {};
  const protectedRoute = path.startsWith("/chat/");
  const token =
    (protectedRoute || path === "/auth/logout") && readSession()?.token;
  if (token) headers.Authorization = "Bearer " + token;
  if (body) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(origin + "/api" + path, {
      method,
      headers,
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error(
      "Cannot reach the server. Check your connection and try again.",
      { cause: error },
    );
  }
  if (!res.ok) {
    if (
      protectedRoute &&
      [401, 403].includes(res.status) &&
      readSession()?.token === token
    ) {
      window.dispatchEvent(new Event("cipher:expired"));
    }
    if (res.status === 413)
      throw new Error(
        "Message too large. Shorten the text or use a smaller attachment.",
      );
    if (res.status === 409)
      throw Object.assign(
        new Error(
          "Another reply is underway or this request was already sent.",
        ),
        { status: 409 },
      );
    if (path.endsWith("/verify-otp") && res.status === 401)
      throw Object.assign(
        new Error(
          "Invalid or expired code. Request another code or try again.",
        ),
        { status: 401 },
      );
    if (res.status === 429)
      throw Object.assign(
        new Error(
          path.startsWith("/auth/")
            ? "Sign-in request limit reached."
            : "Too many requests. Try again in a minute.",
        ),
        {
          status: 429,
          retryAfter: Number(res.headers.get("Retry-After")) || 60,
        },
      );
    if (res.status === 404)
      throw new Error("This conversation is no longer available.");
    if (onDelta && res.status === 400)
      throw new Error(
        (await res.json()).error || "Check the message and try again.",
      );
    throw new Error("Request failed (" + res.status + "). Please try again.");
  }
  if (
    onDelta &&
    res.headers.get("content-type")?.includes("application/x-ndjson")
  ) {
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    onStreamStart?.();
    let buffer = "",
      content = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) throw new Error("Response interrupted. Please retry.");
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line);
        if (event.error) throw new Error(event.error);
        if (event.id)
          return {
            ...event,
            messages: [
              {
                role: "assistant",
                content,
                timestamp: event.timestamp,
                sources: event.sources,
                searchUnavailable: event.searchUnavailable,
              },
            ],
          };
        if (event.delta) {
          content += event.delta;
          onDelta(content);
        }
      }
    }
  }
  const raw = await res.text();
  return raw && res.headers.get("content-type")?.includes("application/json")
    ? JSON.parse(raw)
    : raw;
}
