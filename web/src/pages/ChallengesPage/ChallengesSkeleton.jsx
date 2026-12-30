import Meter from "../../components/Expedition/Meter.jsx";
import Skeleton, { Bone } from "../../components/Expedition/Skeleton.jsx";

const CARDS = ["58%", "50%", "40%"];

function ProgressSkeleton() {
  return (
    <>
      <div className="stats">
        <Bone width="64px" />
        <Bone width="104px" />
      </div>
      <Meter value={0} max={5} />
    </>
  );
}

export default function ChallengesSkeleton() {
  return (
    <Skeleton className="stacked">
      <article className="hero">
        <div className="heroArt" />
        <div className="heroText">
          <h2>
            <Bone width="5em" />
          </h2>
          <div className="meta">
            <Bone width="56px" />
            <Bone width="104px" />
            <i className="gameLogo" />
            <Bone width="56px" />
          </div>
          <ProgressSkeleton />
          <div className="actions">
            <i className="slab" />
            <i className="slab" />
            <i className="slab" />
          </div>
        </div>
      </article>
      <div className="expeditions">
        {CARDS.map((width) => (
          <article className="expeditionCard" key={width}>
            <div className="landscape">
              <div>
                <h2>
                  <Bone width={width} />
                </h2>
                <div className="location">
                  <Bone width="112px" />
                </div>
              </div>
            </div>
            <div className="cardDetails">
              <div className="edition">
                <span className="grow">
                  <Bone width="78px" />
                </span>
                <i className="gameLogo" />
                <Bone width="52px" />
              </div>
              <ProgressSkeleton />
              <div className="actions">
                <i className="slab grow" />
              </div>
            </div>
          </article>
        ))}
      </div>
    </Skeleton>
  );
}
