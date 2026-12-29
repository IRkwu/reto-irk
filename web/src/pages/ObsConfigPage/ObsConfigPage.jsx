import { Link, useSearchParams } from "react-router-dom";
import BlankScene from "../../components/Expedition/BlankScene.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import { useI18n } from "../../i18n";
import ObsEditor from "./ObsEditor.jsx";
import { useObsData } from "./useObsData.js";

export default function ObsConfigPage() {
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const requestedChallengeId = Number(searchParams.get("challenge")) || null;
  const { data, hasFailed, load } = useObsData(requestedChallengeId);

  if (!hasFailed && data?.players.length) {
    return (
      <ObsEditor
        data={data}
        mustParticipate={requestedChallengeId !== null && data.challengeId === requestedChallengeId}
      />
    );
  }

  function renderNotice() {
    if (hasFailed) {
      return (
        <StateNotice
          kind="error"
          message={t("obsConfig.loadError")}
          actionLabel={t("common.retry")}
          onAction={load}
        />
      );
    }
    if (!data) {
      return <StateNotice kind="loading" />;
    }
    return (
      <BlankScene
        section="players"
        heading="h1"
        title={t("obsConfig.blank.title")}
        text={t("obsConfig.blank.text")}
      >
        <Link to="/players" className="primary">
          {t("obsConfig.addPlayers")}
        </Link>
      </BlankScene>
    );
  }

  return <ExpeditionLayout>{renderNotice()}</ExpeditionLayout>;
}
