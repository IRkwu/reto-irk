import DinoName from "./DinoName.jsx";
import Picture from "./Picture.jsx";

export default function DinoOption({ dino }) {
  return (
    <>
      <Picture dino={dino} loading="lazy" />
      <DinoName name={dino.name} />
    </>
  );
}
