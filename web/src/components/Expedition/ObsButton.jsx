import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../../i18n";
import {
  buildOverlayUrl,
  hasSeenObsConfigGuide,
  markObsConfigGuideSeen,
} from "../../utils/overlayConfig";
import { useNotifications } from "../Notifications";
import Dialog from "./Dialog.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

function LinkField({ label, value }) {
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current.focus();
    inputRef.current.select();
  }, [value]);

  return <input ref={inputRef} readOnly aria-label={label} value={value} />;
}

export default function ObsButton({ challenge, withCopy = false }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { success } = useNotifications();
  const buttonRef = useRef(null);
  const [manualLink, setManualLink] = useState(null);

  async function copyLink() {
    if (!hasSeenObsConfigGuide()) {
      markObsConfigGuideSeen();
      navigate("/obs/config?firstObsConfig=1");
      return;
    }

    const url = new URL(buildOverlayUrl(challenge.id), window.location.origin).toString();

    try {
      await navigator.clipboard.writeText(url);
      success(t("challenges.obsCopied"));
    } catch {
      const container = buttonRef.current?.closest("[data-expedition]");
      if (container) {
        setManualLink({ url, container });
      }
    }
  }

  const obsLink = (
    <button
      ref={buttonRef}
      type="button"
      className="outline obsLink"
      aria-label={t("challenges.obsLabel", { name: challenge.name })}
      onClick={copyLink}
    >
      <ExpeditionIcon name="obs" />
      <span>{t("challenges.obs")}</span>
    </button>
  );

  return (
    <>
      {withCopy ? (
        <div className="obsShortcut">
          {obsLink}
          <button
            type="button"
            className="square"
            title={t("play.copyObsLink")}
            aria-label={t("play.copyObsLink")}
            onClick={copyLink}
          >
            <ExpeditionIcon name="copy" />
          </button>
        </div>
      ) : (
        obsLink
      )}
      {manualLink
        ? createPortal(
            <Dialog open title={t("challenges.obsLinkTitle")} onClose={() => setManualLink(null)}>
              <LinkField label={t("challenges.obsLinkTitle")} value={manualLink.url} />
            </Dialog>,
            manualLink.container
          )
        : null}
    </>
  );
}
