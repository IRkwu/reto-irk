import { useState } from "react";
import EntityEditor from "../../components/Expedition/EntityEditor.jsx";
import GameChoice from "../../components/Expedition/GameChoice.jsx";
import { forgetMapRelations } from "../../services/catalogRelations.js";
import { dinoService } from "../../services/dinoService";

function DinoEditor({ dino, ...callbacks }) {
  const [game, setGame] = useState(dino?.game || "ark_survival_evolved");

  function toPayload({ name, image }) {
    return { name, image_url: image || null, game, is_active: dino?.is_active ?? true };
  }

  return (
    <EntityEditor
      service={dinoService}
      texts="dinosPage"
      rejectionStatus={409}
      toPayload={toPayload}
      afterChange={forgetMapRelations}
      kind="dinos"
      entity={dino}
      extrasChanged={game !== dino?.game}
      {...callbacks}
    >
      <GameChoice value={game} onChange={setGame} forDino />
    </EntityEditor>
  );
}

export default function DinoDialog({ open, dino = null, ...callbacks }) {
  return open ? <DinoEditor key={dino?.id ?? "new"} dino={dino} {...callbacks} /> : null;
}
