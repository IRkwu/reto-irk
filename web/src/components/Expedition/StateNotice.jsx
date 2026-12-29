import { useI18n } from "../../i18n";

const ROLES = { loading: "status", error: "alert" };

export default function StateNotice({ kind, message, actionLabel, onAction }) {
  const { t } = useI18n();

  return (
    <p className="empty" role={ROLES[kind]}>
      {message || (kind === "loading" ? t("common.loading") : null)}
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
