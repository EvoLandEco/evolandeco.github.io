/** The window in which ATLAS offers full screen. */
export const fullscreenWindow = "(min-width: 1180px)";
/** The window in which ATLAS opens in full screen. */
const openingWindow = "(min-width: 1280px) and (min-height: 600px)";
/** `openingScript` runs this function by itself, so it refers to nothing outside. With `page` as the value of `atlas-view` in local storage, ATLAS opens as a page. The browser tests start that way. */
function opensIn(window: string) {
  if (!matchMedia(window).matches) return false;
  try { return localStorage.getItem("atlas-view") !== "page"; } catch { return true; }
}
export function opensFullscreen() { return opensIn(openingWindow); }
export function subscribeOpening(notify: () => void) {
  const query = matchMedia(openingWindow);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}
/** Follows the loading view in the document and gives it the full-screen layout before the first paint. */
export const openingScript = `if((${opensIn})(${JSON.stringify(openingWindow)}))document.currentScript.previousElementSibling.dataset.fullscreen="true"`;
