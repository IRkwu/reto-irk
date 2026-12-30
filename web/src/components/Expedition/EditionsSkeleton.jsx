import { Bone } from "./Skeleton.jsx";

export default function EditionsSkeleton() {
  return (
    <div className="editions">
      <span>
        <i className="gameLogo" />
        <Bone width="48px" />
      </span>
      <span>
        <i className="gameLogo" />
        <Bone width="60px" />
      </span>
    </div>
  );
}
