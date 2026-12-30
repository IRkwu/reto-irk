const TOUCH_QUERY = "(pointer: coarse)";
const TEXT_FIELD = "input:not([type=radio],[type=checkbox],[type=range],[readonly]),textarea";

export function isTouchScreen() {
  return window.matchMedia(TOUCH_QUERY).matches;
}

function opensKeyboard(element) {
  return isTouchScreen() && element.matches(TEXT_FIELD);
}

export function focusWithoutKeyboard(element) {
  if (element && !opensKeyboard(element)) {
    element.focus({ preventScroll: true });
  }
}

export function hideKeyboard() {
  if (document.activeElement && opensKeyboard(document.activeElement)) {
    document.activeElement.blur();
  }
}

export function restoreFocus(element) {
  if (document.activeElement === document.body) {
    element?.focus({ preventScroll: true });
  }
}
