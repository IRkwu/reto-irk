import ExpeditionIcon from "../Expedition/ExpeditionIcon.jsx";

const HEART = "M24 42C17 35 6 28 5 17 4.500 9 11 5 16 6c4.500 1 7 4 8 8 1.500-5 5-8.500 10-8 6 .5 10 5 9 12-1.500 10-12 17-19 24";
const HEART_AGAIN =
  "M22 40.500C14 33 8 28.500 6.500 19.500 5 11.500 10 7 15.500 7.500c4.500.5 7 4 9 8M24.500 12C27 8 31 4.500 36 6.500c6 2.500 7.500 8 5.500 14.500-2 6-7 11-12 16";
const STROKES = Array.from(
  { length: 17 },
  (_, index) => `M${index * 4 - 20} ${47 - (index % 3)}L${index * 4 + 7 + (index % 2) * 3} ${1 + (index % 4)}`
);

export function OverlayDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <clipPath id="ov-heart">
        <path d={HEART} />
      </clipPath>
      <filter id="ov-torn" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" />
        <feDisplacementMap in="SourceGraphic" scale="11" />
      </filter>
    </svg>
  );
}

export function InkHeart({ kind, isFull = true }) {
  return (
    <svg
      className="ov-ink"
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.700"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {isFull ? (
        <g className="ov-pencil" clipPath="url(#ov-heart)">
          {STROKES.map((stroke) => (
            <path key={stroke} d={stroke} />
          ))}
        </g>
      ) : null}
      <path d={HEART} />
      <path d={HEART_AGAIN} />
      {kind === "life_decreased" ? (
        <>
          <path className="ov-carve" d="M25 11l-6 9 8 5-7 7 5 12" />
          <path d="M23.500 12l-6 8.500 8 5-7 6.500 4 9M27 12l-5.500 7.500 8 5-7 7 4 8" />
        </>
      ) : null}
      {kind === "life_increased" ? (
        <>
          <path className="ov-carve" d="M38 27.500v17M29.500 36h17" />
          <path className="ov-cross" d="M38 28.500l.4 15M30.500 36.400l15-.6" />
        </>
      ) : null}
    </svg>
  );
}

const ROUND_HEART = {
  whole: "M12 21 3 12C-3 3 8 0 12 7c4-7 15-4 9 5z",
  halves: [
    "M11.300 6.600C7.300.2-2.600 3.200 3 12l8.200 8.200.9-5.400L8.600 11z",
    "M13.500 5.800C17.600-.2 26.600 3.300 21 12l-7.300 7.300 1.200-5.300-3.500-3.600z",
  ],
};
const SHARP_HEART = {
  whole: "M12 7 8 3H4L1.500 6v4.500L12 21l10.500-10.500V6L20 3h-4z",
  halves: [
    "M11 6 8 3H4L1.500 6v4.500l9.700 9.700.9-5.400L8.600 11z",
    "M13.400 5.600 16 3h4l2.500 3v4.500l-8.800 8.800 1.200-5.300-3.500-3.600z",
  ],
};
const PLUS = "M10.500 8.200h3v2.900h2.900v3h-2.900V17h-3v-2.900H7.600v-3h2.900z";

export function AlertHeart({ style, kind }) {
  const isSharp = style === "scoreboard";
  const isOutlined = style === "tek";
  const { whole, halves } = isSharp ? SHARP_HEART : ROUND_HEART;

  return (
    <svg
      className="ov-heart"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      fillOpacity={isOutlined ? 0.22 : 1}
      stroke="currentColor"
      strokeWidth={isOutlined ? 1.5 : 1.2}
      strokeLinejoin={isSharp ? "miter" : "round"}
    >
      {kind === "life_decreased" ? (
        <>
          <path d={halves[0]} transform="rotate(-6 6 20)" />
          <path d={halves[1]} transform="rotate(6 18 20)" />
        </>
      ) : isOutlined ? (
        <>
          <path d={whole} />
          <path d={PLUS} fillOpacity="1" stroke="none" />
        </>
      ) : (
        <>
          <path d={`${whole}${PLUS}`} fillRule="evenodd" stroke="none" />
          <path d={whole} fill="none" />
        </>
      )}
    </svg>
  );
}

export function OverlayHeart({ style, isFull }) {
  return style === "expedition" ? <InkHeart isFull={isFull} /> : <ExpeditionIcon name="heart" size={24} filled />;
}

export function LevelIcon({ name, part }) {
  const empty = Math.round((1 - Math.min(1, Math.max(0, part))) * 100);

  return (
    <span className="ov-level" style={{ "--ov-level": `${empty}%` }}>
      <ExpeditionIcon name={name} size={24} filled />
      <ExpeditionIcon name={name} size={24} filled />
      <ExpeditionIcon name={name} size={24} />
    </span>
  );
}
