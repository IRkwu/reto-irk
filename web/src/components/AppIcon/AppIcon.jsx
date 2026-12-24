import { Icon as OfflineIcon } from "@iconify/react/offline";
import alertOutline from "@iconify-icons/mdi/alert-outline";
import arrowLeft from "@iconify-icons/mdi/arrow-left";
import check from "@iconify-icons/mdi/check";
import checkCircleOutline from "@iconify-icons/mdi/check-circle-outline";
import chevronDown from "@iconify-icons/mdi/chevron-down";
import chevronUp from "@iconify-icons/mdi/chevron-up";
import close from "@iconify-icons/mdi/close";
import closeCircleOutline from "@iconify-icons/mdi/close-circle-outline";
import cogOutline from "@iconify-icons/mdi/cog-outline";
import heartMinusOutline from "@iconify-icons/mdi/heart-minus-outline";
import heartPlusOutline from "@iconify-icons/mdi/heart-plus-outline";
import loading from "@iconify-icons/mdi/loading";
import paletteOutline from "@iconify-icons/mdi/palette-outline";
import playCircleOutline from "@iconify-icons/mdi/play-circle-outline";
import restore from "@iconify-icons/mdi/restore";
import weatherNight from "@iconify-icons/mdi/weather-night";
import whiteBalanceSunny from "@iconify-icons/mdi/white-balance-sunny";

const iconMap = {
  "mdi:alert-outline": alertOutline,
  "mdi:arrow-left": arrowLeft,
  "mdi:check": check,
  "mdi:check-circle-outline": checkCircleOutline,
  "mdi:chevron-down": chevronDown,
  "mdi:chevron-up": chevronUp,
  "mdi:close": close,
  "mdi:close-circle-outline": closeCircleOutline,
  "mdi:heart-minus-outline": heartMinusOutline,
  "mdi:heart-plus-outline": heartPlusOutline,
  "mdi:loading": loading,
  "mdi:monitor-cog": cogOutline,
  "mdi:palette-outline": paletteOutline,
  "mdi:play-circle-outline": playCircleOutline,
  "mdi:restore": restore,
  "mdi:weather-night": weatherNight,
  "mdi:white-balance-sunny": whiteBalanceSunny,
};

export function Icon({ icon, ...props }) {
  const iconData = typeof icon === "string" ? iconMap[icon] : icon;

  if (!iconData) {
    if (import.meta.env.DEV) {
      console.warn(`Icono no mapeado: ${icon}`);
    }

    return null;
  }

  return <OfflineIcon icon={iconData} {...props} />;
}
