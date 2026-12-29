import AssetImage from "../AssetImage/AssetImage.jsx";
import Blank from "./Blank.jsx";

const SCENES = {
  challenges: { dino: "rex", map: "the_island" },
  players: { dino: "direwolf", map: "ragnarok" },
  dinos: { dino: "oviraptor", map: "valguero" },
  maps: { dino: "pteranodon", map: "fjordur", flying: true },
};

export default function BlankScene({ section, unknown = false, ...blank }) {
  const { dino, map, flying } = SCENES[section];
  const dinoUrl = `/assets/dinos/${dino}.webp`;
  const className = ["scene", unknown && "unknown", flying && "flying"].filter(Boolean).join(" ");

  return (
    <Blank
      {...blank}
      art={
        <div className={className} aria-hidden="true">
          <div className="ground">
            <AssetImage src={`/assets/maps/${map}.webp`} alt="" />
          </div>
          {unknown ? (
            <div className="dinoArt outlineArt" style={{ "--dino": `url("${dinoUrl}")` }} />
          ) : (
            <AssetImage src={dinoUrl} className="dinoArt" alt="" />
          )}
        </div>
      }
    />
  );
}
