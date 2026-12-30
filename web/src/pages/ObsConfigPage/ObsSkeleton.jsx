import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import Skeleton, { Bone } from "../../components/Expedition/Skeleton.jsx";

const PLAYER_COUNT = 4;
const STYLE_COUNT = 3;

export default function ObsSkeleton() {
  return (
    <ExpeditionLayout fullHeight mainClass="obsPage">
      <Skeleton className="obsLoading">
        <aside className="obsSide">
          <div className="obsTitle">
            <h1>
              <Bone width="7em" />
            </h1>
          </div>
          <section>
            <div className="obsHeading">
              <h2>
                <Bone width="6em" />
              </h2>
            </div>
            <div className="obsLayouts">
              {Array.from({ length: PLAYER_COUNT }, (_, index) => (
                <i className="slab" key={index} />
              ))}
            </div>
          </section>
          <section className="obsBlocksSection">
            <h2>
              <Bone width="5em" />
            </h2>
            <i className="slab" />
          </section>
          <section>
            <h2>
              <Bone width="4em" />
            </h2>
            <div className="obsStyles">
              {Array.from({ length: STYLE_COUNT }, (_, index) => (
                <i className="slab" key={index} />
              ))}
            </div>
          </section>
        </aside>
        <div className="obsStage">
          <i className="slab" />
        </div>
      </Skeleton>
    </ExpeditionLayout>
  );
}
