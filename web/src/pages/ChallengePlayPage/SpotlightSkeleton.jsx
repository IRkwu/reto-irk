import Skeleton, { Bone } from "../../components/Expedition/Skeleton.jsx";

const ROWS = ["52%", "44%", "58%", "40%"];

export default function SpotlightSkeleton() {
  return (
    <Skeleton className="spotlight">
      <article className="lastCatch">
        <div>
          <i className="avatar" />
          <h4>
            <Bone width="6em" />
          </h4>
          <p>
            <Bone width="130px" />
          </p>
          <time>
            <Bone width="80px" />
          </time>
        </div>
      </article>
      <ol className="logRows">
        {ROWS.map((width) => (
          <li className="logRow" key={width}>
            <i className="logArt" />
            <span className="logText">
              <b>
                <Bone width={width} />
              </b>
              <small>
                <Bone width="72px" />
              </small>
            </span>
            <time>
              <Bone width="34px" />
            </time>
          </li>
        ))}
      </ol>
    </Skeleton>
  );
}
