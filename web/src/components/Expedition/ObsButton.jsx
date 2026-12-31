import { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "../../i18n";
import { challengePlayerService } from "../../services/challengeService";
import { overlayService } from "../../services/overlayService";
import { restoreFocus } from "../../utils/focus.js";
import { buildOverlayPath, readObsPlayer, storeObsPlayer } from "../../utils/obsLink.js";
import { FORMATS, STAGE_WIDTH, normalizeLayout } from "../../utils/overlayLayout.js";
import { useNotifications } from "../Notifications";
import Avatar from "./Avatar.jsx";
import BoldValues from "./BoldValues.jsx";
import Button from "./Button.jsx";
import ChooserDialog from "./ChooserDialog.jsx";
import Dialog from "./Dialog.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

const CONFIGURE_ID = "configure";
const MENU_MIN_WIDTH = 230;
const COPIED_NOTICE_MS = 9000;

function LinkField({ label, value }) {
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current.focus();
    inputRef.current.select();
  }, [value]);

  return <input ref={inputRef} readOnly aria-label={label} value={value} />;
}

export default function ObsButton({ challenge }) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { language, t } = useI18n();
  const { success, error } = useNotifications();
  const [anchor, setAnchor] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [menuItems, setMenuItems] = useState(null);
  const [manualUrl, setManualUrl] = useState(null);

  async function openMenu(event) {
    const button = event.currentTarget;
    setAnchor(button);
    setIsLoading(true);

    const participants = await challengePlayerService.list(challenge.id).catch(() => null);
    flushSync(() => setIsLoading(false));
    restoreFocus(button);

    if (!participants) {
      error(t("obsConfig.participantsError"));
      return;
    }

    const playerItems = participants
      .filter((participant) => participant.is_active)
      .map(({ player }) => ({ id: player.id, player }));
    setMenuItems([...playerItems, { id: CONFIGURE_ID, divided: true, isAction: true }]);
  }

  async function copyLink(player) {
    storeObsPlayer(player.id);
    const link = { challengeId: challenge.id, playerId: player.id, language };
    const url = new URL(buildOverlayPath(link), window.location.origin).href;

    try {
      await navigator.clipboard.writeText(url);
    } catch {
      setManualUrl(url);
      return;
    }

    const saved = await overlayService.getLayout(player.id).catch(() => null);
    const values = { challenge: challenge.name, player: player.name };
    if (saved) {
      values.width = STAGE_WIDTH;
      values.height = FORMATS[normalizeLayout(saved.layout).format];
    }

    success(
      <>
        <BoldValues
          template={t(saved ? "obsConfig.copied" : "obsConfig.copiedWithoutSize")}
          values={values}
        />{" "}
        <a href={buildOverlayPath({ ...link, isPreview: true })} target="reto-irk-obs-preview">
          {t("obsConfig.see")}
        </a>
      </>,
      { durationMs: COPIED_NOTICE_MS }
    );
  }

  function choose(item) {
    setMenuItems(null);

    if (item.id === CONFIGURE_ID) {
      navigate(`/obs/config?challenge=${challenge.id}`, { state: { from: pathname + search } });
      return;
    }
    copyLink(item.player);
  }

  function renderItem({ player }) {
    return player ? (
      <>
        <Avatar player={player} />
        <span>{player.name}</span>
      </>
    ) : (
      <>
        <ExpeditionIcon name="edit" />
        <span>{t("obsConfig.title")}</span>
      </>
    );
  }

  return (
    <>
      <Button
        variant="outline"
        className="obsLink"
        aria-haspopup="dialog"
        aria-label={t("challenges.obsLabel", { name: challenge.name })}
        disabled={isLoading}
        onClick={openMenu}
      >
        <ExpeditionIcon name="obs" />
        <span>{t("challenges.obs")}</span>
      </Button>
      {menuItems ? (
        <ChooserDialog
          open
          anchor={anchor}
          minWidth={MENU_MIN_WIDTH}
          label={t("obsConfig.whoFor")}
          items={menuItems}
          selectedId={readObsPlayer()}
          keywordsOf={(item) => item.player?.name}
          renderItem={renderItem}
          onChoose={choose}
          onClose={() => setMenuItems(null)}
        />
      ) : null}
      {manualUrl
        ? createPortal(
            <Dialog open title={t("challenges.obsLinkTitle")} onClose={() => setManualUrl(null)}>
              <LinkField label={t("challenges.obsLinkTitle")} value={manualUrl} />
            </Dialog>,
            anchor.closest("[data-expedition]")
          )
        : null}
    </>
  );
}
