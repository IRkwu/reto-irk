import { useI18n } from "../../i18n";
import { GAME_FULL_LABELS } from "../../utils/gameLabels";
import ChoiceCards from "./ChoiceCards.jsx";
import GameLogo from "./GameLogo.jsx";

export default function GameChoice({ value, onChange, forDino = false }) {
  const { t } = useI18n();

  return (
    <ChoiceCards
      legend={t(forDino ? "gameChoice.availableIn" : "gameChoice.game")}
      name="game"
      options={Object.entries(GAME_FULL_LABELS).map(([game, fullName]) => ({
        id: game,
        content: (
          <>
            <GameLogo game={game} />
            <span>{forDino ? t(`gameChoice.${game}`) : fullName}</span>
          </>
        ),
      }))}
      value={value}
      onChange={onChange}
    />
  );
}
