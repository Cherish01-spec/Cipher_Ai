import Brand from "../ui/Brand";

// Two fans of curves follow the opposing folds of the Cipher leaf.
function Fold({ reverse = false }) {
  return (
    <g transform={reverse ? "translate(800 850) rotate(180)" : undefined}>
      {Array.from({ length: 74 }, (_, i) => {
        const t = i / 73;
        return (
          <path
            key={i}
            d={`M -50 ${160 + 490 * t} C 240 ${180 + 510 * t}, ${400 + 260 * t} ${880 - 330 * t}, 860 ${300 - 340 * t}`}
            stroke="url(#thread)"
            strokeWidth={0.85 + t * 0.7}
            opacity={0.2 + 0.74 * t}
          />
        );
      })}
    </g>
  );
}

export default function BrandPanel() {
  return (
    <div className="auth-art" aria-hidden="true">
      <svg
        viewBox="0 0 800 950"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient
            id="thread"
            x1="0"
            y1="0"
            x2="800"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#1645b8" />
            <stop offset=".35" stopColor="#3982ff" />
            <stop offset=".65" stopColor="#74e7ff" />
            <stop offset="1" stopColor="#225df0" />
          </linearGradient>
        </defs>
        <Fold />
        <Fold reverse />
      </svg>
      <div className="auth-emblem">
        <Brand symbol decorative size={116} />
      </div>
      <div className="auth-caption">
        One conversation.
        <br />
        <span>More ways to think.</span>
      </div>
    </div>
  );
}
