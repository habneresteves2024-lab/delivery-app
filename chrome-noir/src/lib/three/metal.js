import * as THREE from 'three';
import {config} from '../../data/configuration.js';
const envChunk = THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll(
  'return envMapColor.rgb * envMapIntensity;',
  'return (uWhite * envMapColor.r * uKey + uRedCol * envMapColor.g * uRed * (1.0 + 0.8 * vCut)) * envMapIntensity;');
if (!envChunk.includes('uRedCol')) throw new Error('three.js env chunk changed: metal.js patch needs an update');

/**
 * Polished metal. Flat caps get a gentle per-pixel pillow so they reflect a whole slice of the studio
 * instead of one flat tone. mode 'letter': extrusion falls into black. mode 'structure': depth fog to black.
 */
export const createMetal = ({mode = 'letter', roughness = 0.035, pillow = [0.34, 0.3], ripple = 0.03, color = config.colors.chrome, extra = {}} = {}) => {
  const uniforms = {
    uKey: {value: 1}, uRed: {value: 1},
    uWhite: {value: new THREE.Color(config.colors.white)}, uRedCol: {value: new THREE.Color(config.colors.red)},
    uPillow: {value: new THREE.Vector2(...pillow)}, uRipple: {value: ripple},
    uHalfDepth: {value: 0.25}, uFog: {value: 0}, uDim: {value: 1}, uInner: {value: 0}, uMoon: {value: 0}, uFill: {value: 0},
  };
  const m = new THREE.MeshPhysicalMaterial({color, metalness: 1, roughness, ...extra});
  m.userData.u = uniforms;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCut;\n' + (mode === 'halves' ? 'attribute vec3 aMoonP; attribute vec3 aMoonN; uniform float uMoon;\n' : '') + 'varying vec3 vRest;\nvarying vec3 vObjN;\nvarying float vCut;')
      .replace('#include <beginnormal_vertex>', mode === 'halves' ? '#include <beginnormal_vertex>\nif (uMoon > 0.0) objectNormal = normalize(mix(objectNormal, aMoonN, uMoon) + 1e-5);' : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; vObjN = normal; vCut = aCut;' + (mode === 'halves' ? '\nif (uMoon > 0.0) { transformed = mix(transformed, aMoonP, uMoon); vObjN = objectNormal; vCut *= 1.0 - uMoon; }' : ''));
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform mat3 normalMatrix; uniform float uKey, uRed, uRipple, uHalfDepth, uFog, uDim, uInner, uFill; uniform vec3 uWhite, uRedCol; uniform vec2 uPillow;
        varying vec3 vRest; varying vec3 vObjN; varying float vCut;`)
      .replace('#include <envmap_physical_pars_fragment>', envChunk)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        ${mode === 'letter' ? `{
          float cap = smoothstep(0.996, 0.9995, abs(vObjN.z)) * (1.0 - vCut);
          vec3 bn = normalize(vObjN);
          bn.xy += cap * (vRest.xy * 2.0 * uPillow + uRipple * vec2(sin(vRest.y * 7.3 + vRest.x * 3.1), sin(vRest.x * 6.1 - vRest.y * 2.7)));
          normal = normalize(normalMatrix * bn);
        }` : ''}`)
      .replace('#include <opaque_fragment>', `
        ${mode === 'halves' ? `{
          // light living in the seam (rest plane x = 0): burns on fracture faces, grazes the inner flanks
          vec3 on = normalize(vObjN); float dx = abs(vRest.x);
          float graze = max(0.0, on.x * -sign(vRest.x)) * exp(-1.9 * dx);
          outgoingLight += uRedCol * uInner * (vCut * (0.12 + 0.5 * exp(-7.0 * abs(vRest.z))) + 0.7 * graze * graze);
          outgoingLight *= exp(-uFog * max(0.0, vViewPosition.z - 5.0)) * uDim;
        }` : mode === 'letter' ? `outgoingLight *= mix(0.16, 1.0, smoothstep(-uHalfDepth, uHalfDepth * 0.75, vRest.z));
        if (uFill > 0.0) { // broad studio fill: graphite sky rising to a chrome horizon, darker ground, lit foot
          float front = smoothstep(0.55, 0.98, vObjN.z) * (1.0 - vCut), y = vRest.y;
          float ramp = mix(mix(0.05, 0.2, smoothstep(-0.05, -0.5, y)), mix(0.35, 0.09, smoothstep(0.02, 0.5, y)), smoothstep(-0.035, 0.035, y));
          float lit = clamp(dot(outgoingLight, vec3(0.333)) * 1.5, 0.0, 1.0);
          outgoingLight += uWhite * uFill * mix(0.02, ramp, front) * (1.0 - lit);
        }` : 'outgoingLight *= exp(-uFog * max(0.0, vViewPosition.z)) * uDim;'}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `noir-metal-${mode}`;
  return m;
};
/** Every geometry drawn with the metal needs the aCut attribute. */
export const withCut = (g, v = 0) => {
  if (!g.getAttribute('aCut')) g.setAttribute('aCut', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(v), 1));
  return g;
};
