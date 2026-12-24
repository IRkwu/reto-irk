import { getDinoImageUrl } from "../../utils/dinoIcons";
import AssetImage from "../AssetImage/AssetImage.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function Picture({ src, dino, className = "", alt = "", fallbackIcon = "dinos", ...imageProps }) {
  return (
    <AssetImage
      {...imageProps}
      src={src || dino?.image_url}
      sources={dino ? [getDinoImageUrl(dino.name)] : []}
      className={className}
      alt={alt}
      referrerPolicy="no-referrer"
      fallback={
        <span className={`fallback ${className}`.trim()}>
          <ExpeditionIcon name={fallbackIcon} />
        </span>
      }
    />
  );
}
