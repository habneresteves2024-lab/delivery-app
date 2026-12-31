import React from 'react';
import {useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {sections, totalFrames} from '../data/timeline.js';
import {bassAt, energyAt, highAt, midAt, pulse} from '../audio/BeatTimeline.js';
import {clamp} from '../lib/math.js';
import {C, COL, GUT, H, M, W, beatClock, colX, layer, pad, tempoAt, tint} from './drawing.js';

const {fps} = config.video;
/** HH:MM:SS:FF of a real frame. */
export const timecode = (f) => { const s = Math.floor(f / fps); return `${pad(s / 3600)}:${pad((s / 60) % 60)}:${pad(s % 60)}:${pad(f % fps)}`; };
export const sectionAt = (f) => sections.find((s) => f >= s.start && f < s.end) ?? sections[sections.length - 1];
/** Tempo measured around the frame; states the truth when nothing is beating. */
export const tempoText = (f) => { const v = tempoAt(f); return v ? `${Math.round(v)} BPM` : 'NO PULSE'; };
const beatText = (f) => pad(Math.max(0, beatClock(f).n + 1), 3);

const base = {position: 'absolute', fontFamily: config.fonts.tech, fontSize: 16, lineHeight: '24px', letterSpacing: '0.06em', whiteSpace: 'pre', color: C.chrome, fontVariantLigatures: 'none'};
const strong = {color: C.white};
const dim = {color: tint(C.chrome, 0.66)};
const T = ({x, y, right, bottom, align, style, children}) => <div style={{...base, left: x, top: y, right, bottom, textAlign: align, ...style}}>{children}</div>;
const Rule = ({x = M, y, w = W - 2 * M, a = 0.35, color = C.chrome, h = 1}) => <div style={{position: 'absolute', left: x, top: y, width: w, height: h, background: tint(color, a)}} />;
const Dot = ({on}) => <span style={{display: 'inline-block', width: 8, height: 8, marginRight: 12, verticalAlign: 1, background: tint(C.red, 0.3 + 0.7 * on)}} />;
const W3 = 3 * COL + 2 * GUT, W2 = 2 * COL + GUT;
/* Block origin: x,y in percent when given, otherwise the variant's grid position. */
const place = (x, y, dx, dy) => [x != null ? (x / 100) * W : dx, y != null ? (y / 100) * H : dy];

const V = {
  corners: ({f, s, label, hit}) => (
    <>
      <T x={M} y={44}><span style={strong}>CHROME//NOIR</span></T>
      <T right={M} y={44} align="right">{label ?? s.label}</T>
      <T x={M} bottom={44}><Dot on={hit} />{timecode(f)}</T>
      <T right={M} bottom={44} align="right">{tempoText(f)}</T>
    </>
  ),
  timecode: ({f, s, label, hit, x, y}) => x != null || y != null ? (
    <div style={{...base, ...strong, left: `${x ?? 50}%`, top: `${y ?? 94}%`, transform: 'translate(-50%,-50%)'}}>{timecode(f)}</div>
  ) : (
    <>
      <T x={M} bottom={72} style={{fontSize: 30, lineHeight: '36px', letterSpacing: '0.02em', ...strong}}>{timecode(f)}</T>
      <T x={M} bottom={44} style={dim}>{label ?? s.label}</T>
      <T right={M} bottom={44} align="right"><Dot on={hit} />BEAT {beatText(f)}</T>
      <Rule y={H - 34} a={0.22} />
      <Rule y={H - 34} w={(W - 2 * M) * clamp(f / totalFrames)} color={C.red} a={0.95} />
    </>
  ),
  // Running order of the film with the live section marked.
  column: ({f, s, label, x, y}) => {
    const [X, Y] = place(x, y, M, M), top = Y + (label ? 48 : 0);
    return (
      <>
        {label ? <T x={X} y={Y} style={strong}>{label}</T> : null}
        {sections.map((q, i) => {
          const live = q.id === s.id, yy = top + i * 36;
          return (
            <React.Fragment key={q.id}>
              <Rule x={X} y={yy - 6} w={W2} a={live ? 0.55 : 0.2} />
              {live ? <Rule x={X} y={yy - 6} w={W2 * clamp((f - q.start) / q.duration)} color={C.red} a={1} h={2} /> : null}
              <T x={X} y={yy} style={live ? strong : dim}>{pad(i + 1)}  {q.label}</T>
            </React.Fragment>
          );
        })}
      </>
    );
  },
  // One measured line: a quarter column per beat; it stops when the music stops.
  ticker: ({f, s, label}) => {
    const items = [label ?? s.label, 'CHROME//NOIR', tempoText(f), 'AFTER DARK', `${W} × ${H}`, 'MR.KITTY'];
    const step = 2 * (COL + GUT), off = (Math.max(0, beatClock(f).pos) * step) / 8, k0 = Math.floor(off / step);
    return (
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 40, height: 41, overflow: 'hidden', borderTop: `1px solid ${tint(C.chrome, 0.28)}`, borderBottom: `1px solid ${tint(C.chrome, 0.28)}`}}>
        {Array.from({length: 9}, (_, i) => { const k = k0 + i - 1; return <T key={k} x={M + k * step - off} y={7} style={k & 1 ? dim : strong}>{items[((k % 6) + 6) % 6]}</T>; })}
      </div>
    );
  },
  // Data sheet; every value is read from the project.
  spec: ({f, s, label, x, y}) => {
    const rows = [
      ['TITLE', 'AFTER DARK'], ['ARTIST', 'MR.KITTY'], ['SECTION', s.label], ['BEAT', beatText(f)], ['TEMPO', tempoText(f)],
      ['FORMAT', `${W} × ${H} / ${fps}`], ['FRAME', `${pad(f, 4)} / ${pad(totalFrames, 4)}`],
    ];
    const [X, Y] = place(x, y, colX(9), H - M - rows.length * 32 - 36), y0 = Y + 36;
    return (
      <>
        <T x={X} y={Y} style={strong}>{label ?? 'CHROME//NOIR'}</T>
        {rows.map(([a, b], i) => (
          <React.Fragment key={a}>
            <Rule x={X} y={y0 + i * 32} w={W3} a={i ? 0.2 : 0.7} />
            <T x={X} y={y0 + i * 32 + 4} style={dim}>{a}</T>
            <T x={X + COL + GUT} y={y0 + i * 32 + 4}>{b}</T>
          </React.Fragment>
        ))}
      </>
    );
  },
  // Live signal: bass, mid, high and energy envelopes on four axes. Row along the foot, or a block at x,y.
  coordinates: ({f, label, x, y}) => {
    const v = [['X', bassAt(f)], ['Y', midAt(f)], ['Z', highAt(f)], ['E', energyAt(f)]], block = x != null || y != null;
    const [X, Y] = place(x, y, M, H - 44 - 24), dy = block && label ? 40 : 0;
    return (
      <>
        {label ? <T x={X} y={block ? Y : 44} style={strong}>{label}</T> : null}
        {v.map(([k, n], i) => {
          const xx = block ? X : colX(i * 3), yy = block ? Y + dy + i * 40 : Y;
          return (
            <React.Fragment key={k}>
              <T x={xx} y={yy}><span style={dim}>{k}</span>  {n.toFixed(4)}</T>
              <Rule x={xx} y={yy + 29} w={W2} a={0.22} />
              <Rule x={xx} y={yy + 29} w={W2 * clamp(n)} a={0.9} color={i === 0 ? C.red : C.chrome} />
            </React.Fragment>
          );
        })}
      </>
    );
  },
  // One quiet centred line.
  line: ({label = 'AFTER DARK / MR.KITTY', x = 50, y = 80}) => <div style={{...base, fontSize: 18, letterSpacing: '0.22em', paddingLeft: '0.22em', left: `${x}%`, top: `${y}%`, transform: 'translate(-50%,-50%)'}}>{label}</div>,
};

/** x,y (percent) are optional: block origin for column, spec, coordinates; centre for timecode and line. */
export const MicroTypography = ({variant = 'corners', absFrame, opacity = 0.7, label, x, y}) => {
  const frame = useCurrentFrame();
  const f = Math.max(0, Math.round(absFrame ?? frame));
  const Body = V[variant] ?? V.corners;
  if (opacity <= 0) return null;
  return <div style={{...layer, opacity}}><Body {...{f, s: sectionAt(f), label, x, y, hit: clamp(pulse(f, 'beat', 4))}} /></div>;
};
