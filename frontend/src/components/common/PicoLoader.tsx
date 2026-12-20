export function PicoLoader({
  compact = false,
  label = "Loading",
}: {
  compact?: boolean;
  label?: string;
}) {
  return (
    <span
      role="status"
      aria-label={label}
      className={
        compact
          ? "inline-flex align-middle"
          : "flex justify-center items-center min-h-48"
      }
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 156 100"
        className={compact ? "w-14 h-6 overflow-visible" : "w-36 h-24"}
      >
        <text
          x="21"
          y="65"
          textLength="103"
          lengthAdjust="spacingAndGlyphs"
          fontSize="54"
          fontWeight="720"
          letterSpacing="-3"
          fill="currentColor"
        >
          pico
        </text>
        <g transform="translate(131 60)">
          <circle
            className="pico-period"
            r="5.5"
            fill={compact ? "currentColor" : "var(--primary)"}
          />
        </g>
      </svg>
    </span>
  );
}
