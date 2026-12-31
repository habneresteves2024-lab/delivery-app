import React from 'react';
import {Freeze, useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {EPS, FilterBox, H, TransformBox, W, fill, noise1} from './core.jsx';

const R = Math.ceil(Math.hypot(W, H) / 2);
/**
 * Directional smear, 1-axis gaussian (no isotropic softness). amount 1 = ~260 px of travel.
 * Oblique angles rotate the blur axis around an un-rotated picture; 0/90 skip that and are cheaper.
 */
export const DirectionalBlur = ({amount = 0, angle = 0, children}) => {
  const len = 260 * Math.abs(amount * config.intensity.animation);
  const on = len > 1, sd = len / 3.46;
  const deg = ((angle % 180) + 180) % 180;
  const vertical = Math.abs(deg - 90) < 0.5;
  const oblique = on && !vertical && deg > 0.5 && deg < 179.5;
  const turn = (d) => ({...fill, transform: oblique ? `rotate(${d}deg)` : undefined});
  return (
    <div style={{...turn(deg), isolation: 'isolate'}}>
      <FilterBox active={on} region={oblique ? [W / 2 - R, H / 2 - R, 2 * R, 2 * R] : undefined}
        primitives={() => <feGaussianBlur in="SourceGraphic" stdDeviation={vertical ? `0 ${sd}` : `${sd} 0`} />}>
        <div style={turn(-deg)}>{children}</div>
      </FilterBox>
    </div>
  );
};

/**
 * TIME-based blur: renders children `samples` times (the only wrapper that does). Children must animate from useCurrentFrame.
 * shutter ≤ 1 → true motion blur (mean of sub-frames); shutter > 1 → decaying echo trail over `shutter` frames.
 */
export const MotionTrail = ({samples = 4, shutter = 0.5, children}) => {
  const frame = useCurrentFrame();
  const s = shutter * config.intensity.animation;
  const n = s > 0.02 ? Math.max(1, Math.min(10, Math.round(samples))) : 1;
  const mean = s <= 1;
  const ghosts = [];
  for (let i = n - 1; i >= 1; i--) {
    const f = Math.max(0, frame - (s * i) / (mean ? n : n - 1));
    ghosts.push(
      <div key={`g${i}`} style={{...fill, opacity: mean ? 1 / n : 0.5 * Math.pow(1 - i / n, 1.4), mixBlendMode: mean ? 'plus-lighter' : 'lighten'}}>
        <Freeze frame={f}>{children}</Freeze>
      </div>,
    );
  }
  return (
    <div style={{...fill, isolation: 'isolate'}}>
      {ghosts}
      <div key="main" style={{...fill, opacity: mean && n > 1 ? 1 / n : 1, mixBlendMode: n > 1 ? (mean ? 'plus-lighter' : 'lighten') : 'normal'}}>{children}</div>
    </div>
  );
};

const decayed = (amount, frame, at, decay) => (at == null ? amount : frame < at ? 0 : amount * Math.pow(0.5, (frame - at) / decay));

/**
 * Heavy handheld weight: C2 noise (~5 Hz + a slower body), rotation coupled. amount 1 = ~26 px / 0.9°.
 * Pass a decaying `amount`, or `at` (local frame) + `decay` (half-life) to let it decay by itself.
 */
export const CameraShake = ({amount = 0, seed = 'cam', at, decay = 5, speed = 1, children}) => {
  const frame = useCurrentFrame();
  const a = decayed(amount, frame, at, decay) * config.intensity.shake;
  let transform;
  if (a > EPS) {
    const t = (frame / 30) * speed;
    const n = (k) => 0.7 * noise1(`${seed}${k}`, t * 5) + 0.45 * noise1(`${seed}${k}2`, t * 2.1 + 40);
    transform = `translate3d(${(n('x') * 26 * a).toFixed(3)}px,${(n('y') * 20 * a).toFixed(3)}px,0) rotate(${(n('r') * 0.9 * a).toFixed(4)}deg) scale(${(1 + 0.036 * a).toFixed(5)})`;
  }
  return <TransformBox transform={transform}>{children}</TransformBox>;
};

/** Punch-in. amount 1 = +14 % scale. Same `at`/`decay` option. origin = CSS transform-origin. */
export const ScaleImpact = ({amount = 0, at, decay = 3.5, origin, children}) => {
  const frame = useCurrentFrame();
  const a = decayed(amount, frame, at, decay) * config.intensity.animation;
  return <TransformBox origin={origin} transform={Math.abs(a) > EPS ? `scale(${(1 + 0.14 * a).toFixed(5)})` : undefined}>{children}</TransformBox>;
};

/** 2.5D camera. x,y in px (camera moves right/down → picture moves left/up), rotate/rx/ry in degrees. */
export const Camera = ({x = 0, y = 0, zoom = 1, rotate = 0, rx = 0, ry = 0, perspective = 1700, origin, children}) => {
  const still = !x && !y && zoom === 1 && !rotate && !rx && !ry;
  const persp = rx || ry ? `perspective(${perspective}px) ` : '';
  return (
    <TransformBox origin={origin} transform={still ? undefined : `${persp}scale(${zoom}) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${-rotate}deg) translate(${-x}px,${-y}px)`}>{children}</TransformBox>
  );
};
