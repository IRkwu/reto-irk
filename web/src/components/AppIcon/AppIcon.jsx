import { Icon as OfflineIcon } from "@iconify/react/offline";
import alertOutline from "@iconify-icons/mdi/alert-outline";
import checkCircleOutline from "@iconify-icons/mdi/check-circle-outline";
import close from "@iconify-icons/mdi/close";
import cogOutline from "@iconify-icons/mdi/cog-outline";
import loading from "@iconify-icons/mdi/loading";
import paletteOutline from "@iconify-icons/mdi/palette-outline";
import weatherNight from "@iconify-icons/mdi/weather-night";
import whiteBalanceSunny from "@iconify-icons/mdi/white-balance-sunny";

const iconMap = {
  "mdi:alert-outline": alertOutline,
  "mdi:check-circle-outline": checkCircleOutline,
  "mdi:close": close,
  "mdi:loading": loading,
  "mdi:monitor-cog": cogOutline,
  "mdi:palette-outline": paletteOutline,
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
