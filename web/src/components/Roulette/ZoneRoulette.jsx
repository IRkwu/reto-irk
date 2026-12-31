import { useMemo } from "react";
import { useI18n } from "../../i18n";
import { buildSpots } from "../../utils/spawnSpots.js";
import { ownersOf } from "../../utils/zones.js";
import FormError from "../Expedition/FormError.jsx";
import SpawnMap from "../Expedition/SpawnMap.jsx";
import SpotList from "../Expedition/SpotList.jsx";
import ZoneScene from "../Expedition/ZoneScene.jsx";
import { useZoneWalk } from "./useZoneWalk.js";

export default function ZoneRoulette({
  player,
  participantId,
  participants,
  map,
  game,
  zones,
  pool,
  spin,
  phase,
  result,
  error,
  busy,
  actions,
  onLanded,
  onClose,
}) {
  const { t } = useI18n();
  const hop = useZoneWalk(pool, spin, onLanded);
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
      busy={busy}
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
            <FormError>{error}</FormError>
          ) : (
            <small>{t(countKey, { count: pool.length })}</small>
          )}
          {actions}
        </>
      }
      onClose={onClose}
    />
  );
}
