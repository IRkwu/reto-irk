import { useSearchParams } from "react-router-dom";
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
      <StateNotice
        kind="empty"
        message={t("obsConfig.noPlayers")}
        actionLabel={t("obsConfig.addPlayers")}
        actionTo="/players"
      />
    );
  }

  return <ExpeditionLayout>{renderNotice()}</ExpeditionLayout>;
}
