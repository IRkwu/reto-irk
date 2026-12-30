import { SHAPE_BARS } from "../../utils/overlaySounds.js";

const STEP = 4;
const BAR_WIDTH = 2.4;
const HEIGHT = 40;
const MIN_BAR = 2.5;
const SILENCE = Array(SHAPE_BARS).fill(0);

export default function SoundWave({ shape = SILENCE, className = "", style }) {
  return (
    <svg
      aria-hidden="true"
      className={`soundWave ${className}`}
      style={style}
      viewBox={`0 0 ${SHAPE_BARS * STEP} ${HEIGHT}`}
      preserveAspectRatio="none"
      fill="currentColor"
    >
      {shape.map((peak, index) => {
        const height = Math.max(MIN_BAR, peak * HEIGHT);
        return (
          <rect
            key={index}
            x={index * STEP}
            y={(HEIGHT - height) / 2}
            width={BAR_WIDTH}
            height={height}
            rx={BAR_WIDTH / 2}
          />
        );
      })}
    </svg>
  );
}
