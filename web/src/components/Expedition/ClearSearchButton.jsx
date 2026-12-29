import { useI18n } from "../../i18n";

export default function ClearSearchButton({ onClick }) {
  const { t } = useI18n();

  return (
    <button type="button" className="outline" onClick={onClick}>
      {t("common.clearSearch")}
    </button>
  );
}
