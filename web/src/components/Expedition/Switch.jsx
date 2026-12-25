export default function Switch({ checked, onChange, children }) {
  return (
    <button
      type="button"
      className="prefSwitch"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      {children}
      <i />
    </button>
  );
}
