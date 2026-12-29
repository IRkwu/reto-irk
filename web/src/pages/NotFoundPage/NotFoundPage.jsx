import { useLocation } from "react-router-dom";
import BoldValues from "../../components/Expedition/BoldValues.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import NotFoundNotice from "../../components/Expedition/NotFoundNotice.jsx";
import { useI18n } from "../../i18n";
import { shorten } from "../../utils/listing.js";
import { readablePath } from "../../utils/paths.js";

export default function NotFoundPage() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const path = shorten(readablePath(pathname), 60);

  return (
    <ExpeditionLayout>
      <NotFoundNotice
        title={t("notFound.title")}
        text={<BoldValues template={t("notFound.text")} values={{ path }} />}
        to="/"
        icon="challenges"
        linkLabel={t("notFound.goToChallenges")}
      />
    </ExpeditionLayout>
  );
}
