import AssetImage from "../../components/AssetImage/AssetImage.jsx";
import Blank from "../../components/Expedition/Blank.jsx";
import { getDinoImageUrl } from "../../utils/dinoIcons";
import { mapImageOf } from "../../utils/mapImages";

const DEFAULT_MAP_URL = "/assets/maps/ragnarok.webp";
const HERD_SIZE = 5;

export default function HistoryBlank({ companion, map, tames = [], ...blank }) {
  const herd = [...new Map(tames.map(({ dino_id: id, dino }) => [id, dino])).entries()].slice(
    0,
    HERD_SIZE
  );
  const companionUrl = companion.image_url || getDinoImageUrl(companion.name);

  return (
    <Blank
      {...blank}
      heading="h3"
      art={
        <div className={herd.length ? "scene" : "scene unknown"} aria-hidden="true">
          <div className="ground">
            <AssetImage src={map ? mapImageOf(map) : DEFAULT_MAP_URL} alt="" />
          </div>
          {herd.length ? (
            <div className="herd">
              {herd.map(([id, dino]) => (
                <AssetImage
                  key={id}
                  src={dino.image_url}
                  sources={[getDinoImageUrl(dino.name)]}
                  alt=""
                  referrerPolicy="no-referrer"
                />
              ))}
            </div>
          ) : (
            <div
              className="dinoArt outlineArt"
              style={{ "--dino": `url(${JSON.stringify(companionUrl)})` }}
            />
          )}
        </div>
      }
    />
  );
}
