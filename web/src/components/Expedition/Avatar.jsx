import AssetImage from "../AssetImage/AssetImage.jsx";

export default function Avatar({ player }) {
  const name = player?.name || "";
  const isEtched = player?.icon_url?.startsWith("/assets/dinos_icons/");

  return (
    <AssetImage
      src={player?.icon_url}
      className={isEtched ? "avatar etched" : "avatar"}
      alt=""
      referrerPolicy="no-referrer"
      fallback={
        <span className={`avatar color${(player?.id || 0) % 3}`}>{name.slice(0, 2).toUpperCase()}</span>
      }
    />
  );
}
