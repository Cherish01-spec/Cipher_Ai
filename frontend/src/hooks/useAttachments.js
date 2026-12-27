import { useState, useRef } from "react";
import { readAttachment } from "../utils/files";
export function useAttachments() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [progress,setProgress]=useState("");
  const revision = useRef(0);
  function clear() {
    revision.current++;
    setProgress("");setFile(null);
    setLoading(false);
    setError("");
  }
  async function select(e) {
    const files = Array.from(e.target.files);
    e.target.value = "";
    await attach(files);
  }
  async function attach(files) {
    const picked = files?.[0];
    if (!picked) return;
    clear();
    if (files?.length > 1) {
      setError("Attach one file at a time.");
      return;
    }
    const task = revision.current;
    setLoading(true);
    try {
      const data = await readAttachment(picked,label=>{if(task===revision.current)setProgress(label)});
      if (task === revision.current) setFile(data);
    } catch (err) {
      if (task === revision.current) setError(err.message);
    } finally {
      if (task === revision.current) setLoading(false);
    }
  }
  return { file, progress, loading, error, select, attach, clear };
}
