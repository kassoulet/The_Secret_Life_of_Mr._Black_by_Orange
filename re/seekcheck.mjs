// seekcheck.mjs [SCENE ...] : the player's path of the feedback scenes (fx02-06, 11, 12) at one call per retrace, without a browser.
//  1. draws every picture of the scene in order (show(t), t = picture centre), ms per picture;
//  2. every picture again as a cold jump (kept states dropped, so that only the last `warm` calls run from an empty buffer) and compares picture + DAC. STEP=n tests every n-th picture only.
import fs from 'fs'; import crypto from 'crypto'; import { FX } from '../web/timetable.js'; import { HZ, firstTick } from '../web/fx/rate.js';
globalThis.fetch = async u => ({ arrayBuffer: async () => { const b = fs.readFileSync(new URL('../web/' + u, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } });
const list = process.argv.slice(2), STEP = +(process.env.STEP || 1); let bad = 0;
const hash = (m, dac) => crypto.createHash('sha1').update(m.scr).update(Uint8Array.from(dac)).digest('hex');
for (const s of list.length ? list : ['02', '03', '04', '05', '06', '11', '12']) {
  const m = await import(`../web/fx/fx${s}.js`), e = FX[+s], n1 = Math.ceil(e.t1 * HZ - 1e-6); await m.init();
  if (firstTick(m.T0) !== e.n0) { console.log(s, 'first picture', firstTick(m.T0), 'timetable', e.n0); bad++; }
  const at = n => (n + 0.5) / HZ, ref = [], ms = [];
  for (let n = e.n0; n < n1; n++) { const a = performance.now(), d = m.show(at(n)); ms.push(performance.now() - a); ref.push(hash(m, d)); }
  let diff = 0, worst = 0, tested = 0; const first = [];
  for (let n = n1 - 1; n >= e.n0; n -= STEP) {
    m.show.forget(); const a = performance.now(), d = m.show(at(n)); worst = Math.max(worst, performance.now() - a); tested++;
    if (hash(m, d) !== ref[n - e.n0]) { diff++; first.push(n - e.n0); }
  }
  // 3. jumps in a scrambled order with the kept states in use, as in the player
  m.show.forget(); let warmDiff = 0; for (let i = 0; i < 60; i++) { const n = e.n0 + (i * 611 + 97) % ref.length; if (hash(m, m.show(at(n))) !== ref[n - e.n0]) warmDiff++; }
  bad += warmDiff; ms.sort((a, b) => a - b); bad += diff;
  console.log(`fx${s}: ${ref.length} pictures (${new Set(ref).size} different), mean ${(ms.reduce((a, b) => a + b) / ms.length).toFixed(2)} ms, 99% ${ms[Math.floor(ms.length * .99)].toFixed(2)} ms; ${tested} cold jumps, ${diff} differ, slowest ${worst.toFixed(0)} ms; 60 jumps with kept states, ${warmDiff} differ`, first.slice(0, 8).join(' '));
}
process.exit(bad ? 1 : 0);
