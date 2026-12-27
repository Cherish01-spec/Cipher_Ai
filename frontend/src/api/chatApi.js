import { request } from "./client";
const historyPath = (id) => "/chat/history/" + encodeURIComponent(id);
export const chatApi = {
  details: (signal) => request("/chat/models?details=true", { signal }),
  update: (id, body) =>
    request("/chat/organization/" + encodeURIComponent(id), {
      method: "PUT",
      body,
    }),
  rate: (id, index, value) =>
    request("/chat/feedback/" + encodeURIComponent(id), {
      method: "PUT",
      body: { index, value },
    }),
  share: (id, revoke = false) =>
    request("/chat/share/" + encodeURIComponent(id), {
      method: revoke ? "DELETE" : "POST",
    }),
  models: (signal) => request("/chat/models", { signal }),
  changes: (signal) => request("/chat/changes", { signal }),
  getHistory: (signal) => request("/chat/history", { signal }),
  getConversation: (id, signal) => request(historyPath(id), { signal }),
  renameConversation: (id, newTitle) =>
    request("/chat/rename/" + encodeURIComponent(id), {
      method: "PUT",
      body: { newTitle },
    }),
  deleteConversation: (id) => request(historyPath(id), { method: "DELETE" }),
  sendMessage: (
    conversationId,
    message,
    mode,
    attachedImageBase64 = null,
    modelId,
    effort,
    signal,
    { onStreamStart, onDelta, options },
  ) =>
    request("/chat/send", {
      method: "POST",
      signal,
      onStreamStart,
      onDelta,
      body: {
        ...options,
        requestId: crypto.randomUUID(),
        conversationId,
        modelId,
        effort,
        stream: true,
        message,
        mode,
        attachedImageBase64,
        localTime: new Date().toLocaleString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    }),
};
