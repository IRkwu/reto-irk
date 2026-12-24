import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function SearchField({ ref, label, placeholder = label, value, onChange, onKeyDown }) {
  return (
    <label className="search">
      <ExpeditionIcon name="search" />
      <input
        ref={ref}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
      />
    </label>
  );
}
