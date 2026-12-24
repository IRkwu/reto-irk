import Stepper from "../../components/Expedition/Stepper.jsx";
import Switch from "../../components/Expedition/Switch.jsx";
import { useI18n } from "../../i18n";
import {
  canSpread,
  iconSide,
  photoSide,
  showsBar,
  showsImage,
  stepValue,
  wordsAlign,
} from "../../utils/overlayLayout.js";
import AlignChoice from "./AlignChoice.jsx";
import ObsChoice from "./ObsChoice.jsx";
import { RELOCATE, THREE_SIDES, textOptions } from "./obsOptions.js";

const TWO_SIDES = { left: "left", right: "right" };
const DISTRIBUTIONS = { list: "list", row: "row" };
const SHOWN = { all: "photoAndName", photo: "photo", name: "name" };
const LIVES_FORMS = { number: "number", bar: "bar", hearts: "hearts" };
const FIGURES = { done: "done", left: "remaining", percent: "percent" };

function AlignText({ id, layout, overlay, playerId, onChange }) {
  const { t } = useI18n();
  const aligns = canSpread(id, layout) ? { spread: "spread", ...THREE_SIDES } : THREE_SIDES;

  return (
    <AlignChoice
      id={id}
      field="align"
      label={t("obsConfig.alignText")}
      options={textOptions(t, aligns)}
      value={wordsAlign(id, layout)}
      layout={layout}
      overlay={overlay}
      playerId={playerId}
      onChange={(align) => onChange({ align }, RELOCATE)}
    />
  );
}

function AlignIcon({ id, layout, onChange }) {
  const { t } = useI18n();

  if (layout.style === "original") {
    return null;
  }
  return (
    <ObsChoice
      label={t("obsConfig.alignIcon")}
      options={textOptions(t, layout.style === "hud" ? THREE_SIDES : TWO_SIDES)}
      value={iconSide(id, layout)}
      onChange={(side) => onChange({ side }, RELOCATE)}
    />
  );
}

export function AlignPhoto({ id, label, layout, onChange }) {
  const { t } = useI18n();

  return (
    <ObsChoice
      label={label}
      options={textOptions(t, TWO_SIDES)}
      value={photoSide(id, layout)}
      onChange={(side) => onChange({ side }, RELOCATE)}
    />
  );
}

function ListChoices({ own, onChange }) {
  const { t } = useI18n();

  return (
    <>
      <ObsChoice
        label={t("obsConfig.distribution")}
        options={textOptions(t, DISTRIBUTIONS)}
        value={own.list}
        onChange={(list) => onChange({ list }, RELOCATE)}
      />
      <ObsChoice
        label={t("obsConfig.show")}
        options={textOptions(t, SHOWN)}
        value={own.show}
        onChange={(show) => onChange({ show }, RELOCATE)}
      />
    </>
  );
}

function TitleSettings(props) {
  const { layout, onChange } = props;
  const { t } = useI18n();
  const own = layout.blocks.title;
  const hasImage = showsImage(layout);

  return (
    <>
      <Switch checked={hasImage} onChange={(image) => onChange({ image }, RELOCATE)}>
        {t("obsConfig.mapImage")}
      </Switch>
      {hasImage && layout.style !== "card" ? (
        <AlignPhoto id="title" label={t("obsConfig.alignImage")} layout={layout} onChange={onChange} />
      ) : null}
      <AlignText id="title" {...props} />
      <Switch checked={own.map} onChange={(map) => onChange({ map }, RELOCATE)}>
        {t("obsConfig.mapName")}
      </Switch>
      <Switch checked={own.zone} onChange={(zone) => onChange({ zone }, RELOCATE)}>
        {t("obsConfig.zone")}
      </Switch>
    </>
  );
}

