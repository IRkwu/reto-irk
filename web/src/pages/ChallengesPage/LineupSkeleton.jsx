import Skeleton, { Bone } from "../../components/Expedition/Skeleton.jsx";

const PLAYERS = ["62%", "48%", "70%", "54%"];

export default function LineupSkeleton() {
  return (
    <Skeleton className="lineup">
      {PLAYERS.map((width) => (
        <label key={width}>
          <i className="avatar" />
          <Bone width={width} />
        </label>
      ))}
    </Skeleton>
  );
}
