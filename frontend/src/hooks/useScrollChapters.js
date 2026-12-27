import { useEffect, useRef, useState } from "react";

// The track's first child is the sticky scene. CSS controls its travel and
// removes that travel entirely for reduced motion and short screens.
function measure(track) {
  const scene = track.firstElementChild;
  const top = parseFloat(getComputedStyle(scene).top) || 0;
  const distance = track.offsetHeight - scene.offsetHeight;
  return { offset: track.getBoundingClientRect().top - top, distance };
}

export default function useScrollChapters(count, jump) {
  const track = useRef(null);
  const [active, select] = useState(0);
  const target = useRef(null);

  useEffect(() => {
    const el = track.current;
    let frame;
    let previous = 0;
    function update() {
      frame = 0;
      const { offset, distance } = measure(el);
      if (el.id === "features") {
        el.style.setProperty(
          "--arrival",
          Math.min(1, Math.max(0, offset / innerHeight)),
        );
      }
      if (distance <= 1) return;
      const index = Math.max(
        0,
        Math.min(count - 1, Math.floor((-offset * count) / distance)),
      );
      if (target.current === index) target.current = null;
      // A click or swipe stays selected until the next chapter boundary.
      if (index !== previous && target.current === null) select(index);
      previous = index;
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [count]);

  useEffect(() => {
    if (!jump) return;
    const { offset, distance } = measure(track.current);
    const chapter = distance > 1 ? ((jump.index + 0.2) / count) * distance : 0;
    target.current = distance > 1 ? jump.index : null;
    select(jump.index);
    function release() {
      target.current = null;
    }
    window.addEventListener("scrollend", release, { once: true });
    window.scrollTo({
      top: scrollY + offset + chapter - (distance > 1 ? 0 : 80),
    });
    return () => window.removeEventListener("scrollend", release);
  }, [jump, count]);

  return [track, active, select];
}
