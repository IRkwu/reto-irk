import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "../../i18n";
import { matchesText, normalizeText, shorten } from "../../utils/listing.js";
import ChoicesSkeleton from "./ChoicesSkeleton.jsx";
import Dialog from "./Dialog.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import Note from "./Note.jsx";
import SearchField from "./SearchField.jsx";
import StateNotice from "./StateNotice.jsx";

const MOBILE_WIDTH = 690;
const MENU_WIDTH = 390;
const EDGE = 12;
const TOUCH_QUERY = "(pointer: coarse)";

function placeBelow(anchor, dialog, minWidth) {
  if (!anchor || !dialog || window.innerWidth <= MOBILE_WIDTH) {
    return;
  }
  const box = anchor.getBoundingClientRect();
  dialog.style.minWidth = `${Math.max(minWidth, Math.min(box.width, MENU_WIDTH))}px`;
  const left = Math.min(box.left, window.innerWidth - dialog.offsetWidth - EDGE);
  const top = Math.min(box.bottom + 8, window.innerHeight - dialog.offsetHeight - EDGE);
  dialog.style.left = `${Math.max(10, left)}px`;
  dialog.style.top = `${Math.max(10, top)}px`;
}

function ChooserContent({
  label,
  hint,
  items,
  selectedId,
  multiple,
  limit,
  verb,
  busy,
  anchor,
  minWidth,
  keywordsOf,
  renderItem,
  loading = false,
  error,
  onRetry,
  onChoose,
  onClose,
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [pickedIds, setPickedIds] = useState([]);
  const [limitReached, setLimitReached] = useState(false);
  const headRef = useRef(null);
  const queryRef = useRef(null);
  const listRef = useRef(null);

  const hits = useMemo(() => {
    const found = items.filter((item) => matchesText(keywordsOf(item), query));
    const text = normalizeText(query);
    const starts = (item) => Number(normalizeText(keywordsOf(item)).startsWith(text));
    return text ? found.sort((a, b) => starts(b) - starts(a)) : found;
  }, [items, keywordsOf, query]);

  useEffect(() => {
    const list = listRef.current;
    placeBelow(anchor, headRef.current.closest("dialog"), minWidth);
    const searchField = window.matchMedia(TOUCH_QUERY).matches ? null : queryRef.current;
    const target = searchField || list.querySelector('[aria-pressed="true"]') || list.querySelector("button");
    target?.focus();
  }, [anchor, minWidth]);

  function choose(item) {
    if (!multiple) {
      onChoose(item);
      return;
    }
    const isPicked = pickedIds.includes(item.id);
    const isFull = !isPicked && pickedIds.length >= limit;
    setLimitReached(isFull);
    if (!isFull) {
      setPickedIds(isPicked ? pickedIds.filter((id) => id !== item.id) : [...pickedIds, item.id]);
    }
  }

  function changeQuery(value) {
    setQuery(value);
    listRef.current.scrollTop = 0;
  }

  function retry() {
    if (!window.matchMedia(TOUCH_QUERY).matches) {
      queryRef.current?.focus();
    }
    onRetry();
  }

  function moveFocus(event) {
    const buttons = [...listRef.current.querySelectorAll("button")];

    if (!buttons.length) {
      return;
    }
    if (event.key === "Enter" && event.target === queryRef.current) {
      event.preventDefault();
      buttons[0].click();
      return;
    }
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) {
      return;
    }
    event.preventDefault();
    const index = buttons.indexOf(event.target);
    const columns = getComputedStyle(listRef.current).gridTemplateColumns.split(" ").length;
    const step = index < 0 ? 1 : columns;
    const next = index + (event.key === "ArrowDown" ? step : -step);

    if (next < 0) {
      (queryRef.current || buttons[0]).focus();
      return;
    }
    buttons[Math.min(next, buttons.length - 1)].focus();
  }

  return (
    <>
      <div className="pickerHead" ref={headRef}>
        <h2>{label}</h2>
        <span aria-live="polite">
          {limitReached ? t("chooser.limit", { count: limit }) : null}
          {hint && !limitReached && !error && !loading
            ? t("chooser.count", { shown: hits.length, total: items.length })
            : null}
        </span>
        <button type="button" className="square" aria-label={t("common.close")} disabled={busy} onClick={onClose}>
          <ExpeditionIcon name="close" />
        </button>
      </div>
      {hint ? (
        <SearchField
          ref={queryRef}
          label={hint}
          value={query}
          onChange={changeQuery}
          onKeyDown={moveFocus}
        />
      ) : null}
      {error ? (
        <StateNotice message={error} actionLabel={t("common.retry")} onAction={retry} />
      ) : null}
      <div className="choices" ref={listRef} onKeyDown={moveFocus}>
        {hits.length ? (
          hits.map((item) => {
            const isChosen = multiple ? pickedIds.includes(item.id) : item.id === selectedId;
            return (
              <button
                key={item.id ?? "none"}
                type="button"
                className={item.divided ? "divided" : undefined}
                aria-pressed={item.isAction ? undefined : isChosen}
                disabled={busy}
                onClick={() => choose(item)}
              >
                {renderItem(item)}
                {isChosen ? <ExpeditionIcon name="check" /> : null}
              </button>
            );
          })
        ) : error ? null : loading ? (
          <ChoicesSkeleton />
        ) : query.trim() ? (
          <Note
            icon="search"
            title={t("chooser.empty", { query: shorten(query) })}
            text={t("chooser.emptyHint")}
          />
        ) : (
          <Note icon="search" title={t("chooser.none")} />
        )}
      </div>
      {multiple ? (
        <div className="actions pickerActions">
          <button type="button" disabled={busy} onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="primary"
            disabled={busy || !pickedIds.length}
            onClick={() => onChoose(items.filter((item) => pickedIds.includes(item.id)))}
          >
            {verb} ({pickedIds.length})
          </button>
        </div>
      ) : null}
    </>
  );
}

export default function ChooserDialog({
  open,
  label,
  hint,
  anchor = null,
  opener = anchor,
  minWidth = 0,
  multiple = false,
  limit = Infinity,
  busy = false,
  selectedId = null,
  onClose,
  ...content
}) {
  const menuClass = hint ? "chooser challengeMenu" : "chooser challengeMenu menuList";
  const root = opener?.closest("[data-expedition]");

  const dialog = (
    <Dialog
      open={open}
      bare
      dismissible
      title={label}
      busy={busy}
      className={anchor ? menuClass : "chooser galleryMenu"}
      onClose={onClose}
    >
      <ChooserContent
        {...content}
        label={label}
        hint={hint}
        anchor={anchor}
        minWidth={minWidth}
        multiple={multiple}
        limit={limit}
        busy={busy}
        selectedId={selectedId}
        onClose={onClose}
      />
    </Dialog>
  );

  return root ? createPortal(dialog, root) : dialog;
}
