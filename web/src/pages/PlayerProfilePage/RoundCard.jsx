import { Link } from "react-router-dom";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import MapPicture from "../../components/Expedition/MapPicture.jsx";
import Meter from "../../components/Expedition/Meter.jsx";
import Tames from "../../components/Expedition/Tames.jsx";
import { useI18n } from "../../i18n";
import { countLabel } from "../../utils/countLabel.js";
import { progressOf } from "../../utils/records.js";

export default function RoundCard({ challenge, map, objectives, pendingOnly }) {
  const { t } = useI18n();
  const { id, name, status } = challenge;
  const { tamed, total } = progressOf(objectives);

  return (
    <article className={`round ${status}`}>
      <div className="roundCover">
        <MapPicture map={map} className="terrain" />
        <h3>
          <Link to={`/challenges/${id}`}>{name}</Link>
        </h3>
        <div className="location">
          #{id} <ExpeditionIcon name="maps" />
          {map?.name || t("common.noMap")}
        </div>
      </div>
      <div className="roundBody">
        <div className="roundProgress">
          <span className={`status ${status}`}>{t(`status.${status}`)}</span>
          <b>
            {tamed}/{total}{" "}
            {countLabel(t, total, "playersPage.oneTamed", "playersPage.manyTamed")}
          </b>
        </div>
        <Meter value={tamed} max={total} />
        <Tames
          assignments={pendingOnly ? objectives.filter((item) => !item.is_tamed) : objectives}
        />
      </div>
    </article>
  );
}
