import { mapImageOf } from "../../utils/mapImages";
import Picture from "./Picture.jsx";

export default function MapPicture({ map, ...picture }) {
  return <Picture {...picture} src={mapImageOf(map)} fallbackIcon="maps" />;
}
