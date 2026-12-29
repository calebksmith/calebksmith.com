/** Whether this browser should get the 3D map or keep the still picture. */

/** `?map=3d` and `?map=picture` settle it by hand, for tests and for a look. */
function asked() {
  return new URLSearchParams(window.location.search).get("map");
}

type Connection = { saveData?: boolean; effectiveType?: string };

/** Someone saving data, or on a very slow connection, keeps the picture. */
function sparing() {
  const { connection } = navigator as Navigator & { connection?: Connection };
  return (
    connection?.saveData ||
    /2g/.test(connection?.effectiveType ?? "") ||
    window.matchMedia("(prefers-reduced-data: reduce)").matches
  );
}

/**
 * Whether the main processor would be doing the drawing, for want of a
 * graphics chip: far too slowly, and with nothing left over for the page. Some
 * browsers refuse the canvas below in that case, and the rest say it by name.
 */
function drawnInSoftware(context: WebGL2RenderingContext) {
  const info = context.getExtension("WEBGL_debug_renderer_info");
  const name = context.getParameter(
    info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER,
  );
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(
    String(name),
  );
}

/**
 * Opens the canvas the map draws on, or returns null to stay with the picture.
 * It's asked for before any 3D code downloads, so a browser that can't use
 * that code never pays for it.
 */
export function openCanvas() {
  const wanted = asked();
  const force = wanted === "3d";
  if (!force && (wanted === "picture" || sparing())) return null;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    failIfMajorPerformanceCaveat: !force,
  });
  if (!context || (!force && drawnInSoftware(context))) return null;
  return { canvas, context };
}
