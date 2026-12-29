import { useI18n } from "../../i18n";
import DinoName from "./DinoName.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import Picture from "./Picture.jsx";

const LONG_NAME_LENGTH = 13;

const STATES = {
  tamed: { className: "caught", icon: "check", label: "playersPage.tameCaught" },
  pending: { className: "waiting", icon: "circle", label: "playersPage.tamePending" },
  lost: { className: "missing dropped", icon: "close", label: "playersPage.tameLost" },
  void: { className: "uncounted", icon: "minus", label: "playersPage.tameVoid" },
};

export default function Tames({ assignments }) {
  const { t } = useI18n();

  return (
    <ul className="tames">
      {assignments.map(({ id, dino, state }) => {
        const { className, icon, label } = STATES[state];
        return (
          <li key={id} className={className}>
            <Picture dino={dino} />
            <DinoName
              name={dino.name}
              className={dino.name.length >= LONG_NAME_LENGTH ? "longName" : undefined}
            />
            <small title={t(label)}>
              <ExpeditionIcon name={icon} />
              <span>{t(label)}</span>
            </small>
          </li>
        );
      })}
    </ul>
  );
}
