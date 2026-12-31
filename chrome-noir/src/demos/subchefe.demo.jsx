import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {config} from '../data/configuration.js';
import {TransitionLayer, TransitionStage, ShotTransition, transitionPresets} from '../transitions/index.js';
import {sections, totalFrames} from '../data/timeline.js';
const c = config.colors;
const mono = {fontFamily: config.fonts.mono, fontSize: 26, letterSpacing: 6, position: 'absolute', left: 90};
const SceneA = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: `radial-gradient(70% 90% at 50% 60%,${c.graphite},${c.black})`, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: config.fonts.massive, fontSize: 620, lineHeight: 1, transform: 'scaleX(1.1)', background: `linear-gradient(180deg,${c.white} 20%,${c.graphite} 52%,${c.black} 54%,${c.chrome} 80%)`, WebkitBackgroundClip: 'text', color: 'transparent'}}>STEEL</div>
      <div style={{...mono, top: 80, color: c.chrome}}>SCENE A — {f}</div>
    </AbsoluteFill>
  );
};
const SceneB = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: `linear-gradient(120deg,${c.red},${c.deepRed} 55%,${c.black})`}}>
      <div style={{fontFamily: config.fonts.massive, fontSize: 900, lineHeight: 1, position: 'absolute', left: 60, top: 60, color: c.black}}>RED</div>
      <div style={{position: 'absolute', right: 120, top: 160, width: 6, height: 760, background: c.white}} />
      <div style={{...mono, bottom: 70, color: c.white}}>SCENE B — {f}</div>
    </AbsoluteFill>
  );
};
const HIT = 30;
export const demos = Object.keys(transitionPresets).map((preset) => ({
  id: `tr-${preset}`, durationInFrames: 60,
  component: () => <ShotTransition preset={preset} at={HIT} durationInFrames={24} a={<SceneA />} b={<SceneB />} />,
}));
demos.push({id: 'tr-iris', durationInFrames: 60, component: () => <ShotTransition preset="maskReveal" props={{shape: 'iris'}} at={HIT} durationInFrames={24} a={<SceneA />} b={<SceneB />} />});
// shortest useful window (10 frames) and mirrored blade
demos.push({id: 'tr-short', durationInFrames: 60, component: () => <ShotTransition preset="chromeWipe" props={{direction: -1}} at={HIT} durationInFrames={10} a={<SceneA />} b={<SceneB />} />});
const secs = [{id: 'one', start: 0, end: 40, duration: 40}, {id: 'two', start: 40, end: 80, duration: 40}, {id: 'three', start: 80, end: 120, duration: 40}];
const trs = [{at: 40 / 30, preset: 'horizontalSlice', seconds: 0.67}, {at: 2, preset: 'directionalZoom', seconds: 0.5}];
// section boundary with transition, then an accent inside a section, then a bare hard cut
demos.push({id: 'tr-stage', durationInFrames: 120, component: () => (
  <>
    <TransitionStage transitions={trs} sections={secs} renderSection={(id, {duration}) => <Sequence layout="none" durationInFrames={duration}>{id === 'two' ? <SceneB /> : <SceneA />}</Sequence>} />
    <TransitionLayer transitions={trs} sections={secs} />
  </>
)});
// real film sections: one preset per boundary; logs mounts to prove scenes are not remounted
const Probe = ({id}) => { React.useEffect(() => { console.log(`MOUNT ${id}`); }, [id]); return null; };
const film = sections.slice(1).map((s, i) => ({at: s.start / config.video.fps, preset: ['maskReveal', 'typoCollision', 'glitchDisplacement', 'redFlash', 'reflectionWipe'][i % 5]}));
demos.push({id: 'tr-film', durationInFrames: totalFrames, component: () => <TransitionStage transitions={film} renderSection={(id) => <><Probe id={id} />{sections.findIndex((s) => s.id === id) % 2 ? <SceneB /> : <SceneA />}</>} />});
