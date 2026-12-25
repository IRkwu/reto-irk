import { useI18n } from "../../i18n";

export default function InactiveTag({ entity }) {
  const { t } = useI18n();

  return entity.is_active ? null : <span className="inactiveTag">{t("common.inactive")}</span>;
}
