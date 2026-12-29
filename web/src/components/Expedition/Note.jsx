import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function Note({ icon, title, text, children }) {
  return (
    <div className="note">
      <ExpeditionIcon name={icon} size={28} />
      <strong>{title}</strong>
      {text ? <span>{text}</span> : null}
      {children}
    </div>
  );
}
