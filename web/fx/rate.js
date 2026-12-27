// The picture rate: one call of a scene's frame function per vertical retrace of VGA mode 13h (25.175 MHz / (800 x 449) = 70.086 Hz), which is what the original does on a CPU that
// finishes a frame inside one retrace period (every frame function has a single 0x3da wait; re/oracle70.py). All pictures lie on one global grid: picture n = music time n / HZ.
export const HZ = 25175000 / (800 * 449);
// The music: speed 6 at 134 BPM from the first row to the end of order 23. libopenmpt makes a tick a whole number of samples, 895 at 48 kHz (the player's AudioContext has that rate).
export const RATE = 48000, ROW = 6 * Math.floor(RATE * 2.5 / 134) / RATE;
export const orderStart = order => order * 64 * ROW;             // seconds; the original changes scene when the player reaches an order (0x1002f0)
export const rowsIn = w => Math.floor(w / 65536 / ROW + 1e-6);   // whole rows in a time word counted from a scene's start
export const DT = 65536 / HZ;                                    // time word units (65536/s) per picture
export const tick = t => Math.floor(t * HZ + 1e-6);              // number of the picture shown at music time t
export const firstTick = t0 => Math.ceil(t0 * HZ - 1e-6);        // first picture of a scene that starts at t0
export const word = k => Math.round(k * DT);                     // time word of a scene's call k

// Feedback scenes: the picture depends on the calls before it, but the feedback decays, so a jump runs only the last `warm` calls from an empty buffer. `warm` is measured, not assumed:
// re/seekcheck.mjs compares pictures drawn that way with the uninterrupted run; Infinity = replay the scene from its start. State that does not decay (angles, drift) is advanced call by call with skip(k).
// The slow scenes also keep their state every 64 calls (save/load), so that a second jump to the same place, or dragging the slider, is quick.
//   scene = { T0, warm, reset(), call(k) -> 6-bit DAC, skip(k)?, save()?, load(state)? }   returns show(t) -> DAC of the last call, or null before the scene starts
export function replayer({ T0, warm, reset, call, skip, save, load }) {
  const n0 = firstTick(T0), kept = new Map(), EVERY = 64;
  let next = 0, exact = 0, dac = null;                           // state = after `next` calls; it equals the uninterrupted run's from call `exact` on
  const show = t => {
    const k = tick(t) - n0 + 1;                                  // calls made so far at time t
    if (k < next || k > next + warm) {
      let c = -1; for (const j of kept.keys()) if (j < k && j > c && j >= k - warm) c = j;   // nearest kept state (at least one call has to follow: the DAC is not kept)
      dac = null;
      if (c >= 0) { load(kept.get(c)); next = exact = c; }
      else { reset(); for (next = 0; next < k - warm; next++) skip?.(next); exact = next && next + warm; }
    }
    for (; next < k; next++) {
      if (save && next % EVERY === 0 && next && next >= exact && !kept.has(next)) kept.set(next, save());
      dac = call(next);
    }
    return dac;
  };
  show.forget = () => { kept.clear(); reset(); next = exact = 0; dac = null; };   // for the tests: the next jump is a cold one
  return show;
}
// copy a scene's 320x200 picture and 6-bit DAC to the player (black before the first call)
export function put(ctx, scr, dac) {
  ctx.h = 200;
  if (!dac) { ctx.idx.fill(0, 0, 64000); return; }
  ctx.idx.set(scr); for (let i = 0; i < 768; i++) ctx.pal[i] = Math.round(dac[i] * 255 / 63);
}
