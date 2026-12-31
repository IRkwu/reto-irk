import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function IconButton({ icon, size, label, title = label, ...props }) {
  return (
    <button {...props} type="button" className="square" title={title} aria-label={label}>
      <ExpeditionIcon name={icon} size={size} />
    </button>
  );
}
