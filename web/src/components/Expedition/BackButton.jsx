import Button from "./Button.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function BackButton({ children, ...props }) {
  return (
    <Button {...props} className="return">
      <ExpeditionIcon name="back" /> {children}
    </Button>
  );
}
