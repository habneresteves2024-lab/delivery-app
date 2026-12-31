/**
 * Summary view of src/audio/analysis.json, written by `npm run analyze`.
 *
 *  file, bytes, duration, soundEnd   source song; soundEnd = last audible second
 *  rate                              envelope samples per second (60)
 *  bpm, tempo[]                      longest segment's tempo; every segment with period, firstBeat, firstBar
 *  energy bass mid high              0..1 envelopes (25-140, 250-3000, 5000-15000 Hz), 0 after the song ends
 *  markers[]                         {time (SONG seconds), type, strength 0..1}
 *    beat    fitted tempo grid              bar     downbeats of that grid
 *    bass    sub onsets                     perc    drum clicks / sharp transients
 *    impact  structural drops               break   energy or bass falls away
 *    vocal   HEURISTIC mid-band entrances (heuristic: true), NOT voice detection; check by ear
 *
 * For animation use BeatTimeline.js: it works in video frames and applies manualMarkers.
 * The per-section summary below shows the raw analysis, before manual corrections.
 */
import analysis from './analysis.json';
import {config} from '../data/configuration.js';
import {sections} from '../data/timeline.js';
import {sectionStats} from './sectionStats.js';

export const summary = sectionStats(analysis, sections, config.video.fps, config.music.startFrom);
export const summaryOf = (id) => summary.find((s) => s.id === id);
/** Detected markers of one section: markersIn('impact', 'bar') -> [{frame, time, type, strength}] */
export const markersIn = (id, type) => summaryOf(id)?.markers[type] ?? [];
export const tempo = analysis.tempo ?? [];
