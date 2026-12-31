import React, {useId, useLayoutEffect, useRef} from 'react';
import {cancelRender, continueRender, delayRender} from 'remotion';
import {config} from '../data/configuration.js';

export const W = config.video.width;
export const H = config.video.height;
export const EPS = 0.004;
export const C = config.colors;
/** Accepts a palette key ('red') or a hex string. */
export const col = (c) => C[c] ?? c;
export const rgb = (c) => {
  const h = col(c).replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
export const rgba = (c, a) => `rgba(${rgb(c).join(',')},${Math.max(0, Math.min(1, a)).toFixed(4)})`;
export const fill = {position: 'absolute', left: 0, top: 0, width: '100%', height: '100%'};
export const overlay = {...fill, pointerEvents: 'none', overflow: 'hidden'};

/** Smooth 1D noise, -1..1, C2 continuous (hash lattice + quintic). */
const hash = (seed, i) => {
  let h = 2166136261;
  const s = `${seed}|${i}`;
  for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const noise1 = (seed, t) => {
  const i = Math.floor(t), f = t - i;
  const u = f * f * f * (f * (f * 6 - 15) + 10);
  const a = hash(seed, i), b = hash(seed, i + 1);
  return (a + (b - a) * u) * 2 - 1;
};

/**
 * Children are rendered ONCE. `primitives()` is attached as an SVG filter only while active.
 * NOTE: Skia re-evaluates a node every time it is referenced; keep heavy results single-use or nest two boxes.
 * The children's div keeps its slot in the tree, so toggling never remounts them (WebGL contexts survive).
 */
export const FilterBox = ({active, primitives, children, region = [0, 0, W, H]}) => {
  const id = `fx${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <div style={{...fill, isolation: 'isolate'}}>
      {active ? (
        <svg width="0" height="0" style={{position: 'absolute'}} aria-hidden>
          <filter id={id} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x={region[0]} y={region[1]} width={region[2]} height={region[3]} colorInterpolationFilters="sRGB">
            {primitives()}
          </filter>
        </svg>
      ) : null}
      <div style={{...fill, filter: active ? `url(#${id})` : undefined}}>{children}</div>
    </div>
  );
};

/** Same contract for pure CSS transforms. */
export const TransformBox = ({transform, origin = '50% 50%', children}) => (
  <div style={{...fill, isolation: 'isolate', transform: transform ?? undefined, transformOrigin: origin}}>{children}</div>
);

/**
 * Tint matrix whose ALPHA is the source highlight level (ramp 45 → 80 % luminance): only bright metal throws a ghost,
 * so dark backgrounds never pick up a colour cast and dark pixels never occlude what is behind.
 */
export const tint = (color, k = 1, knee = 0.45) => {
  const [r, g, b] = rgb(color).map((v) => (v / 255).toFixed(4));
  const n = (v) => (v * k).toFixed(4);
  const s = 1 / (0.8 - knee);
  return `0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  ${n(0.42 * s)} ${n(0.4 * s)} ${n(0.18 * s)} ${n(s)} ${n(-s * knee - s)}`;
};

/**
 * feImage emits no load event in Chromium, so: decode the same data URL first (warms the memory cache),
 * then attach it (resolves from cache) and release the frame.
 */
export const MapImage = ({src, result}) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const handle = delayRender('effects: displacement map');
    let alive = true;
    const img = new Image();
    img.src = src;
    img.decode().then(() => {
      if (!alive) return;
      el.setAttribute('href', src);
      continueRender(handle);
    }).catch(cancelRender);
    return () => { alive = false; continueRender(handle); };
  }, [src]);
  return <feImage ref={ref} result={result} x="0" y="0" width={W} height={H} preserveAspectRatio="none" />;
};

const maps = {};
/** Displacement maps: R = x offset, G = y offset, 128 = none. fn(u,v) with u,v in -1..1 returns [dx,dy] in -1..1. */
export const makeMap = (key, fn, w = 384, h = 216) => {
  if (maps[key]) return maps[key];
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const im = ctx.createImageData(w, h);
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
    const [dx, dy] = fn((x + 0.5) / w * 2 - 1, (y + 0.5) / h * 2 - 1);
    im.data[p] = 127.5 + 127.5 * dx; im.data[p + 1] = 127.5 + 127.5 * dy; im.data[p + 2] = 128; im.data[p + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  return (maps[key] = c.toDataURL('image/png'));
};
