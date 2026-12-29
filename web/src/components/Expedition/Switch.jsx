export default function Switch({ checked, onChange, label, children }) {
  return (
    <button
      type="button"
      className="prefSwitch"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    >
      {children}
      <i />
    </button>
  );
}
