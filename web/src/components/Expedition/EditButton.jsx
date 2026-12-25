import { Link } from "react-router-dom";
import { useI18n } from "../../i18n";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function EditButton({ label, to, onClick }) {
  const { t } = useI18n();
  const content = (
    <>
      <ExpeditionIcon name="edit" />
      <span>{t("common.edit")}</span>
    </>
  );

  return to ? (
    <Link className="edit" to={to} title={label} aria-label={label}>
      {content}
    </Link>
  ) : (
    <button type="button" className="edit" title={label} aria-label={label} onClick={onClick}>
      {content}
    </button>
  );
}
