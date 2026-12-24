import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import { useI18n } from "../../i18n";
import { MAX_DINOS_PER_PLAYER } from "../../utils/records.js";
import { splitZone } from "../../utils/zones.js";

export default function AssignmentTools({
  participant,
  dinoCount,
  hasFreeZones,
  hasAvailableDinos,
  zoneBusy,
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
          <button
            type="button"
            aria-label={t("editor.zoneOf", names)}
            aria-haspopup="dialog"
            disabled={zoneBusy}
            onClick={onChooseZone}
          >
            <ExpeditionIcon name="pin" />
            <span>{zone ? splitZone(zone.name).name : t("editor.chooseZone")}</span>
            <ExpeditionIcon name="down" />
          </button>
          <button
            type="button"
            className="square"
            title={t("roulette.zoneTitle")}
            aria-label={t("editor.zoneRouletteOf", names)}
            disabled={!hasFreeZones || zoneBusy}
            onClick={onRollZone}
          >
            <ExpeditionIcon name="dice" />
          </button>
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
          <button
            type="button"
            aria-haspopup="dialog"
            disabled={!canAdd || dinoBusy}
            onClick={onAssignDinos}
          >
            <ExpeditionIcon name="plus" />
            <span>{assignLabel()}</span>
            <ExpeditionIcon name="down" />
          </button>
          <button
            type="button"
            className="square"
            title={t("roulette.dinoTitle")}
            aria-label={t("editor.dinoRouletteOf", names)}
            disabled={!canAdd || dinoBusy || dinoRolling}
            aria-busy={dinoRolling}
            onClick={onRollDino}
          >
            <ExpeditionIcon name="dice" />
          </button>
        </div>
      </div>
    </div>
  );
}
