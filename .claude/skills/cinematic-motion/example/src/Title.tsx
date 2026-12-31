import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, Easing, continueRender, delayRender, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import peaks from "./peaks.json";

export type TitleProps = { word: string; accent: string; caption: string };
const W = 1920, H = 1080, DUR = 7;
const WHITE = "#dcd8d2", ORANGE = "#ec7a4b";
const SNAP = 2.5, FIRST = 3, STEP = 0.25, ACCENT = 4; // seconds, matched to audio.py
const ease = (t: number, a: number, b: number, e = Easing.inOut(Easing.cubic)) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };

type Glyph = { ch: string; x: number; at: number; color: string };
const layout = (c: CanvasRenderingContext2D, word: string, accent: string) => {
  const measure = (size: number) => {
    c.font = `${size}px Abril`;
    const cap = c.measureText("P").actualBoundingBoxAscent;
    const track = size * 0.02;
    let x = cap + size * 0.06;
    const glyphs: Glyph[] = [];
    [...word].forEach((ch, i) => { glyphs.push({ ch, x, at: FIRST + i * STEP, color: WHITE }); x += c.measureText(ch).width + track; });
    x += size * 0.12;
    [...accent].forEach((ch) => { glyphs.push({ ch, x, at: ACCENT, color: ORANGE }); x += c.measureText(ch).width + track; });
    return { size, cap, glyphs, width: x };
  };
  return measure((400 * 1560) / measure(400).width);
};

