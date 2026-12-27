// Scene 12 (IT orders 24-25, ~172 s to the end): blur feedback of ~645 dots. Port of the frame function 0x106263 (init 0x1061cd).
// Per call: (1) blur A -> B: per 8 bytes, raw unaligned dword adds with carry across bytes of the 4 neighbours (+-4 bytes... +-0x500 = 4 rows), >>2 & 0x3f3f3f3f, minus (v>>3-ish); swap A/B;
//  (2) DAC = min(63, pal*k>>8), k = 256 (order 25: fade table[row]); (3) 0x1060b2: every point (x, -y) * (0x2000 - min(0x2000, w>>7)) >> 12 + (160, 100), if on screen add a 16x16 sprite (one of 16, cycling) by dword adds (carry) at that pixel; (4) copy A to the screen.
// The buffer is a feedback (A depends on the previous calls); see rate.js for playing and seeking.
import { replayer, put, word, orderStart } from './rate.js';
let D; const u32 = (u, o) => (u[o] | u[o + 1] << 8 | u[o + 2] << 16 | u[o + 3] << 24) | 0;
const w32 = (u, o, v) => { u[o] = v; u[o + 1] = v >> 8; u[o + 2] = v >> 16; u[o + 3] = v >> 24; };
export async function init() {
  const u = new Uint8Array(await (await fetch('assets/s24.bin')).arrayBuffer()), dv = new DataView(u.buffer, u.byteOffset);
  D = { pts: new Int32Array(0x285 * 2).map((_, i) => dv.getInt32(4 * i, true)), spr: u.subarray(5160, 5160 + 0x1500), pal: u.subarray(5160 + 0x1500, 5160 + 0x1500 + 768), fade: new Int32Array(256).map((_, i) => dv.getInt32(5160 + 0x1500 + 768 + 4 * i, true)) };
  reset();
}
let buf, A, B;
export function reset() { buf = new Uint8Array(0x3e800 + 16); A = 0x7d00; B = 0x17700; }
// one call with the time word t, row, order -> returns the DAC (6 bit); the frame is buf[A..A+64000)
export function call(w, row, order) {
  const m = new Int32Array(buf.buffer), a0 = A >> 2, b0 = B >> 2;   // everything is dword aligned (+-4 bytes, +-0x500 bytes = 0x140 dwords)
  for (let i = 0; i < 16000; i++) {
    const s = a0 + i, v = ((m[s - 1] + m[s + 1] + m[s - 0x140] + m[s + 0x140]) >>> 2) & 0x3f3f3f3f, q = (v >>> 2) & 0x3f3f3f3f;
    m[b0 + i] = v - ((q >>> 1) & 0x3f3f3f3f);
  }
  [A, B] = [B, A];
  const k = order === 25 ? D.fade[row] : 0x100, pal = new Uint8Array(768);
  for (let i = 0; i < 768; i++) pal[i] = Math.min(63, (D.pal[i] * k) >>> 8);
  const sc = 0x2000 - Math.min(0x2000, w >> 7); let cnt = w >> 5;
  for (let i = 0; i < 0x285; i++, cnt += 0x40) {
    let x = (Math.imul(D.pts[2 * i], sc) >> 12) + 0xa0, y = (Math.imul(-D.pts[2 * i + 1], sc) >> 12) + 0x64;
    if (x < 0 || y < 0 || x > 0x12f || y > 0xb7) continue;
    let p = A + y * 320 + x, q = ((cnt >> 8) & 15) * 16;
    for (let r = 0; r < 16; r++, p += 320, q += 320) for (let j = 0; j < 16; j += 4) w32(buf, p + j, u32(buf, p + j) + u32(D.spr, q + j));
  }
  return pal;
}
export const frame = out => out.set(buf.subarray(A, A + 64000));
// Player: one call per retrace (rate.js); word 4 at the first call, at clock T0 (order 24); order 25 starts at 181.0133 s of the music (libopenmpt's end: the file has no pattern for
// that order, the original plays empty rows), its rows are 18382 units each (measured on the 50 MIPS oracle).
export const T0 = orderStart(24), W25 = Math.round((181.0133 - T0) * 65536);
const out = new Uint8Array(64000);
export const show = replayer({ T0, warm: Infinity, reset, save: () => ({ buf: buf.slice(), A, B }), load: c => { buf = c.buf.slice(); A = c.A; B = c.B; }, call: k => { const w = 4 + word(k), pal = call(w, Math.min(8, Math.max(0, Math.floor((w - W25) / 18382))), w >= W25 ? 25 : 24); frame(out); return pal; } });
export const render = (t, ctx) => put(ctx, out, show(t));
export { out as scr };
