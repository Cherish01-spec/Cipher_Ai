import { memo } from "react";
import AIPlan from "../kokonutui/ai-plan";

// The server acknowledges the request, streams text, then confirms the saved
// turn. Search results themselves aren't exposed as a separate stream event.
export default memo(function ReplyPlan({ plan }) {
  const { model, retry, web, attachment, phase, failed } = plan;
  const steps = [
    {
      id: "send",
      title: attachment ? `Send message with ${attachment}` : "Send message",
      detail: "Connecting to Cipher AI",
    },
    {
      id: "prepare",
      title: web ? "Request web context" : "Prepare response",
      detail: web ? "Web search requested" : `Waiting for ${model}`,
    },
    {
      id: "reply",
      title: retry ? "Rewrite and save answer" : "Write and save answer",
      detail: "Receiving the answer",
    },
  ];
  const current = steps.findIndex((step) => step.id === phase);
  return (
    <AIPlan
      className="reply-plan"
      title={`${model} · ${retry ? "Regenerate" : web ? "Web search" : "Reply"}`}
      steps={steps.map((step, index) => ({
        ...step,
        status:
          index < current
            ? "done"
            : index > current
              ? "pending"
              : failed
                ? "error"
                : "running",
      }))}
    />
  );
});
