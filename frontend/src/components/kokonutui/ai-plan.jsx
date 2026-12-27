"use client";
/**
 * @author: @kokonutui
 * @description: AI Plan
 * @version: 1.0.0
 * @date: 2026-12-07
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronRight, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "@/styles/kokonut.css";

const EASE_OUT = [0.23, 1, 0.32, 1];
const ROW = 40;

export default function AIPlan({
  title,
  steps,
  drafting = false,
  className,
  ...props
}) {
  const listId = useId();
  const done = steps.filter((s) => s.status === "done").length;
  const failed = steps.some((s) => s.status === "error");
  const finished = !drafting && steps.length > 0 && done === steps.length;
  const current = steps.findIndex((s) => s.status === "running");
  // How far down the rail is filled: to the running step, or past the last
  // finished one.
  const reach = current >= 0 ? current : done - 1;

  const [open, setOpen] = useState(true);
  // Once you fold or open it yourself, finishing leaves it that way.
  const touched = useRef(false);
  useEffect(() => {
    if (!finished) {
      touched.current = false;
      setOpen(true);
      return;
    }
    const fold = setTimeout(() => {
      if (!touched.current) {
        setOpen(false);
      }
    }, 1200);
    return () => clearTimeout(fold);
  }, [finished]);

  let state = "running";
  if (drafting) {
    state = "drafting";
  } else if (finished) {
    state = "done";
  } else if (failed) {
    state = "error";
  }

  let status = `Step ${Math.min(done + 1, steps.length)} of ${steps.length}`;
  if (drafting) {
    status = "Writing the plan";
  } else if (finished) {
    status = `Done · ${steps.length} ${steps.length === 1 ? "step" : "steps"}`;
  } else if (failed) {
    status = "Stopped";
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={state}
        {...props}
        className={cn(
          "ai-plan tw:w-full tw:max-w-md tw:rounded-[22px] tw:p-1 tw:ring-1 tw:bg-white/[0.035] tw:ring-white/[0.04]",
          className,
        )}
      >
        <div className="tw:rounded-[18px] tw:ring-1 tw:bg-zinc-900 tw:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)] tw:ring-white/[0.08]">
          <button
            aria-controls={listId}
            aria-expanded={open}
            className="tw:flex tw:w-full tw:items-end tw:gap-3 tw:rounded-[18px] tw:px-4 tw:pt-3.5 tw:pb-3 tw:text-left tw:outline-hidden tw:focus-visible:ring-2 tw:focus-visible:ring-(--plan-strong)/40"
            onClick={() => {
              touched.current = true;
              setOpen((o) => !o);
            }}
            type="button"
          >
            <span className="tw:min-w-0 tw:flex-1">
              <span className="tw:flex tw:items-center tw:gap-1.5 tw:text-[11.5px] tw:text-zinc-400">
                <svg
                  aria-hidden="true"
                  className="tw:size-3 tw:text-(--plan-accent)"
                  fill="none"
                  viewBox="0 0 12 12"
                >
                  <circle cx="2.5" cy="2.5" fill="currentColor" r="1.5" />
                  <circle
                    cx="9.5"
                    cy="9.5"
                    r="1.5"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M4 2.5h3.5a2 2 0 0 1 0 4h-3a2 2 0 0 0 0 4H8"
                    stroke="currentColor"
                    strokeDasharray="1.6 1.4"
                    strokeLinecap="round"
                    strokeWidth="1.2"
                  />
                </svg>
                Plan
              </span>
              <span
                className="tw:mt-1 tw:block tw:truncate tw:font-medium tw:text-[14px] tw:text-zinc-100"
                title={title}
              >
                {title}
              </span>
            </span>
            <span className="tw:flex tw:h-5 tw:shrink-0 tw:items-center tw:gap-2">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  animate={{
                    opacity: 1,
                    transform: "translateY(0px)",
                    filter: "blur(0px)",
                  }}
                  className={cn(
                    "tw:text-[12px] tw:tabular-nums",
                    failed
                      ? "tw:text-rose-400"
                      : "tw:text-zinc-400",
                  )}
                  exit={{
                    opacity: 0,
                    transform: "translateY(-4px)",
                    filter: "blur(2px)",
                  }}
                  initial={{
                    opacity: 0,
                    transform: "translateY(4px)",
                    filter: "blur(2px)",
                  }}
                  key={status}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                >
                  {drafting ? <Shimmer>{status}</Shimmer> : status}
                </motion.span>
              </AnimatePresence>
              <ChevronRight
                aria-hidden="true"
                className={cn(
                  "tw:size-3.5 tw:text-zinc-400 tw:transition-transform tw:duration-200 tw:ease-[cubic-bezier(0.23,1,0.32,1)]",
                  open && "tw:rotate-90",
                )}
              />
            </span>
          </button>

          <Segments drafting={drafting} folded={!open} steps={steps} />

          {/* Grows to fit as steps are written, folds when the plan is done. */}
          <Collapse id={listId} open={open}>
            <ol className="tw:relative tw:m-0 tw:px-4 tw:pt-2 tw:pb-2">
              {steps.map((step, i) => (
                <Row
                  filled={!drafting && i < reach}
                  index={i}
                  isLast={i === steps.length - 1}
                  key={step.id}
                  step={step}
                />
              ))}
            </ol>
            <Live
              drafting={drafting}
              failed={failed}
              finished={finished}
              steps={steps}
            />
          </Collapse>
        </div>
        <p aria-live="polite" className="tw:sr-only">
          {status}
        </p>
      </div>
    </MotionConfig>
  );
}

