import {continueRender, delayRender, cancelRender, staticFile} from 'remotion';
const faces = [
  ['Anton', 'anton-latin-400-normal', '400'],
  ['Bebas Neue', 'bebas-neue-latin-400-normal', '400'],
  ['Inter', 'inter-latin-300-normal', '300'],
  ['Inter', 'inter-latin-500-normal', '500'],
  ['Inter', 'inter-latin-800-normal', '800'],
  ['Space Mono', 'space-mono-latin-400-normal', '400'],
  ['Space Mono', 'space-mono-latin-700-normal', '700'],
  ['Cinzel', 'cinzel-latin-400-normal', '400'],
  ['IBM Plex Mono', 'ibm-plex-mono-latin-400-normal', '400'],
];
const h = delayRender('Loading fonts');
Promise.all(faces.map(([n, f, w]) => new FontFace(n, `url(${staticFile(`fonts/${f}.woff2`)}) format('woff2')`, {weight: w}).load().then((x) => document.fonts.add(x))))
  .then(() => continueRender(h)).catch(cancelRender);
