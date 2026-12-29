import { TAMING_STATES } from "../../utils/records.js";

export default function TamingSplit({ stats }) {
  return (
    <div className="tamingSplit" aria-hidden="true">
      {TAMING_STATES.filter((state) => stats[state]).map((state) => (
        <i key={state} className={`${state}Tone`} style={{ "--count": stats[state] }} />
      ))}
    </div>
  );
}
