import Meter from "./Meter.jsx";
import Skeleton, { Bone } from "./Skeleton.jsx";
import TamesSkeleton from "./TamesSkeleton.jsx";

const SQUAD = [5, 4];

export default function RunSkeleton({ editing = false }) {
  return (
    <Skeleton>
      <section className="runHeading">
        <div className="runInfo">
          <div className="meta">
            <Bone width="56px" />
            <Bone width="104px" />
            <i className="gameLogo" />
            <Bone width="56px" />
          </div>
          <div className="person">
            <h1>
              <Bone width="6em" />
            </h1>
          </div>
          <div className="runProgress">
            <Bone width="92px" />
            <Meter value={0} max={7} />
          </div>
        </div>
        <div className="livesBox">
          <small>
            <Bone width="104px" />
          </small>
          <div className="person">
            <strong>
              <Bone width="1.4em" />
            </strong>
          </div>
        </div>
      </section>
      <div className="runTools">
        <i className="slab" />
        {editing ? null : <i className="slab short" />}
      </div>
      <div className={editing ? "squad size2 preparing" : "squad size2"}>
        {SQUAD.map((count) => (
          <article className="survivor" key={count}>
            <div className="pilot">
              <i className="avatar" />
              <div>
                <h2>
                  <Bone width="4em" />
                </h2>
                <small>
                  <Bone width="82px" />
                </small>
              </div>
            </div>
            <div className="loadout">
              {editing ? (
                <div className="assignmentTools">
                  <i className="slab" />
                  <i className="slab" />
                </div>
              ) : (
                <div className="personalMeter">
                  <Bone width="26px" />
                  <Meter value={0} max={count} />
                </div>
              )}
              <TamesSkeleton count={count} className="tames objectives" />
            </div>
          </article>
        ))}
      </div>
    </Skeleton>
  );
}
