import { toJpeg } from "html-to-image";

/** A picture of part of the page, with its size in CSS pixels. */
export interface Shot {
  dataUrl: string;
  width: number;
  height: number;
}

/** Take a picture of an element exactly as it looks in the app. Elements with data-pdf-hide are left out. */
export async function capture(el: HTMLElement): Promise<Shot> {
  const { width, height } = el.getBoundingClientRect();
  // Keep the element's own color (e.g. a class card's tint); page gray only when it has none.
  const own = getComputedStyle(el).backgroundColor;
  const transparent = own === "transparent" || own === "rgba(0, 0, 0, 0)";
  // JPEG keeps the PDF small; 2x pixels keep text sharp when printed.
  const dataUrl = await toJpeg(el, {
    quality: 0.9,
    pixelRatio: 2,
    backgroundColor: transparent ? "#f3f6f4" : own,
    filter: (node) => !(node instanceof HTMLElement && node.dataset.pdfHide !== undefined),
  });
  return { dataUrl, width, height };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r(null)));

/** Wait until the map has moved to the new day, its tiles are loaded and every walking route is found. */
export async function waitForMap(map: HTMLElement, route: HTMLElement, timeoutMs = 10000) {
  await nextFrame();
  await nextFrame();
  await sleep(350); // let the map move to the new buildings
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const tiles = [...map.querySelectorAll<HTMLImageElement>("img.leaflet-tile")];
    const tilesReady = tiles.length > 0 && tiles.every((t) => t.complete && t.classList.contains("leaflet-tile-loaded"));
    const routesReady = !route.textContent?.includes("Finding walking route");
    if (tilesReady && routesReady) break;
    await sleep(150);
  }
  await sleep(250);
}

/** The first element matching the selector that is actually on screen (desktop or phone layout). */
export const visible = (selector: string) =>
  [...document.querySelectorAll<HTMLElement>(selector)].find((el) => el.offsetParent !== null) ?? null;
