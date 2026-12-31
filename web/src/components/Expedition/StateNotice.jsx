import Button from "./Button.jsx";

export default function StateNotice({ message, actionLabel, onAction }) {
  return (
    <p className="empty" role="alert">
      {message}
      {onAction ? (
        <>
          {" "}
          <Button onClick={onAction}>
            {actionLabel}
          </Button>
        </>
      ) : null}
    </p>
  );
}
