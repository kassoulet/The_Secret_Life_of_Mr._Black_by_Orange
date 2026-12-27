// Scene timetable + 4:3 sizing helpers (no DOM). A scene starts with the IT order the original's sequencer waits for (0x1002f0),
// at the time libopenmpt plays it, moved to the next picture of the 70.086 Hz grid (fx/rate.js).
import { HZ, tick, firstTick, orderStart } from './fx/rate.js';
export const DUR = 183.3;
export const FX = [[0,'intro'],[2,'eye picture'],[4,'green rings'],[6,'particle cloud'],[8,'particle ring'],[10,'spiral tiles'],[12,'light trails'],
  [15,'picture'],[16,'photo + ghost'],[18,'wire-frame room'],[20,'eye zoom'],[22,'starburst'],[24,'fade-out text']]
  .map(([order,name])=>[firstTick(orderStart(order)),name]).map(([n0,name],i,a)=>({i,n0,t0:n0/HZ,t1:i+1<a.length?a[i+1][0]/HZ:DUR,name}));
export const fxAt = t => { let k = 0; const n = tick(t); for (const e of FX) if (n >= e.n0) k = e.i; return k; };
export const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export function displaySize(availW, availH, dpr = 1) {
  const fitW = Math.min(availW, availH * 4 / 3) * dpr, k = Math.floor(fitW / 320);
  const w = (k >= 1 ? 320 * k : fitW) / dpr;
  return { w, h: w * 3 / 4 };
}
