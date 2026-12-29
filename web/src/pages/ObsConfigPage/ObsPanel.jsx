import { useState } from "react";
import Avatar from "../../components/Expedition/Avatar.jsx";
import ChooserDialog from "../../components/Expedition/ChooserDialog.jsx";
import ChooserField from "../../components/Expedition/ChooserField.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import Switch from "../../components/Expedition/Switch.jsx";
import ThemeSwatch from "../../components/Expedition/ThemeSwatch.jsx";
import { useI18n } from "../../i18n";
import { buildOverlayPath } from "../../utils/obsLink.js";
import { BLOCKS, FORMATS, STAGE_WIDTH, STYLES, createLayout } from "../../utils/overlayLayout.js";
import { stillAlerts } from "../../utils/overlaySamples.js";
import { themePresets } from "../../utils/settings";
import { LayoutThumb, StyleSample } from "./ScaledScenes.jsx";

const BLOCK_ICONS = {
  title: "title",
  lives: "heart",
  tames: "dinos",
  players: "players",
  pending: "pending",
  alerts: "bell",
};
const BACKDROPS = { night: "night", day: "day", empty: "empty", image: "ownImage" };
const FORMAT_ITEMS = Object.entries(FORMATS).map(([id, height]) => ({ id, height }));
const MENU_MIN_WIDTH = 230;

export function ObsTitle({ className, heading, canUndo, onBack, onUndo }) {
  const { t } = useI18n();
  const Heading = heading;

  return (
    <div className={className}>
      <button type="button" className="return" onClick={onBack}>
        <ExpeditionIcon name="back" />
        {t("obsConfig.back")}
      </button>
      <Heading>{t("obsConfig.title")}</Heading>
      <button
        type="button"
        className="square"
        title={t("obsConfig.undoTitle")}
        aria-label={t("obsConfig.undo")}
        disabled={!canUndo}
        onClick={onUndo}
      >
        <ExpeditionIcon name="reset" />
      </button>
    </div>
  );
}

