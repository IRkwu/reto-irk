import { useI18n } from "../../i18n";
import { statusOf } from "../../utils/records.js";
import ChooserField from "./ChooserField.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import MapPicture from "./MapPicture.jsx";

export default function ChallengeChoice({
  records,
  mapsById,
  selectedId,
  allowAll = false,
  onChange,
}) {
  const { t } = useI18n();
  const items = [
    ...(allowAll ? [{ id: null }] : []),
    ...records.map(({ challenge }) => ({
      id: challenge.id,
      challenge,
      map: mapsById.get(challenge.map_id),
    })),
  ];

  function mapName(map) {
    return map?.name || t("common.noMap");
  }

  function nameOf({ challenge }) {
    return challenge ? challenge.name : t("playersPage.allChallenges");
  }

  function keywordsOf(item) {
    const { challenge, map } = item;
    return challenge
      ? `#${challenge.id} ${challenge.name} ${mapName(map)} ${t(`status.${statusOf(challenge)}`)}`
      : nameOf(item);
  }

  function renderChoice(item, withStatus) {
    const { challenge, map } = item;

    if (!challenge) {
      return (
        <>
          <ExpeditionIcon name="challenges" />
          <span>{nameOf(item)}</span>
        </>
      );
    }

    return (
      <>
        <MapPicture map={map} className="thumb" />
        <span>
          <b>{challenge.name}</b>
          <small>
            #{challenge.id} · {mapName(map)}
            {withStatus ? ` · ${t(`status.${statusOf(challenge)}`)}` : null}
          </small>
        </span>
      </>
    );
  }

  return (
    <ChooserField
      id="statsChallenge"
      label={t("playersPage.chooseChallenge")}
      hint={t("playersPage.searchChallenge")}
      items={items}
      selectedId={selectedId ?? null}
      nameOf={nameOf}
      keywordsOf={keywordsOf}
      renderItem={(item) => renderChoice(item, true)}
      renderValue={(item) => renderChoice(item, false)}
      onChange={onChange}
    />
  );
}
