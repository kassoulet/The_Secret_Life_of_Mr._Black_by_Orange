// Scene timetable + 4:3 sizing helpers (no DOM). Scene starts = IT order change times seen in the Unicorn run (re/golden, re/NOTES.md), moved to the next picture of the 70.086 Hz grid (fx/rate.js).
import { HZ, tick, firstTick } from './fx/rate.js';
export const DUR = 183.3;
export const FX = [[0,'intro'],[14.449,'eye picture'],[28.7584,'green rings'],[43.1199,'particle cloud'],[57.3777,'particle ring'],[71.7148,'spiral tiles'],[86.0546,'light trails'],
  [107.48,'picture'],[114.61,'photo + ghost'],[128.97,'wire-frame room'],[143.2857,'eye zoom'],[157.6028,'starburst'],[171.9233,'fade-out text']]
  .map(([t0,name])=>[firstTick(t0),name]).map(([n0,name],i,a)=>({i,n0,t0:n0/HZ,t1:i+1<a.length?a[i+1][0]/HZ:DUR,name}));
export const fxAt = t => { let k = 0; const n = tick(t); for (const e of FX) if (n >= e.n0) k = e.i; return k; };
export const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export function displaySize(availW, availH, dpr = 1) {
  const fitW = Math.min(availW, availH * 4 / 3) * dpr, k = Math.floor(fitW / 320);
  const w = (k >= 1 ? 320 * k : fitW) / dpr;
  return { w, h: w * 3 / 4 };
}