const drawScene = (c: CanvasRenderingContext2D, t: number, p: TitleProps) => {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  c.fillStyle = "#020202"; c.fillRect(0, 0, W, H);
  const lay = layout(c, p.word, p.accent);
  const rO = lay.cap / 2, x0 = -lay.width / 2;

  // Camera: close on the ring, follows the letters, pulls back on the accent.
  const shown = ease(t, FIRST - 0.15, FIRST + STEP * p.word.length, Easing.out(Easing.cubic));
  const back = ease(t, ACCENT - 0.12, ACCENT + 0.4, Easing.out(Easing.exp));
  const inO = ease(t, SNAP, FIRST, Easing.inOut(Easing.exp));
  const drift = ease(t, ACCENT, DUR, Easing.linear);
  const camX = lerp(0, lerp(lerp(x0 + 620, x0 + 640, shown), 0, back), inO);
  const zoom = lerp(1, lerp(1.4, 1, back), inO) * (1 + 0.035 * drift);
  let shake = 0;
  [SNAP, FIRST, FIRST + STEP, FIRST + 2 * STEP, ACCENT].forEach((a) => { if (t >= a) shake += Math.sin((t - a) * 70) * Math.exp(-(t - a) * 14) * (a === ACCENT ? 12 : 6); });
  c.translate(W / 2, H / 2 + shake);
  c.rotate(lerp(0, lerp(-0.03, 0.006 * (1 - drift), back), inO));
  c.scale(zoom, zoom); c.translate(-camX, 0);

  // Waveform strip -> ring. The orange part is the real playback position.
  const bend = ease(t, 1.4, SNAP);
  const R0 = 250, amp0 = 125;
  const N = peaks.length, theta = Math.max(1e-3, bend * Math.PI * 2 * 0.965);
  const len = lerp(1640, Math.PI * 2 * R0 * 0.965, bend), R = len / theta;
  const spin = Math.PI * bend, k = lerp(1, (rO * 1.03) / (R0 + amp0 * 0.95), inO);
  const intro = lerp(5.5, 1, ease(t, 0, 1.5, Easing.inOut(Easing.cubic)));
  const head = t / DUR;
  const pt = (s: number, off: number): [number, number] => {
    const a = theta * s, r = R + off;
    const x = Math.sin(a) * r, y = R - Math.cos(a) * r - (bend > 0.001 ? R * ease(bend, 0, 1) : 0);
    return [x * Math.cos(spin) - y * Math.sin(spin), x * Math.sin(spin) + y * Math.cos(spin)];
  };
  c.save();
  c.translate(lerp(0, x0 + rO, inO), 0);
  c.scale(k * intro, k * intro);
  if (intro > 1) { const [hx] = pt(head - 0.5, 0); c.translate(-hx * ease(intro, 1, 3), 0); }
  c.lineWidth = (len / N) * lerp(1.05, 1.75, bend);
  const flash = t > SNAP ? Math.exp(-(t - SNAP) * 7) : 0;
  for (let i = 0; i < N; i++) {
    const s = i / N - 0.5, q = i / N;
    const born = ease(t, q * 0.9 - 0.25, q * 0.9 + 0.05);
    if (born <= 0) continue;
    const a = amp0 * lerp(0.08 + 0.92 * Math.pow(peaks[i], 0.65), 0.8 + 0.2 * peaks[i], bend) * born * lerp(1, 0.93 + 0.07 * random("b" + i), bend);
    const played = q <= head, tone = 0.55 + 0.45 * random("t" + i);
    const [x1, y1] = pt(s, -a), [x2, y2] = pt(s, a);
    c.globalAlpha = lerp(1, tone, bend);
    c.strokeStyle = flash > 0.35 ? "#fff" : played ? ORANGE : lerp(0, 1, bend) > 0.5 ? "#b9c3d4" : WHITE;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  c.globalAlpha = 1; c.strokeStyle = "#ffd9b8"; c.lineWidth = 3 / Math.sqrt(intro);
  const reach = lerp(amp0 + 60, amp0 + 14, inO);
  const h1 = pt(head - 0.5, -lerp(reach, amp0, inO)), h2 = pt(head - 0.5, reach);
  c.beginPath(); c.moveTo(...h1); c.lineTo(...h2); c.stroke();
  c.restore();

  // Letters: overexposed on the hit, then settle to their colour.
  c.font = `${lay.size}px Abril`; c.textBaseline = "alphabetic";
  lay.glyphs.forEach((g) => {
    if (t < g.at) return;
    const u = t - g.at, pop = 1 + 0.22 * Math.exp(-u * 16), hot = Math.exp(-u * 6);
    const w = c.measureText(g.ch).width;
    c.save(); c.translate(x0 + g.x + w / 2, 0); c.scale(pop, pop);
    c.fillStyle = g.color; c.fillText(g.ch, -w / 2, rO);
    c.globalAlpha = hot; c.fillStyle = "#fff6ea"; c.fillText(g.ch, -w / 2, rO);
    c.restore();
  });
};

let buf: Record<string, HTMLCanvasElement> | null = null;
const render = (out: HTMLCanvasElement, frame: number, fps: number, p: TitleProps) => {
  buf ??= { one: mk(), acc: mk(), ch: mk(), glow: mk() };
  const { one, acc, ch, glow } = buf;
  const g = (c: HTMLCanvasElement) => c.getContext("2d")!;
  const t = frame / fps;
  // Motion blur: average sub-frames over a 180-degree shutter.
  const S = 6, a = g(acc);
  for (let i = 0; i < S; i++) {
    drawScene(g(one), t + (i / S) * (0.5 / fps), p);
    a.globalAlpha = 1 / (i + 1); a.drawImage(one, 0, 0);
  }
  const o = g(out);
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = "source-over";
  o.fillStyle = "#000"; o.fillRect(0, 0, W, H);
  let hit = 0;
  [SNAP, FIRST, FIRST + STEP, FIRST + 2 * STEP, ACCENT].forEach((b) => { if (t >= b) hit = Math.max(hit, Math.exp(-(t - b) * 8)); });
  const split = 1.5 + 7 * hit;
  // Chromatic aberration
  o.globalCompositeOperation = "lighter";
  [["#f00", -split], ["#0f0", 0], ["#00f", split]].forEach(([col, dx]) => {
    const k = g(ch); k.globalCompositeOperation = "source-over"; k.drawImage(acc, 0, 0);
    k.globalCompositeOperation = "multiply"; k.fillStyle = col as string; k.fillRect(0, 0, W, H);
    o.drawImage(ch, dx as number, 0);
  });
  // Bloom
  const b = g(glow);
  for (const [r, amt] of [[10, 0.16], [48, 0.26 + 0.5 * hit]]) {
    b.filter = `blur(${r}px)`; b.drawImage(acc, 0, 0); b.filter = "none";
    o.globalAlpha = amt; o.drawImage(glow, 0, 0);
  }
  // Scanlines, grain, vignette
  o.globalAlpha = 1; o.globalCompositeOperation = "source-over"; o.fillStyle = "rgba(0,0,0,.16)";
  for (let y = 0; y < H; y += 4) o.fillRect(0, y, W, 1.5);
  for (let i = 0; i < 2600; i++) {
    const s = `${frame}-${i}`; o.fillStyle = `rgba(255,255,255,${0.05 * random("a" + s)})`;
    o.fillRect(random("x" + s) * W, random("y" + s) * H, 2, 2);
  }
  const v = o.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, W * 0.62);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.6)");
  o.fillStyle = v; o.fillRect(0, 0, W, H);
};

export const Title: React.FC<TitleProps> = (p) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), t = frame / fps;
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all([["Abril", "abril.woff2"], ["Mono", "mono.woff2"]].map(([n, f]) => new FontFace(n, `url(${staticFile(f)})`).load().then((x) => document.fonts.add(x))))
      .then(() => setReady(true));
  }, []);
  useLayoutEffect(() => { if (ready && ref.current) { render(ref.current, frame, fps, p); continueRender(handle); } }, [ready, frame, fps, p, handle]);
  const typed = p.caption.slice(0, Math.max(0, Math.floor((t - 4.6) * 22)));
  return (
    <AbsoluteFill style={{ background: "#000", opacity: 1 - ease(t, DUR - 0.45, DUR - 0.05) }}>
      <canvas ref={ref} width={W} height={H} />
      <div style={{ position: "absolute", top: 800, width: "100%", textAlign: "center", font: "700 40px Mono", color: "#f4f1ec", textShadow: "0 0 18px rgba(255,255,255,.35)" }}>{typed}</div>
      <Audio src={staticFile("title.wav")} />
    </AbsoluteFill>
  );
};
