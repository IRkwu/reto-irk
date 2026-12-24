import { useLayoutEffect, useRef, useState } from "react";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import OverlayScene from "../../components/OverlayScene/OverlayScene.jsx";

const SAME_PIXELS = 8;

function onlyBlock(layout, id, fields) {
  return {
    ...layout,
    blocks: Object.fromEntries(
      Object.entries(layout.blocks).map(([key, own]) => [
        key,
        key === id ? { ...own, x: 0, y: 0, visible: true, ...fields } : { ...own, visible: false },
      ])
    ),
  };
}

function fingerprint(probe) {
  const block = probe.querySelector("[data-block]");
  const origin = block.getBoundingClientRect().left;
  const marks = [...block.querySelectorAll(".ov-bar i, img")].map((node) => node.getBoundingClientRect().left - origin);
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

export default function AlignChoice({ id, field, label, options, value, layout, overlay, playerId, onChange }) {
  const probesRef = useRef(null);
  const [measured, setMeasured] = useState({ key: null, overlay: null, groups: [] });
  const key = JSON.stringify([id, layout.style, options, onlyBlock(layout, id, { [field]: null }).blocks[id]]);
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

  if (!isMeasured) {
    return (
      <div className="obsProbes" ref={probesRef} aria-hidden="true" inert>
        {options.map((option) => (
          <div key={option.id} data-value={option.id}>
            <OverlayScene layout={onlyBlock(layout, id, { [field]: option.id })} overlay={overlay} playerId={playerId} />
          </div>
        ))}
      </div>
    );
  }
  if (measured.groups.length < 2) {
    return null;
  }
  return (
    <div className="obsOption">
      <span>{label}</span>
      <OptionGroup
        label={label}
        options={options.filter((option) => measured.groups.some(([first]) => first === option.id))}
        value={measured.groups.find((group) => group.includes(value))?.[0]}
        onChange={onChange}
      />
    </div>
  );
}
