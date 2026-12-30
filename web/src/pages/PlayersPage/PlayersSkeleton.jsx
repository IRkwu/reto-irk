import Skeleton, { Bone } from "../../components/Expedition/Skeleton.jsx";
import TamesSkeleton from "../../components/Expedition/TamesSkeleton.jsx";

const GENERAL_CARDS = ["3em", "5em", "4em"];
const CHALLENGE_CARDS = GENERAL_CARDS.slice(0, 2);
const COUNTS = ["74px", "82px", "70px"];
const FACTS = ["88px", "118px", "98px"];

function SummaryBones({ byChallenge }) {
  return (
    <>
      <div className="completion">
        <Bone width="128px" />
        <b>
          <Bone width="2em" />
        </b>
      </div>
      <div className="tamingSplit" />
      <div className="splitCounts">
        {COUNTS.map((width) => (
          <b key={width}>
            <Bone width={width} />
          </b>
        ))}
      </div>
      {byChallenge ? (
        <TamesSkeleton count={5} />
      ) : (
        <dl>
          {FACTS.map((width) => (
            <div key={width}>
              <dt>
                <Bone width={width} />
              </dt>
              <dd>
                <Bone width="12px" />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

export default function PlayersSkeleton({ byChallenge }) {
  const cards = byChallenge ? CHALLENGE_CARDS : GENERAL_CARDS;

  return (
    <Skeleton className={byChallenge ? "survivors byRun size2" : "survivors"}>
      {cards.map((width) => (
        <article className="survivor" key={width}>
          <div className="identity">
            <div>
              <i className="avatar" />
              <h2>
                <Bone width={width} />
              </h2>
            </div>
          </div>
          <div className="summaryStats">
            <SummaryBones byChallenge={byChallenge} />
          </div>
          <div className="profileActions">
            <i className="slab grow" />
            <i className="slab short" />
          </div>
        </article>
      ))}
    </Skeleton>
  );
}
