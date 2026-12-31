/**
 * Pure summary helpers (no imports, so Node scripts and the film share them).
 * analysis = analysis.json, sections = data/timeline.js sections (video frames).
 */
export const MARKER_TYPES = ['beat', 'bar', 'bass', 'perc', 'impact', 'vocal', 'break'];

export const sectionStats = (analysis, sections, fps, startFrom = 0) => sections.map((s) => {
  const a = Math.round((s.start / fps + startFrom) * analysis.rate), b = Math.round((s.end / fps + startFrom) * analysis.rate);
  const stat = (arr) => {
    let sum = 0, peak = 0;
    for (let i = a; i < b; i++) { const v = arr[i] ?? 0; sum += v; if (v > peak) peak = v; }
    return {mean: +(sum / Math.max(1, b - a)).toFixed(3), peak};
  };
  const inside = analysis.markers
    .map((m) => ({...m, frame: Math.round((m.time - startFrom) * fps)}))
    .filter((m) => m.frame >= s.start && m.frame < s.end);
  return {
    id: s.id, start: s.start, end: s.end,
    energy: stat(analysis.energy), bass: stat(analysis.bass), mid: stat(analysis.mid), high: stat(analysis.high),
    markers: Object.fromEntries(MARKER_TYPES.map((t) => [t, inside.filter((m) => m.type === t)])),
  };
});
