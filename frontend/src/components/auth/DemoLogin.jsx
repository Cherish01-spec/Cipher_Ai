import { Info, ArrowRight, UserRound } from "lucide-react";

export default function DemoLogin() {
  return (
    <>
      <p>Sign in to your Cipher AI workspace.</p>
      <div role="note" className="demo-notice">
        <Info aria-hidden="true" />
        <div>
          <strong>Demo access only</strong>
          <p>
            New account registration is currently paused. Explore Cipher AI
            using our shared demo workspace. Conversations are visible to all
            visitors.
          </p>
        </div>
      </div>
      <small>Do not share confidential information or private files.</small>
    </>
  );
}

export function DemoButton() {
  return (
    <>
      <UserRound /> Demo account <ArrowRight />
    </>
  );
}
