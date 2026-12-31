import { Link } from "react-router-dom";

export default function Button({ variant = "quiet", to, type = "button", className = "", ...props }) {
  const classes = `${variant} ${className}`.trim();

  return to ? (
    <Link {...props} to={to} className={classes} />
  ) : (
    <button {...props} type={type} className={classes} />
  );
}
