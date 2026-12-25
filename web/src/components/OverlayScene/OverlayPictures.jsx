import { useState } from "react";
import { getDinoIconUrl, getDinoImageUrl } from "../../utils/dinoIcons";
import { faceColor } from "../../utils/overlayLook.js";
import AssetImage from "../AssetImage/AssetImage.jsx";
import ExpeditionIcon from "../Expedition/ExpeditionIcon.jsx";

export function OverlayFace({ playerId, name, iconUrl }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const hasPhoto = Boolean(iconUrl) && failedUrl !== iconUrl;
  const isDrawn = iconUrl?.startsWith("/assets/dinos_icons/");
  const className = ["ov-face", hasPhoto && "ov-has-photo", hasPhoto && isDrawn && "ov-drawn"].filter(Boolean).join(" ");

  return (
    <span className={className} style={{ "--ov-face": faceColor(playerId) }}>
      {hasPhoto ? (
        <img src={iconUrl} alt="" referrerPolicy="no-referrer" onError={() => setFailedUrl(iconUrl)} />
      ) : (
        (name || "").slice(0, 2).toUpperCase()
      )}
    </span>
  );
}

export function OverlayDino({ style, name, imageUrl }) {
  const drawing = style === "expedition" ? getDinoIconUrl(name) : null;

  return (
    <AssetImage
      src={drawing || imageUrl}
      sources={[imageUrl, getDinoImageUrl(name)]}
      alt=""
      referrerPolicy="no-referrer"
      fallback={<ExpeditionIcon name="dinos" size={24} />}
    />
  );
}
