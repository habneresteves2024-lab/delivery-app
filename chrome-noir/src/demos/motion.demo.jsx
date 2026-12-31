import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {MassiveTypography} from '../components/MassiveTypography.jsx';
import {KineticTypography} from '../components/KineticTypography.jsx';
import {FragmentedTypography} from '../components/FragmentedTypography.jsx';
import {MinimalTypography} from '../components/MinimalTypography.jsx';
import {LayeredTypography} from '../components/LayeredTypography.jsx';
import {Chrome3DPreset} from '../components/chrome3dPresets.jsx';
import {CueRenderer} from '../components/CueRenderer.jsx';
import {presets} from '../components/presets.js';
import {config} from '../data/configuration.js';

/**
 * Two kinds of demo:
 *  demo-<family>  every variant back to back: 60 frames "NOIR", 60 frames "AFTER DARK" (exit cycles through all types)
 *  demo-exits     the exits on a plain slam
 */
const families = {
  massive: [MassiveTypography, ['slam', 'crop', 'perspective', 'scroll', 'stretch']],
  kinetic: [KineticTypography, ['rush', 'drop', 'spin', 'stagger', 'tracking', 'orbit', 'typeOn', 'wave']],
  fragmented: [FragmentedTypography, ['slices', 'shards', 'grid', 'reassemble']],
  minimal: [MinimalTypography, ['line', 'corner', 'vertical', 'whisper']],
  'type-chrome3d': [Chrome3DPreset, ['approach', 'slam', 'turn', 'explode', 'corridor']],
  layered: [LayeredTypography, ['depth', 'echo', 'stack', 'outline']],
};
const N = 60, exits = ['cut', 'slice', 'fragment', 'zoom', 'fade'];
const Bg = ({children}) => <AbsoluteFill style={{background: config.colors.black}}>{children}</AbsoluteFill>;
const Reel = ({items}) => { const f = useCurrentFrame(); return <Bg>{items.map(([C, props], i) => <Sequence key={i} from={i * N} durationInFrames={N}><C durationInFrames={N} emphasis={0.9} absFrame={f} {...props} /></Sequence>)}</Bg>; };
// every preset through CueRenderer at one short bar-half (28 frames): the tightest slot used in the film
const cues = Object.keys(presets).map((preset, i) => ({text: 'BETWEEN', preset, start: 10 + i * 28, end: 38 + i * 28, emphasis: 0.8}));
const Cues = () => <Bg><CueRenderer cues={cues} /></Bg>;
const reel = (id, items) => ({id, component: () => <Reel items={items} />, durationInFrames: items.length * N});

export const demos = [
  ...Object.entries(families).map(([id, [C, vs]]) => reel(id, vs.flatMap((variant) => [[C, {variant, text: 'NOIR'}], [C, {variant, text: 'AFTER DARK'}]]))),
  {id: 'cues', component: Cues, durationInFrames: 10 + cues.length * 28},
  reel('exits', exits.map((exit) => [MassiveTypography, {variant: 'slam', text: 'NOIR', exit}])),
  reel('stress', [
    [MassiveTypography, {variant: 'slam', text: 'The red zone is always open'}], [MassiveTypography, {variant: 'stretch', text: 'X'}],
    [KineticTypography, {variant: 'drop', text: 'Nothing here is ever really still'}], [KineticTypography, {variant: 'typeOn', text: 'Signal lost between two rooms'}],
    [FragmentedTypography, {variant: 'shards', text: 'Mirror of steel and velvet'}], [LayeredTypography, {variant: 'depth', text: 'Voltage in the dark'}],
  ]),
];
