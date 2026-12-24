import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import GameLogo from "../../components/Expedition/GameLogo.jsx";
import InactiveTag from "../../components/Expedition/InactiveTag.jsx";
import MapPicture from "../../components/Expedition/MapPicture.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import { useI18n } from "../../i18n";
import { GAME_FULL_LABELS } from "../../utils/gameLabels";
import FaunaPanel from "./FaunaPanel.jsx";
import ZonePanel from "./ZonePanel.jsx";

export default function MapDetail({ map, relations, view, onViewChange, onChanged, onRetry }) {
  const { t } = useI18n();

  return (
    <article className="mapDetail">
      <div className="mapHeading">
        <div>
          <h2>{map.name}</h2>
          <span className="speciesGame">
            <GameLogo game={map.game} /> {GAME_FULL_LABELS[map.game]}
          </span>
          <InactiveTag entity={map} />
        </div>
        <OptionGroup
          label={t("mapsPage.viewLabel")}
          options={[
            {
              id: "zones",
              content: (
                <>
                  <ExpeditionIcon name="maps" /> {t("mapsPage.zonesView")}
                </>
              ),
            },
            {
              id: "dinos",
              content: (
                <>
                  <ExpeditionIcon name="dinos" /> {t("common.dinos")}
                  {relations ? ` (${relations.dinos.length})` : null}
                </>
              ),
            },
          ]}
          value={view}
          onChange={onViewChange}
        />
      </div>
      {view === "dinos" ? (
        <FaunaPanel
          map={map}
          dinos={relations?.dinos}
          failed={relations === null}
          onChanged={onChanged}
          onRetry={onRetry}
        />
      ) : (
        <div className="sheet">
          <div className="mapImage">
            <MapPicture map={map} />
          </div>
          <ZonePanel
            map={map}
            zones={relations?.zones}
            failed={relations === null}
            onChanged={onChanged}
            onRetry={onRetry}
          />
        </div>
      )}
    </article>
  );
}
