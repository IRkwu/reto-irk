import Editions from "../../components/Expedition/Editions.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import InactiveTag from "../../components/Expedition/InactiveTag.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import { useI18n } from "../../i18n";
import { itemsInGame } from "../../utils/records.js";
import FaunaPanel from "./FaunaPanel.jsx";
import ZonePanel from "./ZonePanel.jsx";

export default function MapDetail({
  map,
  game,
  relations,
  view,
  onViewChange,
  onChanged,
  onRetry,
}) {
  const { t } = useI18n();
  const dinos = relations && itemsInGame(relations.dinos, game);

  return (
    <article className="mapDetail">
      <div className="mapHeading">
        <div>
          <h2>{map.name}</h2>
          <Editions game={map.game} />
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
                  {dinos ? ` (${dinos.length})` : null}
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
          game={game}
          dinos={dinos ?? undefined}
          failed={relations === null}
          onChanged={onChanged}
          onRetry={onRetry}
        />
      ) : (
        <ZonePanel
          map={map}
          zones={relations?.zones}
          failed={relations === null}
          onChanged={onChanged}
          onRetry={onRetry}
        />
      )}
    </article>
  );
}