function LivesSettings(props) {
  const { layout, onChange } = props;
  const { t } = useI18n();
  const own = layout.blocks.lives;

  return (
    <>
      <ObsChoice
        label={t("obsConfig.showAs")}
        options={textOptions(t, LIVES_FORMS)}
        value={own.form}
        onChange={(form) => onChange({ form }, RELOCATE)}
      />
      {own.form === "hearts" ? null : (
        <>
          <AlignIcon id="lives" layout={layout} onChange={onChange} />
          <AlignText id="lives" {...props} />
        </>
      )}
      <Switch checked={own.initial} onChange={(initial) => onChange({ initial }, RELOCATE)}>
        {t("obsConfig.initialLives")}
      </Switch>
      <Stepper
        label={t("obsConfig.warning")}
        value={own.warning ? String(own.warning) : t("obsConfig.never")}
        onStep={(direction) => onChange({ warning: stepValue("warning", own.warning, direction) })}
      />
    </>
  );
}

function TamesSettings(props) {
  const { layout, onChange } = props;
  const { t } = useI18n();
  const own = layout.blocks.tames;

  return (
    <>
      <ObsChoice
        label={t("obsConfig.show")}
        options={textOptions(t, FIGURES)}
        value={own.figure}
        onChange={(figure) => onChange({ figure }, RELOCATE)}
      />
      <AlignIcon id="tames" layout={layout} onChange={onChange} />
      <AlignText id="tames" {...props} />
      <Switch checked={showsBar(layout)} onChange={(bar) => onChange({ bar }, RELOCATE)}>
        {t("obsConfig.progressBar")}
      </Switch>
      <Switch checked={own.last} onChange={(last) => onChange({ last }, RELOCATE)}>
        {t("obsConfig.latest")}
      </Switch>
    </>
  );
}

function PlayersSettings({ layout, onChange }) {
  const { t } = useI18n();
  const own = layout.blocks.players;

  return (
    <>
      <ListChoices own={own} onChange={onChange} />
      <Switch checked={own.count} onChange={(count) => onChange({ count }, RELOCATE)}>
        {t("obsConfig.tamesEach")}
      </Switch>
      {own.list === "list" && own.show === "all" ? (
        <AlignPhoto id="players" label={t("obsConfig.alignPhoto")} layout={layout} onChange={onChange} />
      ) : null}
    </>
  );
}

function PendingPhotoChoice({ layout, overlay, playerId, onChange }) {
  const { t } = useI18n();
  const own = layout.blocks.pending;

  if (own.show === "photo") {
    return (
      <AlignChoice
        id="pending"
        field="side"
        label={t("obsConfig.alignPhoto")}
        options={textOptions(t, THREE_SIDES)}
        value={photoSide("pending", layout)}
        layout={layout}
        overlay={overlay}
        playerId={playerId}
        onChange={(side) => onChange({ side }, RELOCATE)}
      />
    );
  }
  if (own.list === "list" && own.show === "all") {
    return <AlignPhoto id="pending" label={t("obsConfig.alignPhoto")} layout={layout} onChange={onChange} />;
  }
  return null;
}

function PendingSettings(props) {
  const { layout, playerName, onChange } = props;
  const { t } = useI18n();
  const own = layout.blocks.pending;

  return (
    <>
      <ObsChoice
        label={t("obsConfig.dinosOf")}
        options={[
          { id: "own", content: playerName },
          { id: "all", content: t("obsConfig.everyone") },
        ]}
        value={own.owner}
        onChange={(owner) => onChange({ owner }, RELOCATE)}
      />
      <ListChoices own={own} onChange={onChange} />
      <Stepper
        label={t("obsConfig.atOnce")}
        value={own.amount}
        onStep={(direction) => onChange({ amount: stepValue("amount", own.amount, direction) }, RELOCATE)}
      />
      <Stepper
        label={t("obsConfig.changeEvery")}
        value={t("obsConfig.seconds", { count: own.every })}
        onStep={(direction) => onChange({ every: stepValue("every", own.every, direction) })}
      />
      <PendingPhotoChoice {...props} />
      <AlignText id="pending" {...props} />
      <Switch checked={own.count} onChange={(count) => onChange({ count }, RELOCATE)}>
        {t("obsConfig.titleAndTotal")}
      </Switch>
    </>
  );
}

const SETTINGS = {
  title: TitleSettings,
  lives: LivesSettings,
  tames: TamesSettings,
  players: PlayersSettings,
  pending: PendingSettings,
};

export default function BlockOwnSettings({ id, ...props }) {
  const Settings = SETTINGS[id];
  return Settings ? <Settings {...props} /> : null;
}
