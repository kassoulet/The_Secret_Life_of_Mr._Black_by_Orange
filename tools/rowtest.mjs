// node tools/rowtest.mjs : do the scenes start with their music?  The page's own libopenmpt (the worklet, run here) plays KUSI.IT,
// 32 samples at a time; its row starts are compared with fx/rate.js and the starts in timetable.js.
import fs from 'fs';
import { RATE, HZ, ROW, orderStart } from '../web/fx/rate.js';
import { FX } from '../web/timetable.js';
import { T0 as LAST_T0, W25 } from '../web/fx/fx12.js';
const web = new URL('../web/', import.meta.url), BLOCK = 32, LIMIT = 2;      // ms
const ORDERS = [0, 2, 4, 6, 8, 10, 12, 15, 16, 18, 20, 22, 24];              // the orders the original's sequencer waits for (0x1002f0)
let Processor, where;
globalThis.AudioWorkletProcessor = class { constructor() { this.port = { postMessage: m => { if (m.cmd === 'pos') where = m; if (m.cmd === 'end') where = null; } }; } };
globalThis.registerProcessor = (_, c) => { Processor = c; }; globalThis.sampleRate = RATE; globalThis.currentTime = 0;
await import(new URL('vendor/chiptune3.worklet.js', web)); await new Promise(r => setTimeout(r, 300));
const m = new Processor(), send = (cmd, val) => m.handleMessage_({ data: { cmd, val } }), rows = [], l = new Float32Array(BLOCK), r = new Float32Array(BLOCK);
send('config', { repeatCount: 0, stereoSeparation: 100, interpolationFilter: 1 }); send('play', fs.readFileSync(new URL('kusi.it', web)));
for (let n = 0; ; n++) {
  m.process([], [[l, r]], {}); if (!where) break;
  const last = rows.at(-1); if (!last || last[0] !== where.order || last[1] !== where.row) rows.push([where.order, where.row, n * BLOCK / RATE]);
}
const end = rows.pop()[2];                                                   // the song's end is reported as its start
let bad = 0; const check = (ok, text) => { console.log((ok ? 'ok   ' : 'FAIL ') + text); if (!ok) bad++; };
const table = rows.filter(x => x[0] < 24), far = table.reduce((w, [o, row, t], i) => o * 64 + row === i ? Math.max(w, Math.abs(orderStart(o) + row * ROW - t)) : Infinity, 0) * 1000;
check(table.length === 24 * 64 && far < LIMIT, `rows of orders 0 to 23: ${table.length}, furthest from fx/rate.js ${far.toFixed(2)} ms`);
const late = ORDERS.map((o, i) => (FX[i].t0 - rows.find(x => x[0] === o && x[1] === 0)[2]) * 1000);
check(FX.length === ORDERS.length && late.every(x => x > -LIMIT && x < 1000 / HZ), 'first picture of each scene after its order starts, ms: ' + late.map(x => x.toFixed(1)).join(' '));
check(Math.abs(LAST_T0 + W25 / 65536 - end) * 1000 < LIMIT, `order 25 starts at the module's end, ${end.toFixed(3)} s`);
console.log(bad ? `${bad} check(s) failed` : 'all checks passed'); process.exit(bad ? 1 : 0);
