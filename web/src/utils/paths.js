import { matchPath } from "react-router-dom";

export function readablePath(pathname) {
  try {
    return decodeURI(pathname);
  } catch {
    return pathname;
  }
}

export function isOverlayPath(pathname) {
  return (
    !matchPath("/obs/config", pathname) &&
    ["/obs/:challengeId", "/overlay/:challengeId"].some((path) => matchPath(path, pathname))
  );
}
