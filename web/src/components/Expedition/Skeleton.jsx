import { useI18n } from "../../i18n";

export function Bone({ width }) {
  return <i className="bone" style={width ? { "--size": width } : undefined} />;
}

export default function Skeleton({ className = "", children }) {
  const { t } = useI18n();

  return (
    <div
      className={`skeleton ${className}`.trim()}
      role="progressbar"
      aria-label={t("common.loading")}
    >
      {children}
    </div>
  );
}
