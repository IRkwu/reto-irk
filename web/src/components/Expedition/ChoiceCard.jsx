import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function ChoiceCard({ type = "radio", children, ...input }) {
  return (
    <label className="choiceCard">
      <input {...input} type={type} />
      {children}
      <ExpeditionIcon name="check" />
    </label>
  );
}
