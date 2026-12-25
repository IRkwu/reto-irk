import { useI18n } from "../../i18n";
import { GAME_LABELS } from "../../utils/gameLabels";
import GameLogo from "./GameLogo.jsx";
import OptionGroup from "./OptionGroup.jsx";

export default function GameFilter({ value, onChange, label, className, counts, labels }) {
  const { t } = useI18n();

  function renderCount(id) {
    return counts ? (
      <>
        {" "}
        <small>{counts[id]}</small>
      </>
    ) : null;
  }

  return (
    <OptionGroup
      className={className}
      label={label || t("gameChoice.game")}
      options={[
        {
          id: "",
          content: (
            <>
              {t("filters.games.all")}
              {renderCount("")}
            </>
          ),
        },
        ...Object.entries(GAME_LABELS).map(([game, gameLabel]) => ({
          id: game,
          content: (
            <>
              <GameLogo game={game} />
              {labels?.[game] || gameLabel}
              {renderCount(game)}
            </>
          ),
        })),
      ]}
      value={value}
      onChange={onChange}
    />
  );
}