/**
 * One segment per step. Together they read as one continuous bar; the
 * running segment carries a light that sweeps across it.
 */
function Segments({ steps, drafting, folded }) {
  const count = steps.length;
  if (drafting) {
    // One bar while the plan is written, so segments don't resize per step.
    return (
      <div
        aria-hidden="true"
        className={cn(
          "tw:px-4 tw:transition-[padding] tw:duration-300",
          folded ? "tw:pb-4" : "tw:pb-1",
        )}
      >
        <span className="tw:relative tw:block tw:h-1 tw:overflow-hidden tw:rounded-full tw:bg-white/[0.07]">
          <Sweep />
        </span>
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className={cn(
        "tw:flex tw:gap-1 tw:px-4 tw:transition-[padding] tw:duration-300",
        folded ? "tw:pb-4" : "tw:pb-1",
      )}
    >
      {steps.map((step, i) => (
        <motion.span
          animate={{ opacity: 1 }}
          className="tw:relative tw:h-1 tw:flex-1 tw:overflow-hidden tw:rounded-full tw:bg-white/[0.07]"
          initial={{ opacity: 0 }}
          key={step.id}
          transition={{ duration: 0.2 }}
        >
          <span
            className={cn(
              "tw:absolute tw:inset-0 tw:rounded-full tw:transition-[clip-path] tw:duration-500 tw:ease-[cubic-bezier(0.23,1,0.32,1)]",
              step.status === "error" && "tw:bg-rose-500",
              step.status === "done" || step.status === "error"
                ? "tw:[clip-path:inset(0_0_0_0)]"
                : "tw:[clip-path:inset(0_100%_0_0)]",
            )}
            style={{
              backgroundImage:
                step.status === "error"
                  ? undefined
                  : "linear-gradient(90deg, var(--plan-accent), var(--plan-end))",
              backgroundSize: `${count * 100}% 100%`,
              backgroundPosition: `${count > 1 ? (i / (count - 1)) * 100 : 0}% 0`,
            }}
          />
          {step.status === "running" && !drafting ? <Sweep /> : null}
        </motion.span>
      ))}
    </div>
  );
}

const HEIGHT_SPRING = {
  type: "spring",
  duration: 0.35,
  bounce: 0,
};

/**
 * Animates to its content's measured height, so the card grows smoothly as
 * steps arrive instead of stepping a row at a time. Starts at auto so the
 * first render matches the server.
 */
function Collapse({ open, id, children }) {
  const inner = useRef(null);
  const [height, setHeight] = useState("auto");
  useEffect(() => {
    const el = inner.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <motion.div
      animate={{ height: open ? height : 0, opacity: open ? 1 : 0 }}
      className="tw:overflow-hidden"
      id={id}
      inert={!open}
      initial={false}
      transition={{ height: HEIGHT_SPRING, opacity: { duration: 0.2 } }}
    >
      <div ref={inner}>{children}</div>
    </motion.div>
  );
}

/**
 * One fixed line under the steps that says what is happening now. It swaps
 * its text in place, so the rows above never move.
 */
function Live({ steps, drafting, finished, failed }) {
  const at = steps.findIndex((s) => s.status === "running");
  const running = at >= 0 ? steps[at] : undefined;
  let key = "idle";
  let text = null;
  if (drafting) {
    key = `draft-${steps.length}`;
    text = <Shimmer>{`Writing step ${Math.max(1, steps.length)}`}</Shimmer>;
  } else if (failed) {
    const stopped = steps.findIndex((s) => s.status === "error");
    key = "failed";
    text = (
      <span className="tw:text-rose-400">
        Stopped at step {stopped + 1}
      </span>
    );
  } else if (finished) {
    key = "done";
    text = steps.length === 1 ? "Step done" : `All ${steps.length} steps done`;
  } else if (running) {
    key = `run-${running.id}`;
    text = (
      <>
        <span className="tw:font-mono tw:text-[11px] tw:tabular-nums tw:text-(--plan-accent)">
          {at + 1}
        </span>
        <Shimmer>{running.detail ?? running.title}</Shimmer>
      </>
    );
  }
  return (
    <div className="tw:relative tw:flex tw:h-10 tw:items-center tw:overflow-hidden tw:border-t tw:px-4 tw:text-[12.5px] tw:border-white/[0.06] tw:text-zinc-400">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{
            opacity: 1,
            transform: "translateY(0px)",
            filter: "blur(0px)",
          }}
          className="tw:flex tw:min-w-0 tw:items-center tw:gap-2 tw:truncate"
          exit={{
            opacity: 0,
            transform: "translateY(-6px)",
            filter: "blur(2px)",
          }}
          initial={{
            opacity: 0,
            transform: "translateY(6px)",
            filter: "blur(2px)",
          }}
          key={key}
          transition={{ duration: 0.22, ease: EASE_OUT }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

/** A highlight that runs across the live segment, over and over. */
function Sweep() {
  return (
    <motion.span
      animate={{ transform: "translateX(100%)" }}
      className="tw:absolute tw:inset-y-0 tw:left-0 tw:w-full tw:max-w-48 tw:bg-gradient-to-r tw:from-transparent tw:to-transparent tw:motion-reduce:hidden tw:via-(--plan-light)"
      initial={{ transform: "translateX(-100%)" }}
      transition={{
        duration: 1.1,
        ease: [0.65, 0, 0.35, 1],
        repeat: Number.POSITIVE_INFINITY,
        repeatDelay: 0.15,
      }}
    />
  );
}

/** Sweeps a highlight across text while it runs; off for reduced motion. */
function Shimmer({ children, className }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const sweep = el.animate(
      [{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }],
      {
        duration: 1800,
        iterations: Number.POSITIVE_INFINITY,
        easing: "linear",
      },
    );
    return () => sweep.cancel();
  }, []);
  return (
    <span
      className={cn(
        "tw:bg-[length:250%_100%] tw:bg-[position:100%_0] tw:bg-clip-text tw:text-transparent tw:[background-image:linear-gradient(90deg,var(--base)_40%,var(--plan-accent)_50%,var(--base)_60%)] tw:[--base:#a1a1aa]",
        className,
      )}
      ref={ref}
    >
      {children}
    </span>
  );
}

function Row({ step, index, isLast, filled }) {
  const running = step.status === "running";
  return (
    <motion.li
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      className="tw:relative tw:flex tw:list-none tw:items-start tw:gap-3"
      data-state={step.status}
      initial={{ opacity: 0, transform: "translateY(4px)" }}
      style={{ minHeight: ROW }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
    >
      {isLast ? null : (
        <>
          <span
            aria-hidden="true"
            className="tw:absolute tw:top-8 tw:bottom-[-8px] tw:left-[11.5px] tw:w-px tw:bg-[repeating-linear-gradient(to_bottom,#3f3f46_0_3px,transparent_3px_6px)]"
          />
          <span
            aria-hidden="true"
            className={cn(
              "tw:absolute tw:top-8 tw:bottom-[-8px] tw:left-[11.5px] tw:w-px tw:origin-top tw:bg-gradient-to-b tw:transition-transform tw:duration-500 tw:ease-[cubic-bezier(0.77,0,0.175,1)] tw:motion-reduce:transition-none tw:from-(--plan-accent) tw:to-(--plan-end)",
              filled ? "tw:scale-y-100" : "tw:scale-y-0",
            )}
          />
        </>
      )}
      <span className="tw:relative tw:z-10 tw:mt-2 tw:flex tw:size-6 tw:shrink-0 tw:items-center tw:justify-center">
        <Node index={index} status={step.status} />
      </span>
      <div className="tw:min-w-0 tw:flex-1 tw:pt-[9px] tw:pb-2">
        <p
          className={cn(
            "tw:break-words tw:text-[13.5px] tw:leading-5 tw:transition-colors tw:duration-300",
            step.status === "pending" &&
              "tw:text-zinc-400",
            running && "tw:font-medium tw:text-zinc-50",
            step.status === "done" && "tw:text-zinc-300",
            step.status === "error" && "tw:text-rose-300",
          )}
        >
          {running ? (
            <Shimmer className="tw:[--base:#fafafa]">
              {step.title}
            </Shimmer>
          ) : (
            step.title
          )}
        </p>
      </div>
    </motion.li>
  );
}

/** The number, a ring that runs while the step does, then a drawn check. */
function Node({ status, index }) {
  const arcId = useId();
  const shell =
    "tw:absolute tw:inset-0 tw:flex tw:items-center tw:justify-center tw:rounded-full tw:transition-[opacity,background-color,box-shadow] tw:duration-300";
  return (
    <>
      <span
        className={cn(
          shell,
          "tw:font-medium tw:text-[11px] tw:tabular-nums tw:bg-zinc-900",
          status === "running"
            ? "tw:ring-1 tw:ring-(--plan-strong)/30 tw:text-(--plan-light) tw:shadow-[0_0_0_4px_color-mix(in_srgb,var(--plan-strong)_12%,transparent),0_0_16px_color-mix(in_srgb,var(--plan-strong)_25%,transparent)]"
            : "tw:outline-dashed tw:outline-1 tw:-outline-offset-1 tw:text-zinc-400 tw:outline-zinc-600",
          status === "done" || status === "error"
            ? "tw:opacity-0"
            : "tw:opacity-100",
        )}
      >
        {index + 1}
      </span>
      {status === "running" ? (
        <motion.svg
          animate={{ rotate: 360 }}
          aria-hidden="true"
          className="tw:absolute tw:inset-0 tw:size-6 tw:text-(--plan-accent)"
          fill="none"
          transition={{
            duration: 0.9,
            ease: "linear",
            repeat: Number.POSITIVE_INFINITY,
          }}
          viewBox="0 0 24 24"
        >
          <defs>
            <linearGradient id={arcId} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="var(--plan-accent)" stopOpacity="0" />
              <stop offset="100%" stopColor="var(--plan-strong)" />
            </linearGradient>
          </defs>
          <path
            d="M12 0.75A11.25 11.25 0 0 1 23.25 12"
            stroke={`url(#${arcId})`}
            strokeLinecap="round"
            strokeWidth="1.5"
          />
        </motion.svg>
      ) : null}
      <span
        className={cn(
          shell,
          status === "error"
            ? "tw:bg-rose-500 tw:text-white"
            : "tw:bg-gradient-to-b tw:text-white tw:from-(--plan-accent) tw:to-(--plan-end)",
          status === "done" || status === "error"
            ? "tw:opacity-100"
            : "tw:opacity-0",
        )}
      >
        {status === "error" ? (
          <X className="tw:size-3" strokeWidth={3} />
        ) : (
          <svg
            aria-hidden="true"
            className="tw:size-3"
            fill="none"
            viewBox="0 0 12 12"
          >
            <motion.path
              animate={{ pathLength: status === "done" ? 1 : 0 }}
              d="M2.5 6.2 5 8.6l4.5-5"
              initial={false}
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              transition={{ duration: 0.3, ease: EASE_OUT, delay: 0.1 }}
            />
          </svg>
        )}
      </span>
    </>
  );
}
