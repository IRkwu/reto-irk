import Skeleton, { Bone } from "./Skeleton.jsx";

const NAMES = ["54%", "72%", "46%", "64%"];
const CHOICE_COUNT = 12;

export default function ChoicesSkeleton() {
  return (
    <Skeleton className="choiceBones">
      {Array.from({ length: CHOICE_COUNT }, (_, index) => (
        <div className="choice" key={index}>
          <i className="art" />
          <Bone width={NAMES[index % NAMES.length]} />
        </div>
      ))}
    </Skeleton>
  );
}
