import { useLayoutEffect, useRef, useState } from "react";
import OverlayScene from "../../components/OverlayScene/OverlayScene.jsx";
import { useI18n } from "../../i18n";
import { ALIGNS, alignOf } from "../../utils/overlayLayout.js";
import ObsChoice from "./ObsChoice.jsx";
import { RELOCATE, alignOptions } from "./obsOptions.js";

const SAME_PIXELS = 8;

function onlyBlock(layout, id, align) {
  return {
    ...layout,
    blocks: Object.fromEntries(
      Object.entries(layout.blocks).map(([key, own]) => [
        key,
        key === id ? { ...own, x: 0, y: 0, visible: true, align } : { ...own, visible: false },
      ])
    ),
  };
}

function fingerprint(probe) {
  const block = probe.querySelector("[data-block]");
  const origin = block.getBoundingClientRect().left;
  const marks = [...block.querySelectorAll(".ov-bar i, img, svg")].map((node) => node.getBoundingClientRect().left - origin);
  const texts = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const range = document.createRange();

  while (texts.nextNode()) {
    range.selectNodeContents(texts.currentNode);
    marks.push(...[...range.getClientRects()].map((box) => box.left - origin));
  }
  return marks;
}

function groupEqual(prints) {
  const groups = [];
  prints.forEach(({ value, marks }) => {
    const equal = groups.find((group) =>
      group.marks.every((mark, index) => Math.abs(mark - marks[index]) < SAME_PIXELS)
    );
    if (equal) {
      equal.values.push(value);
    } else {
      groups.push({ values: [value], marks });
    }
  });
  return groups.map((group) => group.values);
}

export default function AlignChoice({ id, layout, overlay, playerId, onChange }) {
  const { t } = useI18n();
  const probesRef = useRef(null);
  const [measured, setMeasured] = useState({ key: null, overlay: null, groups: [] });
  const key = JSON.stringify([id, layout.style, onlyBlock(layout, id, null).blocks[id]]);
  const isMeasured = measured.key === key && measured.overlay === overlay;

  useLayoutEffect(() => {
    if (!isMeasured) {
      const prints = [...probesRef.current.children].map((probe) => ({
        value: probe.dataset.value,
        marks: fingerprint(probe),
      }));
      setMeasured({ key, overlay, groups: groupEqual(prints) });
    }
  }, [isMeasured, key, overlay]);

  const value = alignOf(id, layout);
  const isIdle = measured.groups.length === 1;
  return (
    <>
      <ObsChoice
        label={t("obsConfig.alignment")}
        options={alignOptions(
          t,
          ALIGNS.filter((align) => measured.groups.length < 2 || measured.groups.some(([first]) => first === align))
        )}
        value={measured.groups.find((group) => group.includes(value))?.[0]}
        isIdle={isIdle}
        onChange={(align) => onChange({ align }, RELOCATE)}
      />
      {isMeasured ? null : (
        <div className="obsProbes" ref={probesRef} aria-hidden="true" inert>
          {ALIGNS.map((align) => (
            <div key={align} data-value={align}>
              <OverlayScene layout={onlyBlock(layout, id, align)} overlay={overlay} playerId={playerId} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
