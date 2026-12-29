import { useI18n } from "../../i18n";
import { shorten } from "../../utils/listing.js";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function CreateNamedButton({ query, onCreate }) {
  const { t } = useI18n();

  return (
    <button type="button" className="outline" onClick={() => onCreate(query.slice(0, 55))}>
      <ExpeditionIcon name="plus" /> {t("common.createNamed", { name: shorten(query) })}
    </button>
  );
}
