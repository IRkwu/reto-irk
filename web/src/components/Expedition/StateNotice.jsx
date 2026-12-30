export default function StateNotice({ message, actionLabel, onAction }) {
  return (
    <p className="empty" role="alert">
      {message}
      {onAction ? (
        <>
          {" "}
          <button type="button" onClick={onAction}>
            {actionLabel}
          </button>
        </>
      ) : null}
    </p>
  );
}
