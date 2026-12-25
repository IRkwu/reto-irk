export function restoreFocus(element) {
  if (document.activeElement === document.body) {
    element?.focus({ preventScroll: true });
  }
}
