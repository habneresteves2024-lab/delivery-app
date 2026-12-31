import {chromeWipe} from './ChromeWipe.jsx';
import {glitchDisplacement} from './GlitchTransition.jsx';
import {typoCollision} from './CollisionTransition.jsx';
import {redFlash} from './RedFlash.jsx';
import {letterFragment, geometric} from './FragmentTransition.jsx';
import {directionalZoom} from './ZoomTransition.jsx';
import {maskReveal} from './MaskTransition.jsx';
import {horizontalSlice} from './SliceTransition.jsx';
import {reflectionWipe} from './ReflectionWipe.jsx';
/**
 * {compute(ctx), mounts:{a,b}, seconds}. `mounts` = copies of each scene alive during the overlap, `seconds` = default length.
 * compute → {a:{outer,inner}, b:{outer,inner}, extra:[{of,key,z,outer,inner}], z, stage, defs, under, overlay}
 * ctx = {p 0..1 (0.5 = hit), q1 0..1 before the hit, q2 0..1 after it, frame, W, H, k intensity, props, seed, uid}
 */
export const transitionPresets = {chromeWipe, glitchDisplacement, typoCollision, redFlash, letterFragment, directionalZoom, maskReveal, horizontalSlice, geometric, reflectionWipe};
