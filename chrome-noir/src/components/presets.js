/**
 * PRESET LIST — the ids usable in data/lyrics.js.
 * lead  = local frame on which the word HITS. CueRenderer mounts a cue that many frames early so the hit falls exactly on cue.start.
 * best  = [shortest, longest] duration in frames that still reads well.
 * props = defaults, overridden by cue.props.
 */
import {MassiveTypography} from './MassiveTypography.jsx';
import {KineticTypography} from './KineticTypography.jsx';
import {FragmentedTypography} from './FragmentedTypography.jsx';
import {MinimalTypography} from './MinimalTypography.jsx';
import {LayeredTypography} from './LayeredTypography.jsx';
import {Chrome3DPreset} from './chrome3dPresets.jsx';

const p = (component, variant, lead, best, props) => ({component, lead, best, props: {variant, ...props}});
export const presets = {
  'massive.slam': p(MassiveTypography, 'slam', 4, [14, 90]),
  'massive.crop': p(MassiveTypography, 'crop', 5, [28, 90]),
  'massive.perspective': p(MassiveTypography, 'perspective', 6, [24, 90]),
  'massive.scroll': p(MassiveTypography, 'scroll', 6, [28, 150]),
  'massive.stretch': p(MassiveTypography, 'stretch', 5, [28, 120]),
  'kinetic.rush': p(KineticTypography, 'rush', 4, [20, 75]),
  'kinetic.drop': p(KineticTypography, 'drop', 5, [28, 90]),
  'kinetic.spin': p(KineticTypography, 'spin', 4, [30, 90]),
  'kinetic.stagger': p(KineticTypography, 'stagger', 3, [20, 75]),
  'kinetic.tracking': p(KineticTypography, 'tracking', 4, [20, 120]),
  'kinetic.orbit': p(KineticTypography, 'orbit', 0, [28, 110]),
  'kinetic.typeOn': p(KineticTypography, 'typeOn', 0, [36, 120]),
  'kinetic.wave': p(KineticTypography, 'wave', 3, [30, 110]),
  'fragmented.slices': p(FragmentedTypography, 'slices', 6, [28, 90]),
  'fragmented.shards': p(FragmentedTypography, 'shards', 6, [28, 90]),
  'fragmented.grid': p(FragmentedTypography, 'grid', 0, [28, 80]),
  'fragmented.reassemble': p(FragmentedTypography, 'reassemble', 0, [40, 110]),
  'minimal.line': p(MinimalTypography, 'line', 0, [36, 150]),
  'minimal.corner': p(MinimalTypography, 'corner', 0, [30, 200]),
  'minimal.vertical': p(MinimalTypography, 'vertical', 0, [28, 200]),
  'minimal.whisper': p(MinimalTypography, 'whisper', 0, [40, 200]),
  'layered.depth': p(LayeredTypography, 'depth', 6, [28, 120]),
  'layered.echo': p(LayeredTypography, 'echo', 4, [22, 90]),
  'layered.stack': p(LayeredTypography, 'stack', 3, [28, 110]),
  'layered.outline': p(LayeredTypography, 'outline', 0, [32, 100]),
  'chrome3d.approach': p(Chrome3DPreset, 'approach', 0, [50, 180]),
  'chrome3d.slam': p(Chrome3DPreset, 'slam', 5, [20, 100]),
  'chrome3d.turn': p(Chrome3DPreset, 'turn', 0, [36, 130]),
  'chrome3d.explode': p(Chrome3DPreset, 'explode', 4, [28, 100]),
  'chrome3d.corridor': p(Chrome3DPreset, 'corridor', 0, [40, 130]),
};
