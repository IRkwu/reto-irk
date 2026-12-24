import { useI18n } from "../../i18n";

export default function LevelMark({ level }) {
  const { t } = useI18n();

  return (
    <small className="level" data-level={level}>
      {level ? t(`zones.levels.${level}`) : t("mapsPage.noDifficulty")}
    </small>
  );
}
