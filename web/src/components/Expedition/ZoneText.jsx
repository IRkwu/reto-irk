import { useI18n } from "../../i18n";
import { splitZone } from "../../utils/zones.js";

export default function ZoneText({ name: fullName }) {
  const { t } = useI18n();
  const { name, level } = splitZone(fullName);

  return (
    <>
      <span>{name}</span>
      <small>{level ? t(`zones.levels.${level}`) : ""}</small>
    </>
  );
}
