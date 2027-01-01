"""Photosensitivity check (after WCAG 2.3.1): python3 scripts/flash.py film.mp4
Each point of a 64x36 grid: a transition = a swing of >= 10 % relative luminance whose darker state is below 0.8; two opposing
transitions = one flash. Fails if more than 25 % of the frame flashes more than 3 times within any second."""
import subprocess, sys
import numpy as np
W, H, FPS = 64, 36, 30
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.uint8).reshape(-1, H * W, 3) / 255
L = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4) @ [0.2126, 0.7152, 0.0722]
turns = np.zeros(L.shape, np.int16); ext = L[0].copy(); sign = np.zeros(W * H)  # ext = running extreme since the last turn
for f in range(1, len(L)):
    d = L[f] - ext
    turn = (np.abs(d) >= 0.1) & (np.sign(d) != sign) & (np.minimum(L[f], ext) < 0.8)
    further = np.sign(d) == sign
    turns[f] = turn; sign = np.where(turn, np.sign(d), sign); ext = np.where(turn | further, L[f], ext)
c = np.cumsum(np.vstack([np.zeros((1, W * H)), turns]), 0)
n = c[FPS:] - c[:-FPS]                                   # opposing transitions in each one-second window
area = (n > 6).mean(1); bad = np.flatnonzero(area > 0.25)
f = int(area.argmax()); q = np.sort(n, 1)[:, int(W * H * 0.75)]
print(f'largest area above 3 flashes/s: {area[f]:.1%} of the frame (second starting at frame {f}); limit 25%')
print(f'busiest second for a quarter of the frame: {q.max() / 2:.1f} flashes (frame {int(q.argmax())})')
for g in (np.split(bad, np.flatnonzero(np.diff(bad) > 1) + 1) if len(bad) else []):
    print(f'  over the limit: frames {g[0]}-{g[-1] + FPS}, up to {area[g].max():.1%}')
sys.exit(len(bad) > 0)
