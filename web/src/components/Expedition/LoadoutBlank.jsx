import Picture from "./Picture.jsx";

const HERD_SIZE = 5;

export default function LoadoutBlank({ title, dinos, caught = false }) {
  return (
    <div className={caught ? "loadoutBlank" : "loadoutBlank unseen"}>
      <strong>{title}</strong>
      <div className="lineArt" aria-hidden="true">
        {dinos.slice(0, HERD_SIZE).map((dino) => (
          <Picture key={dino.id ?? dino.name} dino={dino} />
        ))}
      </div>
    </div>
  );
}
