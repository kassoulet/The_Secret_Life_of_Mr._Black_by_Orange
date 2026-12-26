// check70.mjs ORACLE_DIR [SCENE ...] : the port against the original at its native rate (re/oracle70.py: one call per 70 Hz retrace). Replays the original's own time word, row and
// order of every call and compares the SHA-1 of the picture and of the DAC. Differing calls are listed.
// Scenes 5 and 11 start with variables left over from scenes 2 and 6 (their last time words), which depend on the run: here they are taken from this run's memory at the scene's first call
// (NAME_obj2.bin); KEEPVARS=1 uses the ones in web/assets instead, as the player does (left by the 50 MIPS run).
import fs from 'fs'; import crypto from 'crypto';
const TRAIL = [[0x20d5f4, 12], [0x20d600, 12], [0x20d638, 4], [0x20f0b3, 4]];
const VARS = { s05: [(0x1ada + 5122) * 4, [[0x211cf0, 0xa0]]], s06: [5122 * 4, TRAIL], s11: [5122 * 4, TRAIL] };   // offset in the asset, addresses
globalThis.fetch = async u => ({ arrayBuffer: async () => { const b = Buffer.from(fs.readFileSync(new URL('../web/' + u, import.meta.url))), v = VARS[u.slice(7, 10)];
  if (v && !process.env.KEEPVARS) { const o = fs.readFileSync(`${dir}/${u.slice(7, 10)}_obj2.bin`); let q = v[0]; for (const [a, n] of v[1]) { o.copy(b, q, a - 0x200000, a - 0x200000 + n); q += n; } }
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } });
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
