import { useI18n } from "../../i18n";
import Button from "./Button.jsx";

export default function ClearSearchButton({ onClick }) {
  const { t } = useI18n();

  return (
    <Button variant="outline" onClick={onClick}>
      {t("common.clearSearch")}
    </Button>
  );
}
