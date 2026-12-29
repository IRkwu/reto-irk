import { GAME_LABELS } from "../../utils/gameLabels";
import { isAvailableInGame } from "../../utils/records.js";
import GameLogo from "./GameLogo.jsx";

export default function Editions({ game: itemGame, compact = false }) {
  const Element = compact ? "small" : "div";

  return (
    <Element className="editions">
      {Object.entries(GAME_LABELS)
        .filter(([game]) => isAvailableInGame(game, itemGame))
        .map(([game, label]) => (
          <span key={game}>
            <GameLogo game={game} />
            {label}
          </span>
        ))}
    </Element>
  );
}
