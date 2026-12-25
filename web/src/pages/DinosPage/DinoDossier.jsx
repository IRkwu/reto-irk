import { Link } from "react-router-dom";
import DinoName from "../../components/Expedition/DinoName.jsx";
import EditButton from "../../components/Expedition/EditButton.jsx";
import GameLogo from "../../components/Expedition/GameLogo.jsx";
import InactiveTag from "../../components/Expedition/InactiveTag.jsx";
import MapPicture from "../../components/Expedition/MapPicture.jsx";
import Picture from "../../components/Expedition/Picture.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import { useI18n } from "../../i18n";
import { GAME_LABELS } from "../../utils/gameLabels";
import { isAvailableInGame } from "../../utils/records.js";

export function Editions({ dino, compact = false }) {
  const Element = compact ? "small" : "div";

  return (
    <Element className="editions">
      {Object.entries(GAME_LABELS)
        .filter(([game]) => isAvailableInGame(game, dino.game))
        .map(([game, label]) => (
          <span key={game}>
            <GameLogo game={game} />
            {label}
          </span>
        ))}
    </Element>
  );
}

export function Habitats({ maps, failed, onRetry }) {
  const { t } = useI18n();
  const complete = maps && !failed;

  return (
    <>
      <h3>
        {t("dinosPage.availableMaps")} {complete ? <span>{maps.length}</span> : null}
      </h3>
      {maps ? (
        <div className="habitats">
          {maps.map((map) => (
            <Link
              key={map.id}
              to={`/maps?map=${map.id}`}
              aria-label={t("dinosPage.viewMap", { name: map.name })}
            >
              <MapPicture map={map} className="thumb" loading="lazy" />
              <span>{map.name}</span>
            </Link>
          ))}
          {complete && !maps.length ? <p className="muted">{t("dinosPage.noMaps")}</p> : null}
        </div>
      ) : (
        <StateNotice kind="loading" message={t("dinosPage.loadingMaps")} />
      )}
      {failed ? (
        <StateNotice
          kind="error"
          message={t("dinosPage.mapsError")}
          actionLabel={t("common.retry")}
          onAction={onRetry}
        />
      ) : null}
    </>
  );
}

export default function DinoDossier({ dino, onEdit, ...habitats }) {
  const { t } = useI18n();
  const terrain = habitats.maps?.[0];
  const { name } = dino;

  return (
    <section className="dossier" aria-label={t("dinosPage.dossierLabel", { name })}>
      <div className="illustration">
        {terrain ? <MapPicture map={terrain} className="terrain" loading="lazy" /> : null}
        <Picture dino={dino} className="subject" loading="lazy" />
      </div>
      <div className="facts">
        <div className="person">
          <h2 className="grow">
            <DinoName name={name} />
          </h2>
          <EditButton label={t("dinosPage.editItem", { name })} onClick={() => onEdit(dino)} />
        </div>
        <InactiveTag entity={dino} />
        <Editions dino={dino} />
        <Habitats {...habitats} />
      </div>
    </section>
  );
}
