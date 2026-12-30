import EditionsSkeleton from "../../components/Expedition/EditionsSkeleton.jsx";
import Skeleton, { Bone } from "../../components/Expedition/Skeleton.jsx";

const ROW_COUNT = 15;
const NAMES = ["62%", "50%", "72%"];
const ZONE_GROUPS = [1, 3, 4, 2];
const DINO_COUNT = 24;

function ZoneBones() {
  return (
    <div className="spotList zones">
      {ZONE_GROUPS.map((count) => (
        <section key={count}>
          <h3>
            <small className="level">
              <Bone width="58px" />
            </small>
          </h3>
          <div>
            {Array.from({ length: count }, (_, index) => (
              <span className="spot" key={index}>
                <Bone width={NAMES[index % NAMES.length]} />
              </span>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function ZonesSkeleton() {
  return (
    <Skeleton className="zonesLoading">
      <ZoneBones />
    </Skeleton>
  );
}

export function FaunaSkeleton() {
  return (
    <Skeleton className="faunaGrid">
      {Array.from({ length: DINO_COUNT }, (_, index) => (
        <li key={index}>
          <i className="art" />
          <Bone width={NAMES[index % NAMES.length]} />
        </li>
      ))}
    </Skeleton>
  );
}

export default function MapsSkeleton() {
  return (
    <Skeleton className="atlas">
      <div className="mapList">
        <div className="mapRows" style={{ "--half": Math.ceil(ROW_COUNT / 2) }}>
          {Array.from({ length: ROW_COUNT }, (_, index) => (
            <div className="mapRow" key={index}>
              <div className="selectEntry">
                <i className="thumb" />
                <span className="grow">
                  <strong>
                    <Bone width={NAMES[index % NAMES.length]} />
                  </strong>
                  <small>
                    <Bone width="84%" />
                  </small>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <article className="mapDetail">
        <div className="mapHeading">
          <div>
            <div className="mapTitle">
              <h2>
                <Bone width="5em" />
              </h2>
              <i className="square" />
            </div>
            <EditionsSkeleton />
          </div>
          <i className="slab wide" />
        </div>
        <div className="sheet">
          <div className="mapImage">
            <div className="spawnMap" />
          </div>
          <div className="key zoneKey">
            <div className="keyHead">
              <h3>
                <Bone width="150px" />
              </h3>
              <i className="square" />
            </div>
            <ZoneBones />
          </div>
        </div>
      </article>
    </Skeleton>
  );
}
