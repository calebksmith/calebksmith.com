import { ACCESS_ATTRIBUTE, ACCESS_FLAG_COOKIE } from "@/lib/access-cookies";
import {
  MODE_COOKIE,
  MOTION_ATTRIBUTE,
  MOTION_COOKIE,
  THEME_COOKIE,
} from "@/lib/theme";

/**
 * Applies the saved theme before the browser paints.
 *
 * This runs as a blocking inline script in <head> rather than in a layout,
 * deliberately: reading cookies on the server would opt the root layout into
 * dynamic rendering and take every page — including the static landing page —
 * off the prerendered path. This keeps the whole site static and still shows
 * the right theme on first paint, with no flash.
 *
 * It only ever adds attributes the stylesheet already accounts for, and a
 * failure is swallowed: a missing or malformed cookie must fall back to the
 * default theme, never to an unstyled page.
 *
 * It also marks a browser that opened an access link, so gated figures show
 * the right version on first paint. The mark grants nothing — the image
 * route checks the httpOnly token — it only decides what the page draws.
 *
 * Last, it puts the page ground in a `<meta name="theme-color">` of its own,
 * first in <head> so it wins over the layout's per-scheme fallbacks, and keeps
 * it in step as the switcher or the system scheme changes. It leaves React's
 * metas alone: editing them makes hydration insert fresh copies. As the first
 * child of <body> it runs after the stylesheet, so the computed color is final.
 * The media query list is held on `window` so its listener isn't collected.
 */
const script = `
(function(){try{
var c=document.cookie;
var t=(c.match(/(?:^|; )${THEME_COOKIE}=([^;]*)/)||[])[1];
var m=(c.match(/(?:^|; )${MODE_COOKIE}=([^;]*)/)||[])[1];
var r=document.documentElement;
if(t==='contrast'){r.setAttribute('data-theme',t)}
if(m&&m!=='system'){r.setAttribute('data-mode',m)}
if(/(?:^|; )${MOTION_COOKIE}=reduce(?:;|$)/.test(c)){r.setAttribute('${MOTION_ATTRIBUTE}','reduce')}
if(/(?:^|; )${ACCESS_FLAG_COOKIE}=1(?:;|$)/.test(c)){r.setAttribute('${ACCESS_ATTRIBUTE}','granted')}
var e=document.createElement('meta');e.name='theme-color';document.head.prepend(e);
function s(){e.content=getComputedStyle(r).getPropertyValue('--ck-background').trim()}
s();
new MutationObserver(s).observe(r,{attributes:true,attributeFilter:['data-theme','data-mode']});
(window.__ckScheme=matchMedia('(prefers-color-scheme: dark)')).addEventListener('change',s);
}catch(e){}})();
`.trim();

export function ThemeScript() {
  return (
    <script
      // The content is a constant defined above — no user input reaches it.
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}
