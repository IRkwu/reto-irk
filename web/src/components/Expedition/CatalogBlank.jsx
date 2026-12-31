import { useI18n } from "../../i18n";
import { countLabel } from "../../utils/countLabel.js";
import { getGameLabel, WIDEST_GAME } from "../../utils/gameLabels";
import { matchesText, shorten } from "../../utils/listing.js";
import BlankScene from "./BlankScene.jsx";
import Button from "./Button.jsx";
import ClearSearchButton from "./ClearSearchButton.jsx";
import CreateNamedButton from "./CreateNamedButton.jsx";

export default function CatalogBlank({
  section,
  texts,
  search,
  game,
  items,
  onShowWidest,
  onClearSearch,
  onCreate,
}) {
  const { t } = useI18n();
  const query = search.trim();
  const names = { query: shorten(query), game: getGameLabel(game), widest: getGameLabel(WIDEST_GAME) };
  const elsewhere = items.filter((item) => matchesText(item.name, query)).length;

  if (elsewhere) {
    return (
      <BlankScene
        section={section}
        unknown
        title={t(query ? "catalogBlank.notInGame" : `${texts}.blank.emptyGame`, names)}
        text={countLabel(
          (key, values) => t(key, { ...names, ...values }),
          elsewhere,
          query ? "catalogBlank.oneMatch" : "catalogBlank.oneItem",
          query ? "catalogBlank.manyMatches" : "catalogBlank.manyItems"
        )}
      >
        <Button variant="primary" onClick={onShowWidest}>
          {t("catalogBlank.showWidest", names)}
        </Button>
        {query ? <ClearSearchButton onClick={onClearSearch} /> : null}
      </BlankScene>
    );
  }

  return (
    <BlankScene
      section={section}
      unknown
      title={t(`${texts}.blank.noMatch`, names)}
      text={t(`${texts}.blank.noMatchHint`)}
    >
      <ClearSearchButton onClick={onClearSearch} />
      <CreateNamedButton query={query} onCreate={onCreate} />
    </BlankScene>
  );
}
