import { useNavigate } from "react-router-dom";
import { useI18n } from "../../i18n";
import AssetImage from "../AssetImage/AssetImage.jsx";
import Blank from "./Blank.jsx";
import Button from "./Button.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

const ON_MAP = "M742 214C700 176 640 196 624 248S664 336 610 372 520 372 470 424";
const OFF_MAP = "M470 424C428 474 372 560 272 604";

function OffMap() {
  return (
    <div className="offmap" aria-hidden="true">
      <AssetImage src="/assets/maps/the_island.webp" className="chart" alt="" />
      <svg viewBox="0 0 960 640" fill="none" strokeLinecap="round" strokeDasharray="1 15">
        <path className="halo" d={ON_MAP} />
        <path className="halo outside" d={OFF_MAP} />
        <path className="trail" d={ON_MAP} />
        <path className="trail outside" d={OFF_MAP} />
        <circle className="start" cx="742" cy="214" r="11" strokeDasharray="none" />
      </svg>
      <AssetImage src="/assets/dinos/dodo.webp" className="dinoArt" alt="" />
    </div>
  );
}

export default function NotFoundNotice({ title, text, to, icon, linkLabel }) {
  const { t } = useI18n();
  const navigate = useNavigate();

  return (
    <Blank className="offTrail" heading="h1" title={title} text={text} art={<OffMap />}>
      <Button variant="primary" to={to}>
        <ExpeditionIcon name={icon} /> {linkLabel}
      </Button>
      {window.history.length > 1 ? (
        <Button variant="outline" onClick={() => navigate(-1)}>
          <ExpeditionIcon name="back" /> {t("notFound.back")}
        </Button>
      ) : null}
    </Blank>
  );
}