export default function ObsPanel({
  players,
  playerId,
  challengeId,
  overlay,
  editor,
  selectedId,
  backdrop,
  onBack,
  onSelectPlayer,
  onCopy,
  onToggleBlock,
  onBackdrop,
  onChangeImage,
  onRemoveImage,
  onChangeSound,
  onOpenSounds,
}) {
  const { language, t } = useI18n();
  const [copyAnchor, setCopyAnchor] = useState(null);
  const { layout, layouts, connectedIds, change } = editor;
  const player = players.find(({ id }) => id === playerId);
  const sampleAlert = stillAlerts(overlay, createLayout().blocks.alerts)[0];
  const copyItems = [
    ...players
      .filter(({ id }) => id !== playerId)
      .map((other) => ({ id: other.id, player: other, isAction: true })),
    { id: "initial", divided: true, isAction: true },
  ];

  function copy(item) {
    setCopyAnchor(null);
    onCopy(item.id);
  }

  function blockOption(id) {
    const { visible } = layout.blocks[id];
    const name = t(`obsConfig.blocks.${id}`);

    return {
      id,
      className: visible ? undefined : "isHidden",
      "aria-label": visible ? name : t("obsConfig.hiddenBlock", { name }),
      title: visible ? name : t("obsConfig.showBlock", { name }),
      content: (
        <>
          <ExpeditionIcon name={visible ? BLOCK_ICONS[id] : "eyeOff"} size={20} />
          <span>{t(`obsConfig.shortBlocks.${id}`)}</span>
        </>
      ),
    };
  }

  return (
    <aside className="obsSide">
      <ObsTitle className="obsTitle" heading="h1" canUndo={editor.canUndo} onBack={onBack} onUndo={editor.undo} />
      {editor.hasSaveFailed ? (
        <StateNotice
          kind="error"
          message={t("obsConfig.saveError")}
          actionLabel={t("common.retry")}
          onAction={editor.retrySave}
        />
      ) : null}

      <section>
        <div className="obsHeading">
          <h2>{t("obsConfig.layouts")}</h2>
          <button
            type="button"
            aria-haspopup="dialog"
            title={t("obsConfig.copyTitle")}
            onClick={(event) => setCopyAnchor(event.currentTarget)}
          >
            <ExpeditionIcon name="copy" size={16} />
            {t("obsConfig.copy")}
          </button>
        </div>
        <div className="obsLayouts" role="group" aria-label={t("obsConfig.layouts")}>
          {players.map(({ id, name }) => {
            const isLive = connectedIds.includes(id);
            return (
              <div key={id} className="obsLayout">
                <button type="button" aria-pressed={id === playerId} onClick={() => onSelectPlayer(id)}>
                  <LayoutThumb layout={layouts[id] || createLayout()} overlay={overlay} playerId={id} />
                  <span className="obsOwner">
                    <b>{name}</b>
                    <small className={isLive ? "obsStatus isLive" : "obsStatus"}>
                      {t(isLive ? "obsConfig.live" : "obsConfig.offline")}
                    </small>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
        {copyAnchor ? (
          <ChooserDialog
            open
            anchor={copyAnchor}
            minWidth={MENU_MIN_WIDTH}
            label={t("obsConfig.copyTo", { name: player.name })}
            items={copyItems}
            keywordsOf={(item) => item.player?.name}
            renderItem={(item) =>
              item.player ? (
                <>
                  <Avatar player={item.player} />
                  <span>{t("obsConfig.copyFrom", { name: item.player.name })}</span>
                </>
              ) : (
                <>
                  <ExpeditionIcon name="reset" />
                  <span>{t("obsConfig.copyInitial")}</span>
                </>
              )
            }
            onChoose={copy}
            onClose={() => setCopyAnchor(null)}
          />
        ) : null}
      </section>

      <section className="obsBlocksSection">
        <h2>{t("obsConfig.blocksTitle")}</h2>
        <OptionGroup
          className="obsBlocks"
          label={t("obsConfig.blocksTitle")}
          options={BLOCKS.map(blockOption)}
          value={selectedId}
          onChange={onToggleBlock}
        />
      </section>

      <section>
        <h2>{t("obsConfig.style")}</h2>
        <OptionGroup
          className="obsStyles"
          label={t("obsConfig.style")}
          options={STYLES.map((style) => ({
            id: style,
            content: (
              <>
                <StyleSample style={style} theme={layout.theme} alert={sampleAlert} overlay={overlay} />
                <span>{t(`obsConfig.styles.${style}`)}</span>
              </>
            ),
          }))}
          value={layout.style}
          onChange={(style) => change((current) => ({ ...current, style }), { relocate: true })}
        />
        <div className="obsPair">
          <ChooserField
            label={t("obsConfig.colors")}
            minWidth={MENU_MIN_WIDTH}
            items={themePresets}
            selectedId={layout.theme}
            nameOf={(theme) => t(`settings.themes.${theme.id}`)}
            renderItem={(theme) => (
              <>
                <ThemeSwatch theme={theme.id} />
                <span>{t(`settings.themes.${theme.id}`)}</span>
              </>
            )}
            onChange={(theme) => change((current) => ({ ...current, theme }))}
          />
          <ChooserField
            label={t("obsConfig.format")}
            minWidth={MENU_MIN_WIDTH}
            items={FORMAT_ITEMS}
            selectedId={layout.format}
            nameOf={(format) => format.id}
            renderItem={(format) => (
              <span>
                {format.id}
                <small>
                  {STAGE_WIDTH} × {format.height}
                </small>
              </span>
            )}
            renderValue={(format) => <span>{format.id}</span>}
            onChange={(format) => change((current) => ({ ...current, format }), { relocate: true })}
          />
        </div>
      </section>

      <section className="obsSounds">
        <div className="obsHeading">
          <h2>{t("obsConfig.soundsTitle")}</h2>
          <Switch label={t("obsConfig.soundsTitle")} checked={layout.blocks.alerts.sound} onChange={onChangeSound} />
        </div>
        {layout.blocks.alerts.sound ? (
          <button
            type="button"
            className="pickButton"
            aria-haspopup="dialog"
            aria-label={t("obsConfig.chooseSounds")}
            onClick={onOpenSounds}
          >
            <ExpeditionIcon name="sound" />
            <span>{t("obsConfig.chooseSounds")}</span>
            <ExpeditionIcon name="down" />
          </button>
        ) : null}
      </section>

      <section className="obsPreview">
        <div className="obsHeading">
          <h2>{t("obsConfig.preview")}</h2>
          {challengeId === null ? null : (
            <a
              href={buildOverlayPath({ challengeId, playerId, language, isPreview: true })}
              target="reto-irk-obs-preview"
              title={t("obsConfig.openPreviewTitle")}
            >
              <ExpeditionIcon name="newTab" size={16} />
              {t("obsConfig.openPreview")}
            </a>
          )}
        </div>
        <OptionGroup
          label={t("obsConfig.backdrop")}
          options={Object.entries(BACKDROPS).map(([id, key]) => ({ id, content: t(`obsConfig.${key}`) }))}
          value={backdrop}
          onChange={onBackdrop}
        />
        {backdrop === "image" ? (
          <p className="hint">
            <span>{t("obsConfig.onlyYou")}</span>
            <button type="button" onClick={onChangeImage}>
              {t("obsConfig.changeImage")}
            </button>
            <button type="button" onClick={onRemoveImage}>
              {t("obsConfig.removeImage")}
            </button>
          </p>
        ) : null}
      </section>
    </aside>
  );
}
