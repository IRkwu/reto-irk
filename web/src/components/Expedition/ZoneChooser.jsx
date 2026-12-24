import { useMemo, useState } from "react";
import { useI18n } from "../../i18n";
import { buildSpots } from "../../utils/spawnSpots.js";
import { ownersOf, splitZone } from "../../utils/zones.js";
import Dialog from "./Dialog.jsx";
import SpawnMap from "./SpawnMap.jsx";
import SpotList from "./SpotList.jsx";
import ZoneScene from "./ZoneScene.jsx";

export default function ZoneChooser({
  participant,
  map,
  game,
  zones,
  participants,
  onChoose,
  onClose,
}) {
  const { t } = useI18n();
  const { player, spawn_zone: current } = participant;
  const currentId = current?.id ?? null;
  const [draftId, setDraftId] = useState(currentId);
  const [hintId, setHintId] = useState(null);
  const spots = useMemo(() => buildSpots(map, zones, game), [map, zones, game]);
  const owners = useMemo(
    () => ownersOf(participants, participant.id),
    [participants, participant.id]
  );
  const title = t("editor.zoneOf", { name: player.name });
  const spot = spots.find((item) => item.id === draftId);
  const keepsCurrent = current && draftId === currentId;

  function pick(id) {
    if (id !== null && !owners.has(id)) {
      setDraftId(id);
      setHintId(null);
    }
  }

  const choice = { spots, owners, selectedId: draftId, hintId, onHint: setHintId, onPick: pick };

  return (
    <Dialog open bare dismissible title={title} className="chooser zonePick" onClose={onClose}>
      <ZoneScene
        title={title}
        map={map}
        game={game}
        player={player}
        spot={spot}
        emptyText={keepsCurrent ? splitZone(current.name).name : t("zones.pick")}
        picture={<SpawnMap {...choice} map={map} />}
        list={<SpotList {...choice} />}
        footer={
          <>
            {current ? (
              <button type="button" onClick={() => onChoose(null)}>
                {t("zones.remove")}
              </button>
            ) : null}
            <button
              type="button"
              className="primary"
              disabled={!spot || draftId === currentId}
              onClick={() => onChoose(draftId)}
            >
              {t("roulette.assignZone")}
            </button>
          </>
        }
        onClose={onClose}
      />
    </Dialog>
  );
}
