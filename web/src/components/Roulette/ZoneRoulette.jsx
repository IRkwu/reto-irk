import { useMemo } from "react";
import { useI18n } from "../../i18n";
import { buildSpots } from "../../utils/spawnSpots.js";
import { ownersOf } from "../../utils/zones.js";
import SpawnMap from "../Expedition/SpawnMap.jsx";
import SpotList from "../Expedition/SpotList.jsx";
import ZoneScene from "../Expedition/ZoneScene.jsx";
import SpinActions from "./SpinActions.jsx";
import { useRoulette } from "./useRoulette.js";
import { useZoneWalk } from "./useZoneWalk.js";

export default function ZoneRoulette({
  player,
  participantId,
  participants,
  map,
  game,
  zones,
  pool,
  onRoll,
  onAssign,
  onBusyChange,
  onClose,
}) {
  const { t } = useI18n();
  const { spin, phase, result, error, isWorking, assignButtonRef, spinButtonRef, roll, land, assign } =
    useRoulette({ kind: "zone", onRoll, onAssign, onBusyChange });
  const hop = useZoneWalk(pool, spin, land);
  const spots = useMemo(() => buildSpots(map, zones, game), [map, zones, game]);
  const poolSpots = useMemo(() => buildSpots(map, pool, game), [map, pool, game]);
  const owners = useMemo(
    () => ownersOf(participants, participantId),
    [participants, participantId]
  );
  const resultId = result?.id ?? null;
  const countKey = pool.length === 1 ? "roulette.zonesInPlayOne" : "roulette.zonesInPlayMany";

  return (
    <ZoneScene
      title={t("roulette.zoneTitle")}
      map={map}
      game={game}
      player={player}
      spot={poolSpots.find((spot) => spot.id === resultId)}
      emptyText={t("zones.undecided")}
      phase={result ? "landed" : phase === "rolling" ? "spinning" : ""}
      busy={isWorking}
      picture={
        <SpawnMap
          map={map}
          spots={spots}
          owners={owners}
          selectedId={resultId}
          hop={hop}
          focused={Boolean(result)}
        />
      }
      list={<SpotList spots={poolSpots} selectedId={resultId} hopId={hop?.id} still />}
      footer={
        <>
          {error ? (
            <p className="zoneIssue" role="alert">
              {error}
            </p>
          ) : (
            <small>{t(countKey, { count: pool.length })}</small>
          )}
          <SpinActions
            phase={phase}
            hasResult={Boolean(result)}
            isWorking={isWorking}
            assignLabel={t("roulette.assignZone")}
            spinButtonRef={spinButtonRef}
            assignButtonRef={assignButtonRef}
            onRoll={roll}
            onAssign={assign}
          />
        </>
      }
      onClose={onClose}
    />
  );
}
