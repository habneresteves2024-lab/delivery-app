import {useLayoutEffect, useRef, useState} from 'react';
import {useVideoConfig, useRemotionEnvironment, delayRender, continueRender, cancelRender} from 'remotion';
import * as THREE from 'three';
import {buildEnv} from './env.js';
import {fontNow, loadFont} from './letters.js';

/** One renderer + scene + camera per mounted component; everything is freed on unmount. */
export const createStage = (canvas, width, height, ratio) => {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(ratio);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const env = buildEnv(renderer);
  scene.environment = env.texture;
  const camera = new THREE.PerspectiveCamera(35, width / height, 0.05, 200);
  return {
    renderer, scene, camera,
    dispose() {
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      env.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
};
export const setCamera = (cam, {x = 0, y = 0, z = 5, fov = 35, lookAt = null, roll = 0} = {}) => {
  cam.position.set(x, y, z); cam.fov = fov; cam.up.set(0, 1, 0);
  const l = lookAt ? (Array.isArray(lookAt) ? lookAt : [lookAt.x ?? 0, lookAt.y ?? 0, lookAt.z ?? 0]) : [0, 0, 0];
  cam.lookAt(...l); if (roll) cam.rotateZ(roll);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
};
/** sweep 0..1 -> studio rotation in radians, 0.5 = neutral. */
export const sweepAngle = (s = 0.5) => (s - 0.5) * 2.1;

/** Font ready flag, blocking the Remotion frame until it is parsed. */
export const useMeshFont = (file) => {
  const [loaded, setLoaded] = useState(null);
  const font = fontNow(file) ?? (loaded?.file === file ? loaded.font : null);
  const ready = Boolean(font);
  useLayoutEffect(() => {
    if (ready) return undefined;
    const h = delayRender(`3D font ${file}`); let live = true;
    loadFont(file).then((f) => { if (live) setLoaded({file, font: f}); }).catch(cancelRender);
    // Cleanup runs once `ready` flips, in the same synchronous commit in which useStage draws the frame.
    return () => { live = false; continueRender(h); };
  }, [file, ready]);
  return font;
};
/**
 * draw(stage) runs synchronously in a layout effect on every React commit, i.e. on every frame.
 * `resolution` multiplies the buffer size (0.5..1) to buy speed for blurred / background use.
 */
export const useStage = (draw, {ready = true, resolution = 1} = {}) => {
  const ref = useRef(null), stage = useRef(null);
  const {width, height} = useVideoConfig();
  const {isRendering} = useRemotionEnvironment();
  const ratio = (isRendering ? window.devicePixelRatio || 1 : 1) * resolution;
  useLayoutEffect(() => () => { stage.current?.dispose(); stage.current = null; }, [width, height, ratio]);
  useLayoutEffect(() => {
    if (!ready || !ref.current) return;
    stage.current ??= createStage(ref.current, width, height, ratio);
    draw(stage.current);
    stage.current.renderer.render(stage.current.scene, stage.current.camera);
  });
  return ref;
};
