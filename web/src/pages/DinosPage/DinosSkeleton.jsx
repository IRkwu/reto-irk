import EditionsSkeleton from "../../components/Expedition/EditionsSkeleton.jsx";
import Skeleton, { Bone } from "../../components/Expedition/Skeleton.jsx";

const NAMES = ["46%", "78%", "56%", "64%"];
const CARD_COUNT = 16;
const MAP_COUNT = 14;

function HabitatBones() {
  return (
    <div className="habitats">
      {Array.from({ length: MAP_COUNT }, (_, index) => (
        <a key={index}>
          <i className="thumb" />
          <Bone width={NAMES[index % NAMES.length]} />
        </a>
      ))}
    </div>
  );
}

export function HabitatsSkeleton() {
  return (
    <Skeleton>
      <HabitatBones />
    </Skeleton>
  );
}

export default function DinosSkeleton() {
  return (
    <Skeleton className="bestiary">
      <div className="grid">
        {Array.from({ length: CARD_COUNT }, (_, index) => (
          <article className="creature" key={index}>
            <div className="portrait">
              <i />
              <span>
                <strong>
                  <Bone width={NAMES[index % NAMES.length]} />
                </strong>
                <EditionsSkeleton />
              </span>
            </div>
          </article>
        ))}
      </div>
      <section className="dossier">
        <div className="illustration" />
        <div className="facts">
          <div className="person">
            <h2 className="grow">
              <Bone width="5em" />
            </h2>
            <i className="slab short" />
          </div>
          <EditionsSkeleton />
          <h3>
            <Bone width="130px" />
          </h3>
          <HabitatBones />
        </div>
      </section>
    </Skeleton>
  );
}
