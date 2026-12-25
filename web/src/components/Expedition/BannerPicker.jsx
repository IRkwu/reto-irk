import { useCallback, useState } from "react";
import { useLatestLoad } from "../../hooks/useLatestLoad.js";
import { useI18n } from "../../i18n";
import { dinoService } from "../../services/dinoService";
import { byName, listAll } from "../../utils/listing.js";
import { BANNERS, withTone } from "../../utils/playerBanner.js";
import BannerArt from "./BannerArt.jsx";
import ChooserDialog from "./ChooserDialog.jsx";
import DinoOption from "./DinoOption.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

const fetchDinos = () => listAll(dinoService.list);

export default function BannerPicker({ value, onChange }) {
  const { t } = useI18n();
  const [dinos, setDinos] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [opener, setOpener] = useState(null);
  const selectedId =
    value.dino.id ?? dinos?.find((dino) => dino.name === value.dino.name)?.id ?? null;

  const showDinos = useCallback((data) => setDinos([...data].sort(byName)), []);
  const showLoadError = useCallback((err) => setLoadError(err.message || ""), []);
  const load = useLatestLoad(fetchDinos, showDinos, showLoadError);

  function loadDinos() {
    setLoadError(null);
    load();
  }

  function openChooser(event) {
    setOpener(event.currentTarget);
    if (!dinos) {
      loadDinos();
    }
  }

  function chooseDino(dino) {
    setOpener(null);
    onChange({ tone: value.tone, dino });
  }

  return (
    <fieldset className="bannerPicker">
      <legend>{t("playersPage.bannerTitle")}</legend>
      <button
        type="button"
        className={`changeArt ${value.tone}`}
        aria-haspopup="dialog"
        onClick={openChooser}
      >
        <span>
          <b>{value.dino.name}</b>
          <span>
            {t("playersPage.changeDino")} <ExpeditionIcon name="go" />
          </span>
        </span>
        <BannerArt banner={value} className="companion" />
      </button>
      <div>
        {BANNERS.map(({ tone }) => (
          <label key={tone} className={tone}>
            <input
              type="radio"
              name="banner"
              value={tone}
              checked={tone === value.tone}
              onChange={() => onChange(withTone(value, tone))}
            />
            <span>{t(`playersPage.bannerTones.${tone}`)}</span>
          </label>
        ))}
      </div>
      {opener ? (
        <ChooserDialog
          open
          opener={opener}
          label={t("playersPage.bannerDino")}
          hint={t("playersPage.searchDino")}
          items={dinos || []}
          selectedId={selectedId}
          keywordsOf={(dino) => dino.name}
          renderItem={(dino) => <DinoOption dino={dino} />}
          emptyMessage={dinos ? undefined : t("common.loading")}
          error={loadError === null ? null : loadError || t("playersPage.dinosError")}
          onRetry={loadDinos}
          onChoose={chooseDino}
          onClose={() => setOpener(null)}
        />
      ) : null}
    </fieldset>
  );
}
