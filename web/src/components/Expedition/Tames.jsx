import { useI18n } from "../../i18n";
import DinoName from "./DinoName.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import Picture from "./Picture.jsx";

const LONG_NAME_LENGTH = 13;

export default function Tames({ assignments }) {
  const { t } = useI18n();

  return (
    <ul className="tames">
      {assignments.map(({ id, dino, is_tamed: caught }) => (
        <li key={id} className={caught ? "caught" : "missing"}>
          <Picture dino={dino} />
          <DinoName
            name={dino.name}
            className={dino.name.length >= LONG_NAME_LENGTH ? "longName" : undefined}
          />
          <small>
            <ExpeditionIcon name={caught ? "check" : "close"} />
            <span>{t(caught ? "playersPage.tameCaught" : "playersPage.tameMissing")}</span>
          </small>
        </li>
      ))}
    </ul>
  );
}
