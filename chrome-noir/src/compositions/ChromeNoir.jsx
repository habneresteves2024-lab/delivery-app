import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {AudioTrack} from '../audio/AudioTrack.jsx';
import {config} from '../data/configuration.js';
import {finish, flashes, shots} from '../data/shots.js';
import {transitions} from '../data/timeline.js';
import {Bloom, FilmDust, FilmGrain, LightFlash, Vignette} from '../effects/index.js';
import {prog, ease} from '../lib/math.js';
import {resolve, Shot} from '../sections/engine.jsx';
import {TransitionStage} from '../transitions/index.js';

const scenes = shots.map((s) => ({...s, duration: s.end - s.start}));
const byId = Object.fromEntries(scenes.map((s) => [s.id, s]));
const renderShot = (id) => <Shot shot={byId[id]} />;
const C = config.colors;

/** The film: one shot at a time (two during a transition), then flashes and the global finish. */
export const ChromeNoir = () => {
  const f = useCurrentFrame();
  const hit = flashes.find((x) => f >= x.frame && f < x.frame + x.decay * 2);
  const title = prog(f, ...finish.titleFade, ease.inOut), out = prog(f, ...finish.fade, ease.inOut);
  return (
    <AbsoluteFill style={{background: C.black, overflow: 'hidden'}}>
      <AudioTrack />
      <Bloom amount={finish.bloom}><TransitionStage sections={scenes} transitions={transitions} renderSection={renderShot} /></Bloom>
      <LightFlash amount={hit ? hit.amount * Math.pow(0.5, (f - hit.frame) / (hit.decay / 2.5)) : 0} color={hit?.color} x={hit?.x} y={hit?.y} />
      {title > 0 ? <AbsoluteFill style={{opacity: title, background: `linear-gradient(180deg, transparent 47%, ${C.black} 53%)`}} /> : null}
      <FilmDust amount={resolve(finish.dust, {f}) * (1 - out)} absFrame={f} />
      <Vignette amount={finish.vignette} />
      <FilmGrain amount={finish.grain * (1 - out)} />
      {out > 0 ? <AbsoluteFill style={{opacity: out, background: C.black}} /> : null}
    </AbsoluteFill>
  );
};
