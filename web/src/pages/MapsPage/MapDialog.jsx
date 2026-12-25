import { useState } from "react";
import EntityEditor from "../../components/Expedition/EntityEditor.jsx";
import GameChoice from "../../components/Expedition/GameChoice.jsx";
import { forgetMapRelations } from "../../services/catalogRelations.js";
import { mapService } from "../../services/mapService";

function MapEditor({ map, ...callbacks }) {
  const [game, setGame] = useState(map?.game || "ark_survival_evolved");

  function toPayload({ name, image }) {
    return { name, image_url: image || null, game, is_active: map?.is_active ?? true };
  }

  return (
    <EntityEditor
      service={mapService}
      texts="mapsPage"
      rejectionStatus={409}
      toPayload={toPayload}
      afterChange={() => map && forgetMapRelations(map.id)}
      kind="maps"
      entity={map}
      extrasChanged={game !== map?.game}
      {...callbacks}
    >
      <GameChoice value={game} onChange={setGame} />
    </EntityEditor>
  );
}

export default function MapDialog({ open, map = null, ...callbacks }) {
  return open ? <MapEditor key={map?.id ?? "new"} map={map} {...callbacks} /> : null;
}
