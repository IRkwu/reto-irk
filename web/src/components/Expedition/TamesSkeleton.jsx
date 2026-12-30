import { Bone } from "./Skeleton.jsx";

export default function TamesSkeleton({ count, className = "tames" }) {
  return (
    <ul className={className}>
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <i className="art" />
          <span>
            <Bone width="64%" />
          </span>
        </li>
      ))}
    </ul>
  );
}
