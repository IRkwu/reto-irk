import { useSearchParams } from "react-router-dom";
import BlankScene from "../../components/Expedition/BlankScene.jsx";
import Button from "../../components/Expedition/Button.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import { useI18n } from "../../i18n";
import ObsEditor from "./ObsEditor.jsx";
import ObsSkeleton from "./ObsSkeleton.jsx";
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

  if (!hasFailed && !data) {
    return <ObsSkeleton />;
  }

  function renderNotice() {
    if (hasFailed) {
      return (
        <StateNotice
          message={t("obsConfig.loadError")}
          actionLabel={t("common.retry")}
          onAction={load}
        />
      );
    }
    return (
      <BlankScene
        section="players"
        heading="h1"
        title={t("obsConfig.blank.title")}
        text={t("obsConfig.blank.text")}
      >
        <Button variant="primary" to="/players">
          {t("obsConfig.addPlayers")}
        </Button>
      </BlankScene>
    );
  }

  return <ExpeditionLayout>{renderNotice()}</ExpeditionLayout>;
}
