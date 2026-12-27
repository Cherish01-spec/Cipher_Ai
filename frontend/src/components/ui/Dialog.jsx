import { useLayoutEffect, useRef } from "react";
import { X } from "./Icons";
import Brand from "./Brand";
export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const node = ref.current;
    const opener = document.activeElement;
    node.showModal();
    return () => {
      node.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="dialog-body">
        <button className="icon close" aria-label="Close" onClick={onClose}>
          <X />
        </button>
        <Brand />
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
