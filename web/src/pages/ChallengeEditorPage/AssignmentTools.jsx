import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import IconButton from "../../components/Expedition/IconButton.jsx";
import PickButton from "../../components/Expedition/PickButton.jsx";
import { useI18n } from "../../i18n";
import { MAX_DINOS_PER_PLAYER } from "../../utils/records.js";

export default function AssignmentTools({
  participant,
  dinoCount,
  hasFreeZones,
  hasAvailableDinos,
  zoneBusy,
  zoneRolling,
  dinoBusy,
  dinoRolling,
  onChooseZone,
  onAssignDinos,
  onRollZone,
  onRollDino,
}) {
  const { t } = useI18n();
  const { spawn_zone: zone, player } = participant;
  const names = { name: player.name };
  const full = dinoCount >= MAX_DINOS_PER_PLAYER;
  const canAdd = !full && hasAvailableDinos;

  function assignLabel() {
    if (full) {
      return t("editor.limitReached");
    }
    return t(canAdd ? "editor.assignDinos" : "editor.noDinosAvailable");
  }

  return (
    <div className="assignmentTools">
      <div>
        <b>{t("editor.spawnZone")}</b>
        <div className="slot">
          <PickButton aria-label={t("editor.zoneOf", names)} disabled={zoneBusy} onClick={onChooseZone}>
            <ExpeditionIcon name="pin" />
            <span>{zone ? zone.name : t("editor.chooseZone")}</span>
          </PickButton>
          <IconButton
            icon="dice"
            title={t("roulette.zoneTitle")}
            label={t("editor.zoneRouletteOf", names)}
            disabled={!hasFreeZones || zoneBusy || zoneRolling}
            aria-busy={zoneRolling}
            onClick={onRollZone}
          />
        </div>
      </div>
      <div>
        <b>
          {t("common.dinos")}{" "}
          <span>
            {dinoCount}/{MAX_DINOS_PER_PLAYER}
          </span>
        </b>
        <div className="slot">
          <PickButton disabled={!canAdd || dinoBusy} onClick={onAssignDinos}>
            <ExpeditionIcon name="plus" />
            <span>{assignLabel()}</span>
          </PickButton>
          <IconButton
            icon="dice"
            title={t("roulette.dinoTitle")}
            label={t("editor.dinoRouletteOf", names)}
            disabled={!canAdd || dinoBusy || dinoRolling}
            aria-busy={dinoRolling}
            onClick={onRollDino}
          />
        </div>
      </div>
    </div>
  );
}
