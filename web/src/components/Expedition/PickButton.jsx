import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function PickButton({ children, ...props }) {
  return (
    <button {...props} type="button" className="pickButton" aria-haspopup="dialog">
      {children}
      <ExpeditionIcon name="down" />
    </button>
  );
}
