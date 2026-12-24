import { useI18n } from "../../i18n";
import { GAME_FULL_LABELS } from "../../utils/gameLabels";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import GameLogo from "./GameLogo.jsx";

export default function GameChoice({ value, onChange, forDino = false }) {
  const { t } = useI18n();

  return (
    <fieldset className="gamePicker">
      <legend>{t(forDino ? "gameChoice.availableIn" : "gameChoice.game")}</legend>
      <div>
        {Object.entries(GAME_FULL_LABELS).map(([game, fullName]) => (
          <label key={game}>
            <input
              type="radio"
              name="game"
              value={game}
              checked={game === value}
              onChange={() => onChange(game)}
            />
            <GameLogo game={game} />
            <span>{forDino ? t(`gameChoice.${game}`) : fullName}</span>
            <ExpeditionIcon name="check" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
