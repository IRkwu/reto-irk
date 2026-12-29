import { Link } from "react-router-dom";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import MapPicture from "../../components/Expedition/MapPicture.jsx";
import Tames from "../../components/Expedition/Tames.jsx";
import { useI18n } from "../../i18n";
import { countLabel } from "../../utils/countLabel.js";
import { leftUncounted, progressOf, statusOf, TAMING_STATES } from "../../utils/records.js";

const METER_ORDER = [...TAMING_STATES, "void"];

export default function RoundCard({ challenge, map, objectives, shown }) {
  const { t } = useI18n();
  const { id, name, status } = challenge;
  const { tamed, total } = progressOf(objectives);
  const segments = objectives
    .map(({ state }) => state)
    .sort((a, b) => METER_ORDER.indexOf(a) - METER_ORDER.indexOf(b));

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
          <span className={`status ${status}`}>{t(`status.${statusOf(challenge)}`)}</span>
          <b>
            {tamed}/{total}{" "}
            {countLabel(t, total, "playersPage.oneTamed", "playersPage.manyTamed")}
          </b>
        </div>
        <div className="meter" aria-hidden="true">
          {segments.map((state, index) => (
            <i key={index} className={`${state}Tone`} />
          ))}
        </div>
        {leftUncounted(challenge, objectives) ? (
          <p className="voidNote">{t("playersPage.voidNote")}</p>
        ) : null}
        <Tames assignments={shown} />
      </div>
    </article>
  );
}
