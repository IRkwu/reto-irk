import { useRef, useState } from "react";
import ChooserDialog from "./ChooserDialog.jsx";
import PickButton from "./PickButton.jsx";

export default function ChooserField({
  id,
  label,
  hint,
  items,
  selectedId,
  disabled = false,
  minWidth = 0,
  nameOf,
  keywordsOf = nameOf,
  renderItem = (item) => <span>{nameOf(item)}</span>,
  renderValue = renderItem,
  onChange,
}) {
  const buttonRef = useRef(null);
  const [anchor, setAnchor] = useState(null);
  const selected = items.find((item) => item.id === selectedId) || items[0];

  function choose(item) {
    setAnchor(null);
    onChange(item.id);
  }

  return (
    <>
      <PickButton
        ref={buttonRef}
        id={id}
        aria-label={`${label}: ${nameOf(selected)}`}
        disabled={disabled}
        onClick={() => setAnchor(buttonRef.current)}
      >
        {renderValue(selected)}
      </PickButton>
      {anchor ? (
        <ChooserDialog
          open
          anchor={anchor}
          minWidth={minWidth}
          label={label}
          hint={hint}
          items={items}
          selectedId={selected.id}
          keywordsOf={keywordsOf}
          renderItem={renderItem}
          onChoose={choose}
          onClose={() => setAnchor(null)}
        />
      ) : null}
    </>
  );
}
