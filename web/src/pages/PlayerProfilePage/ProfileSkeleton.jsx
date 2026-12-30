import Meter from "../../components/Expedition/Meter.jsx";
import Skeleton, { Bone } from "../../components/Expedition/Skeleton.jsx";
import TamesSkeleton from "../../components/Expedition/TamesSkeleton.jsx";

const CAREER = ["56px", "48px", "82px", "60px"];
const TAMING = ["66px", "76px", "60px"];
const ROUNDS = [5, 3];

export default function ProfileSkeleton() {
  return (
    <Skeleton>
      <section className="profileSummary">
        <div className="profileArt">
          <i className="avatar" />
          <h1>
            <Bone width="4em" />
          </h1>
          <Bone width="128px" />
        </div>
        <div className="career">
          <h2>
            <Bone width="3em" />
          </h2>
          <dl>
            {CAREER.map((width) => (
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
        </div>
        <div className="taming">
          <h2>
            <Bone width="3em" />
          </h2>
          <div className="tamingSplit" />
          <dl>
            {TAMING.map((width) => (
              <div key={width}>
                <dt>
                  <Bone width={width} />
                </dt>
                <dd>
                  <Bone width="12px" />
                  <span>
                    <Bone width="36px" />
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <div className="historyTools">
        <h2>
          <Bone width="7em" />
        </h2>
        <i className="slab" />
        <i className="slab" />
      </div>
      <div className="history">
        {ROUNDS.map((count) => (
          <article className="round" key={count}>
            <div className="roundCover">
              <h3>
                <Bone width="6em" />
              </h3>
              <div className="location">
                <Bone width="140px" />
              </div>
            </div>
            <div className="roundBody">
              <div className="roundProgress">
                <Bone width="64px" />
                <b>
                  <Bone width="86px" />
                </b>
              </div>
              <Meter value={0} max={count} />
              <TamesSkeleton count={count} />
            </div>
          </article>
        ))}
      </div>
    </Skeleton>
  );
}
