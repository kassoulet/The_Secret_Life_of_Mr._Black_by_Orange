// check70.mjs ORACLE_DIR [SCENE ...] : the port against the original at its native rate (re/oracle70.py: one call per 70 Hz retrace). Replays the original's own time word, row and
// order of every call and compares the SHA-1 of the picture and of the DAC. Differing calls are listed.
import fs from 'fs'; import crypto from 'crypto';
globalThis.fetch = async u => ({ arrayBuffer: async () => { const b = fs.readFileSync(new URL('../web/' + u, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } });
const [dir, ...list] = process.argv.slice(2), all = JSON.parse(fs.readFileSync(dir + '/calls.json')); let bad = 0;
const sha = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 16);
for (const s of list.length ? list : ['02', '03', '04', '05', '06', '11', '12']) {
  const c = all['s' + s], m = await import(`../web/fx/fx${s}.js`); if (!c?.length) { console.log('fx' + s, 'no calls recorded'); bad++; continue; }
  await m.init(); let px = 0, dac = 0; const out = new Uint8Array(64000), first = [];
  c.forEach(([w, row, order, , , hp, hd], k) => {
    const p = s === '02' || s === '05' ? m.call(w | 0, row) : s === '12' ? m.call(w | 0, row, order) : m.call(w | 0, order, row);
    if (s === '12') m.frame(out); else out.set(m.scr);
    const a = sha(out) !== hp, b = sha(Uint8Array.from(p)) !== hd; px += a; dac += b; if ((a || b) && first.length < 8) first.push(k);
  });
  const secs = c.at(-1)[3] - c[0][3]; bad += px + dac;
  console.log(`fx${s}: ${c.length} calls, ${((c.length - 1) / secs).toFixed(2)}/s; pictures differing ${px}, palettes differing ${dac}`, first.length ? 'first: ' + first.join(' ') : '');
}
process.exit(bad ? 1 : 0);
