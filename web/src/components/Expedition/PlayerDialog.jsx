import { useState } from "react";
import { playerService } from "../../services/playerService";
import {
  BANNERS,
  bannerOf,
  bannerPayload,
  looksSame,
  shouldSendBanner,
} from "../../utils/playerBanner.js";
import BannerPicker from "./BannerPicker.jsx";
import EntityEditor from "./EntityEditor.jsx";

function PlayerEditor({ player, ...callbacks }) {
  const [pickedBanner, setPickedBanner] = useState(null);
  const initialBanner = player ? bannerOf(player) : BANNERS[0];
  const banner = pickedBanner || initialBanner;

  function toPayload({ name, image }) {
    const payload = { name, icon_url: image || null, is_active: player?.is_active ?? true };

    if (shouldSendBanner(player, pickedBanner)) {
      payload.banner = bannerPayload(banner);
    }

    return payload;
  }

  return (
    <EntityEditor
      service={playerService}
      texts="playersPage"
      rejectionStatus={400}
      toPayload={toPayload}
      kind="players"
      entity={player}
      player={player}
      extrasChanged={!looksSame(banner, initialBanner)}
      {...callbacks}
    >
      <BannerPicker value={banner} onChange={setPickedBanner} />
    </EntityEditor>
  );
}

export default function PlayerDialog({ open, player = null, ...callbacks }) {
  return open ? <PlayerEditor key={player?.id ?? "new"} player={player} {...callbacks} /> : null;
}
