import { useI18n } from "../../i18n";
import Button from "./Button.jsx";

export default function StateNotice({ message, onRetry }) {
  const { t } = useI18n();

  return (
    <p className="empty" role="alert">
      {message} <Button onClick={onRetry}>{t("common.retry")}</Button>
    </p>
  );
}
