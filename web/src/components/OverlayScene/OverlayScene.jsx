import { mapImageOf } from "../../utils/mapImages";
import { resolveAssetUrl } from "../../services/apiClient";
import { BLOCKS, FORMATS, STAGE_WIDTH, blockClassName, blockStyle } from "../../utils/overlayLayout.js";
import { sceneClassName, sceneColors } from "../../utils/overlayLook.js";
import OverlayBlock from "./OverlayBlocks.jsx";

export default function OverlayScene({
  layout,
  overlay,
  playerId,
  alerts = [],
  lives,
  turn = 0,
  sceneRef,
  style,
  blockProps,
  handle = null,
}) {
  return (
    <div
      ref={sceneRef}
      className={sceneClassName(layout.style)}
      style={{
        ...sceneColors(layout.theme, resolveAssetUrl(mapImageOf(overlay.map))),
        width: STAGE_WIDTH,
        height: FORMATS[layout.format],
        ...style,
      }}
    >
      {BLOCKS.filter((id) => layout.blocks[id].visible).map((id) => {
        const { className, ...extra } = blockProps?.(id) || {};
        return (
          <section
            key={id}
            data-block={id}
            className={["ov-block", blockClassName(id, layout), className].filter(Boolean).join(" ")}
            style={blockStyle(layout.blocks[id])}
            {...extra}
          >
            <OverlayBlock
              id={id}
              layout={layout}
              overlay={overlay}
              playerId={playerId}
              alerts={alerts}
              lives={lives}
              turn={turn}
            />
            {handle}
          </section>
        );
      })}
    </div>
  );
}
