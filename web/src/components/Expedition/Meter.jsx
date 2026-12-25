export default function Meter({ value, max }) {
  return (
    <div className="meter" aria-hidden="true">
      {Array.from({ length: max }, (_, index) => (
        <i key={index} className={index < value ? "on" : ""} />
      ))}
    </div>
  );
}
