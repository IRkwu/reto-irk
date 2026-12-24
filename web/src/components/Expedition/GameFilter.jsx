import { useI18n } from "../../i18n";
import { GAME_LABELS } from "../../utils/gameLabels";
import GameLogo from "./GameLogo.jsx";
import OptionGroup from "./OptionGroup.jsx";

export default function GameFilter({ value, onChange }) {
  const { t } = useI18n();

  return (
    <OptionGroup
      label={t("gameChoice.game")}
      options={[
        { id: "", content: t("filters.games.all") },
        ...Object.entries(GAME_LABELS).map(([game, label]) => ({
          id: game,
          content: (
            <>
              <GameLogo game={game} />
              {label}
            </>
          ),
        })),
      ]}
      value={value}
      onChange={onChange}
    />
  );
}
