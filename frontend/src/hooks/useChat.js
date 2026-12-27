import { useCallback, useEffect, useRef, useState } from "react";
import { chatApi } from "../api/chatApi";
import { promptFor } from "../utils/prompts";
const blank = () => ({ id: null, title: "New conversation", messages: [] });
function hydrate(data) {
  return {
    ...data,
    messages: data.messages.map((m) => {
      if (m.role !== "user") return m;
      const raw = m.content || "";
      const pdf = raw
        .split(
          "[User Attached a PDF Document. Extract insights based on this text]:\n\n",
        )[1]
        ?.split("\n\n[User's Message]: ")[0];
      return {
        ...m,
        payload: raw,
        file: m.image
          ? { image: m.image, name: m.filename || "Image" }
          : pdf
            ? { text: pdf, name: m.filename || "Document.pdf" }
            : null,
      };
    }),
  };
}
export function useChat(shared, atmosphere) {
  const [syncError, setSyncError] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [history, setHistory] = useState(null);
  const [thread, setThread] = useState(blank);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState(null);
  const pending = !!plan && !plan.failed;
  const [loading, setLoading] = useState(false);
  const [persona, setPersona] = useState(
    () => localStorage.cipher_persona || "standard",
  );
  const [instructions, setInstructions] = useState(
    () => sessionStorage.cipher_instructions || "",
  );
  const [edit, setEdit] = useState(null);
  const [action, setAction] = useState(null);
  const [historyError, setHistoryError] = useState("");
  const [web, setWeb] = useState(false);
  const [revision, setRevision] = useState(0);
  const [models, setModels] = useState([]);
  const [effort, setEffort] = useState(
    () => localStorage.cipher_effort || "Medium",
  );
  const [selected, choose] = useState(() =>
    localStorage.getItem("cipher_model"),
  );
  const model =
    models.find((m) => m.id === selected && m.available) ||
    models.find((m) => m.available);
  function setModel(id) {
    choose(id);
    if (!thread.id) localStorage.setItem("cipher_model", id);
  }
  const [partial, setPartial] = useState("");
  const generation = useRef(null);
  const positions = useRef(new Map());
  const view = useRef(0);
  const listRequest = useRef(null);
  const detailRequest = useRef(null);
  const reload = useCallback(async () => {
    listRequest.current?.abort();
    const request = (listRequest.current = new AbortController());
    try {
      const rows = await chatApi.getHistory(
        AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
      );
      if (!Array.isArray(rows)) throw new Error("Could not load history.");
      if (!request.signal.aborted) {
        setHistory(rows);
        setHistoryError("");
      }
    } catch (err) {
      if (!request.signal.aborted) setHistoryError(err.message);
    }
  }, []);
  useEffect(() => {
    view.current = 0;
    const initialHistory = reload();
    const controller = new AbortController();
    const initialModels = chatApi
      .models(AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]))
      .then((rows) => {
        if (Array.isArray(rows)) setModels(rows);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Model list unavailable. Using server defaults.");
      });
    Promise.allSettled([initialHistory, initialModels]).then(() => {
      if (!controller.signal.aborted) setInitializing(false);
    });
    return () => {
      controller.abort();
      generation.current?.abort();
      listRequest.current?.abort();
      detailRequest.current?.abort();
      view.current = -1;
    };
  }, [reload]);
  // Compare compact revisions first. Only changed threads need their attachments again.
  const activeId = thread.id;
  const activeVersion = thread.version;
  const editing = !!edit;
  useEffect(() => {
    if (!shared || initializing || pending || loading) return;
    const controller = new AbortController();
    let timer,
      running = false;
    async function sync() {
      if (document.hidden || running || controller.signal.aborted) return;
      running = true;
      clearTimeout(timer);
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(12000),
      ]);
      try {
        const versions = await chatApi.changes(signal);
        if (signal.aborted) return;
        if (activeId && !(activeId in versions)) {
          setThread(blank());
          setEdit(null);
          setAction(null);
          setError("This conversation was removed from the shared workspace.");
        } else if (
          activeId &&
          !editing &&
          versions[activeId] !== activeVersion
        ) {
          const data = await chatApi.getConversation(activeId, signal);
          if (!signal.aborted) setThread(hydrate(data));
        }
        if (
          !history ||
          Object.keys(versions).length !== history.length ||
          history.some((row) => versions[row.id] !== row.version)
        ) {
          if (!signal.aborted) await reload();
        }
        if (signal.aborted) return;
        if (!signal.aborted) setSyncError(false);
      } catch {
        if (!controller.signal.aborted) setSyncError(true);
      } finally {
        running = false;
        if (!controller.signal.aborted) timer = setTimeout(sync, 2000);
      }
    }
    timer = setTimeout(sync, 1500);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [
    shared,
    initializing,
    pending,
    loading,
    activeId,
    activeVersion,
    history,
    editing,
    reload,
  ]);
  function restore(row) {
    choose(row?.modelId || localStorage.cipher_model);
    setPersona(row?.persona || localStorage.cipher_persona || "standard");
    const effort = row?.effort || localStorage.cipher_effort || "Medium";
    setEffort(effort[0].toUpperCase() + effort.slice(1));
    setWeb(!!row?.web);
  }
  async function update(id, changes) {
    await chatApi.update(id, changes);
    setHistory((rows) =>
      rows?.map((r) => (r.id === id ? { ...r, ...changes } : r)),
    );
    setThread((t) => (t.id === id ? { ...t, ...changes } : t));
  }
  async function rate(index, value) {
    const id = thread.id;
    try {
      await chatApi.rate(id, index, value);
      setThread((t) =>
        t.id === id
          ? {
              ...t,
              messages: t.messages.map((m, i) =>
                i === index ? { ...m, feedback: value } : m,
              ),
            }
          : t,
      );
    } catch (err) {
      setError(err.message);
    }
  }
  async function open(row) {
    detailRequest.current?.abort();
    generation.current?.abort();
    setPartial("");
    const current = ++view.current;
    setEdit(null);
    setAction(null);
    setRevision(current);
    restore(row);
    setPlan(null);
    setError("");
    setLoading(!!row);
    setThread(row ? { ...row, messages: [] } : blank());
    if (!row) return;
    const request = (detailRequest.current = new AbortController());
    try {
      const data = await chatApi.getConversation(row.id, request.signal);
      if (current === view.current) {
        restore(data);
        setThread(hydrate(data));
      }
    } catch (err) {
      if (current === view.current) {
        setThread(blank());
        setError(err.message);
      }
    } finally {
      if (current === view.current) setLoading(false);
    }
  }
  async function rename(id, title) {
    const updated = await chatApi.renameConversation(id, title);
    setThread((prev) =>
      prev.id === id ? { ...prev, title: updated.title } : prev,
    );
    reload();
  }
  async function remove(id) {
    await chatApi.deleteConversation(id);
    if (thread.id === id) open();
    reload();
  }
  async function send(
    text,
    file,
    live = web,
    retry = null,
    branchAt = undefined,
  ) {
    if (loading || pending || (!text && !file && !retry)) return false;
    if ((file?.image || retry?.image) && model && !model.images) {
      setError("Choose Edith or Veronica to send an image.");
      return false;
    }
    if (models.length && !model) {
      setError("No model configured.");
      return false;
    }
    const current = view.current;
    const request = (generation.current = new AbortController());
    const user = retry
      ? { ...retry, timestamp: Date.now() }
      : {
          role: "user",
          mine: true,
          content: text || (file?.image ? "Describe this image." : file?.name),
          timestamp: Date.now(),
          image: file?.image,
          payload: promptFor(
            text || (file?.image ? "Describe this image." : ""),
            persona,
            file,
          ),
          file,
        };
    // Snapshot the selected options for this turn. Only actual stream events
    // advance the plan, even when the server batches the entire reply.
    const turn = {
      model: model?.name ?? "Cipher AI",
      retry: !!retry,
      web: live,
      attachment: user.image ? "image" : user.file?.text ? "PDF text" : null,
    };
    setPlan({ ...turn, phase: "send" });
    setPartial("");
    setError("");
    setWeb(live);
    const original = thread.messages;
    const prefix = branchAt == null ? original : original.slice(0, branchAt);
    let frame, latest;
    // Signal once after local validation, before waiting for the network.
    if (!retry && atmosphere) atmosphere.current.submissions++;
    setThread((prev) => ({ ...prev, messages: [...prefix, user] }));
    try {
      const result = await chatApi.sendMessage(
        thread.id,
        user.payload ?? user.content,
        live ? "real-time" : "general",
        user.image,
        model?.id,
        effort.toLowerCase(),
        request.signal,
        {
          options: {
            branchAt,
            revision: thread.revision,
            persona,
            filename: user.file?.name,
            instructions: [
              instructions,
              localStorage.cipher_language &&
                "Reply in " + localStorage.cipher_language,
            ]
              .filter(Boolean)
              .join("\n"),
          },
          onStreamStart() {
            if (current === view.current)
              setPlan({ ...turn, phase: "prepare" });
          },
          onDelta(content) {
            if (current !== view.current) return;
            if (!latest) setPlan({ ...turn, phase: "reply" });
            latest = content;
            if (!frame)
              frame = requestAnimationFrame(() => {
                frame = null;
                if (current === view.current) setPartial(latest);
              });
          },
        },
      );
      if (current === view.current) {
        setThread({
          ...(result.id === thread.id
            ? thread
            : branchAt == null
              ? {}
              : { parentId: thread.id }),
          ...result,
          // Another visitor may have committed a turn while this send was queued.
          version:
            shared &&
            thread.id === result.id &&
            result.revision !== thread.revision + 1
              ? undefined
              : result.version,
          incoming: null,
          messages: [
            ...(branchAt == null || result.id === thread.id
              ? prefix
              : prefix.map((m) => ({ ...m, feedback: null }))),
            user,
            result.messages.at(-1),
          ],
          modelId: model?.id,
          persona,
          effort,
          web: live,
        });
        setEdit(null);
        setPlan(null);
      }
      if (view.current !== -1) reload();
      return true;
    } catch (err) {
      if (current === view.current) {
        setThread((prev) => ({ ...prev, messages: original }));
        setPlan((prev) =>
          request.signal.aborted || branchAt != null
            ? null
            : { ...prev, failed: true },
        );
        setError(request.signal.aborted ? "Generation stopped." : err.message);
      }
      return false;
    } finally {
      cancelAnimationFrame(frame);
      if (current === view.current) {
        setPartial("");
      }
    }
  }
  return {
    initializing,
    shared,
    syncError,
    history,
    historyError,
    edit,
    setEdit,
    action,
    setAction,
    update,
    rate,
    instructions,
    setInstructions,
    models,
    model,
    setModel,
    effort,
    setEffort,
    partial,
    positions,
    stop: () => generation.current?.abort(),
    thread,
    error,
    pending,
    plan,
    loading,
    persona,
    setPersona,
    web,
    setWeb,
    revision,
    open,
    rename,
    remove,
    send,
    reload,
  };
}
