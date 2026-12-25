import { useI18n } from "../../i18n";
import Dialog from "../Expedition/Dialog.jsx";
import DinoRoulette from "./DinoRoulette.jsx";
import ZoneRoulette from "./ZoneRoulette.jsx";

export default function RouletteScreen({ kind, busy = false, onClose, ...panel }) {
  const { t } = useI18n();
  const isZone = kind === "zone";

  return (
    <Dialog
      open
      bare={isZone}
      busy={busy}
      title={t(isZone ? "roulette.zoneTitle" : "roulette.dinoTitle")}
      className={isZone ? "chooser zonePick zoneSpin" : undefined}
      onClose={onClose}
    >
      {isZone ? (
        <ZoneRoulette {...panel} busy={busy} onClose={onClose} />
      ) : (
        <DinoRoulette {...panel} />
      )}
    </Dialog>
  );
}
