import Picture from "./Picture.jsx";

export default function BannerArt({ banner, className }) {
  return <Picture dino={banner.dino} className={className} />;
}
