import { useI18n } from "../../i18n";
import { mapImageOf } from "../../utils/mapImages";
import Avatar from "../Expedition/Avatar.jsx";
import FormError from "../Expedition/FormError.jsx";
import DinoWheel from "./DinoWheel.jsx";
import { prefersCalm } from "./wheel.js";

export default function DinoRoulette({
  player,
  map,
  pool,
  spin,
  result,
  error,
  resetCount,
  actions,
  onLanded,
}) {
  const { t } = useI18n();
  const isMixing = !spin && pool.length > 1 && !prefersCalm();
  const countKey = pool.length === 1 ? "roulette.dinosInPlayOne" : "roulette.dinosInPlayMany";

  return (
    <div className={`spinPanel ${result ? "landed" : ""} ${isMixing ? "mixing" : ""}`}>
      <div className="person">
        <Avatar player={player} />
        <div>
          <h3>{player.name}</h3>
          <small>
            {map.name} · {t(countKey, { count: pool.length })}
          </small>
        </div>
      </div>
      <DinoWheel
        key={resetCount}
        pool={pool}
        mapImage={mapImageOf(map)}
        spin={spin}
        onLanded={onLanded}
      />
      <div className="screenTitle" aria-live="polite">
        {result?.name}
      </div>
      <FormError>{error}</FormError>
      <div className="actions">{actions}</div>
    </div>
  );
}
