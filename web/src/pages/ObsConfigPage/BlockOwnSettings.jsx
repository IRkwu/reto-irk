import Stepper from "../../components/Expedition/Stepper.jsx";
import Switch from "../../components/Expedition/Switch.jsx";
import { useI18n } from "../../i18n";
import { showsBar, stepValue } from "../../utils/overlayLayout.js";
import AlignChoice from "./AlignChoice.jsx";
import ObsChoice from "./ObsChoice.jsx";
import { RELOCATE, textOptions } from "./obsOptions.js";

const PLAYER_DISTRIBUTIONS = { list: "list", row: "row" };
const DINO_DISTRIBUTIONS = { list: "list", grid: "twoColumns", row: "row" };
const SHOWN = { all: "photoAndName", photo: "photo", name: "name" };
const LIVES_FORMS = { number: "number", bar: "bar", hearts: "hearts" };
const TOTALS = { apart: "apart", beside: "beside" };
const FIGURES = { done: "done", left: "remaining", percent: "percent" };

function DistributionChoice({ own, distributions, onChange }) {
  const { t } = useI18n();

  return (
    <ObsChoice
      label={t("obsConfig.distribution")}
      options={textOptions(t, distributions)}
      value={own.list}
      onChange={(list) => onChange({ list }, RELOCATE)}
    />
  );
}

function ShownChoice({ own, onChange }) {
  const { t } = useI18n();

  return (
    <ObsChoice
      label={t("obsConfig.show")}
      options={textOptions(t, SHOWN)}
      value={own.show}
      onChange={(show) => onChange({ show }, RELOCATE)}
    />
  );
}

function TitleSettings(props) {
  const { layout, onChange } = props;
  const { t } = useI18n();
  const own = layout.blocks.title;

  return (
    <>
      <div className="obsColumn">
        <Switch checked={own.image} onChange={(image) => onChange({ image }, RELOCATE)}>
          {t("obsConfig.mapImage")}
        </Switch>
        <Switch checked={own.zone} onChange={(zone) => onChange({ zone }, RELOCATE)}>
          {t("obsConfig.zone")}
        </Switch>
      </div>
      <div className="obsColumn">
        <Switch checked={own.map} onChange={(map) => onChange({ map }, RELOCATE)}>
          {t("obsConfig.mapName")}
        </Switch>
        <AlignChoice id="title" {...props} />
      </div>
    </>
  );
}

function LivesSettings(props) {
  const { layout, onChange } = props;
  const { t } = useI18n();
  const own = layout.blocks.lives;

  return (
    <>
      <div className="obsColumn">
        <ObsChoice
          label={t("obsConfig.showAs")}
          options={textOptions(t, LIVES_FORMS)}
          value={own.form}
          onChange={(form) => onChange({ form }, RELOCATE)}
        />
        <Switch checked={own.initial} onChange={(initial) => onChange({ initial }, RELOCATE)}>
          {t("obsConfig.initialLives")}
        </Switch>
      </div>
      <div className="obsColumn">
        <AlignChoice id="lives" {...props} />
        <Stepper
          label={t("obsConfig.warning")}
          value={own.warning ? String(own.warning) : t("obsConfig.never")}
          onStep={(direction) => onChange({ warning: stepValue("warning", own.warning, direction) })}
        />
      </div>
    </>
  );
}

function TamesSettings(props) {
  const { layout, onChange } = props;
  const { t } = useI18n();
  const own = layout.blocks.tames;

  return (
    <>
      <div className="obsColumn">
        <ObsChoice
          label={t("obsConfig.show")}
          options={textOptions(t, FIGURES)}
          value={own.figure}
          onChange={(figure) => onChange({ figure }, RELOCATE)}
        />
        <Switch checked={showsBar(layout)} onChange={(bar) => onChange({ bar }, RELOCATE)}>
          {t("obsConfig.progressBar")}
        </Switch>
      </div>
      <div className="obsColumn">
        <AlignChoice id="tames" {...props} />
        <Switch checked={own.last} onChange={(last) => onChange({ last }, RELOCATE)}>
          {t("obsConfig.latest")}
        </Switch>
      </div>
    </>
  );
}

function PlayersSettings(props) {
  const { layout, onChange } = props;
  const { t } = useI18n();
  const own = layout.blocks.players;

  return (
    <>
      <div className="obsColumn">
        <DistributionChoice own={own} distributions={PLAYER_DISTRIBUTIONS} onChange={onChange} />
        <Switch checked={own.count} onChange={(count) => onChange({ count }, RELOCATE)}>
          {t("obsConfig.tamesEach")}
        </Switch>
      </div>
      <div className="obsColumn">
        <ShownChoice own={own} onChange={onChange} />
        <AlignChoice id="players" {...props} />
      </div>
    </>
  );
}

function PendingSettings(props) {
  const { layout, playerName, onChange } = props;
  const { t } = useI18n();
  const own = layout.blocks.pending;

  return (
    <>
      <div className="obsColumn">
        <ObsChoice
          label={t("obsConfig.dinosOf")}
          options={[
            { id: "own", title: playerName, content: <span className="obsName">{playerName}</span> },
            { id: "all", content: t("obsConfig.everyone") },
          ]}
          value={own.owner}
          onChange={(owner) => onChange({ owner }, RELOCATE)}
        />
        <DistributionChoice own={own} distributions={DINO_DISTRIBUTIONS} onChange={onChange} />
        <Stepper
          label={t("obsConfig.atOnce")}
          value={own.amount}
          onStep={(direction) => onChange({ amount: stepValue("amount", own.amount, direction) }, RELOCATE)}
        />
        <Switch checked={own.count} onChange={(count) => onChange({ count }, RELOCATE)}>
          {t("obsConfig.titleAndTotal")}
        </Switch>
      </div>
      <div className="obsColumn">
        <ShownChoice own={own} onChange={onChange} />
        <AlignChoice id="pending" {...props} />
        <Stepper
          label={t("obsConfig.changeEvery")}
          value={t("obsConfig.seconds", { count: own.every })}
          onStep={(direction) => onChange({ every: stepValue("every", own.every, direction) })}
        />
        <ObsChoice
          label={t("obsConfig.total")}
          options={textOptions(t, TOTALS)}
          value={own.total}
          isIdle={!own.count}
          onChange={(total) => onChange({ total }, RELOCATE)}
        />
      </div>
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
