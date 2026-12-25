import { Link } from "react-router-dom";
import { useI18n } from "../../i18n";

const ROLES = { loading: "status", error: "alert" };

export default function StateNotice({ kind, message, actionLabel, actionTo, onAction }) {
  const { t } = useI18n();

  return (
    <p className="empty" role={ROLES[kind]}>
      {message || (kind === "loading" ? t("common.loading") : null)}
      {actionTo ? (
        <>
          {" "}
          <Link to={actionTo} className="primary">
            {actionLabel}
          </Link>
        </>
      ) : null}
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
