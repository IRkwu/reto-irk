import "./Skeleton.css";

function Block({ className = "" }) {
  return <span className={`skeleton-block ${className}`.trim()} />;
}

export default function Skeleton() {
  return (
    <div className="obs-root skeleton-overlay" aria-hidden="true">
      <Block className="skeleton-obs-panel" />
      <Block className="skeleton-obs-lives" />
      <Block className="skeleton-obs-progress" />
      <div className="skeleton-obs-toasts">
        <Block />
        <Block />
        <Block />
      </div>
    </div>
  );
}
