# The Secret Life of Mr. Black (Orange, 1997) - JS port (dir: markku, after the original file name)

<!-- screenshots -->
<p align="center">
<a href="https://kassoulet.github.io/The_Secret_Life_of_Mr._Black_by_Orange/"><img src="figures/screenshots/1.webp" width="24%" alt="Screenshot 1 of the web port"></a>
<a href="https://kassoulet.github.io/The_Secret_Life_of_Mr._Black_by_Orange/"><img src="figures/screenshots/2.webp" width="24%" alt="Screenshot 2 of the web port"></a>
<a href="https://kassoulet.github.io/The_Secret_Life_of_Mr._Black_by_Orange/"><img src="figures/screenshots/3.webp" width="24%" alt="Screenshot 3 of the web port"></a>
<a href="https://kassoulet.github.io/The_Secret_Life_of_Mr._Black_by_Orange/"><img src="figures/screenshots/4.webp" width="24%" alt="Screenshot 4 of the web port"></a>
</p>

Pictures of the web port. [Play it in the browser](https://kassoulet.github.io/The_Secret_Life_of_Mr._Black_by_Orange/).
<!-- /screenshots -->

Port status: **done: all 13 scenes are ported to JS and 13 of 13 are bit-exact against the Unicorn oracle over the frames the oracle recorded** (the intro, orders 0-1; fx01 eye warp + title cards, orders 2-3, 334 frames; fx02 green rings, orders 4-5, 201 frames incl. DAC; fx03 particle cloud, orders 6-7, 521 frames; fx04 particle ring, orders 8-9, 502 frames; fx05 blob spiral + pi scroller, orders 10-11, 201 frames; fx06 light-trail flowers, orders 12-14, 750 frames; the static picture of order 15, fx07, matching the golden frame; fx08, orders 16-17, 556 frames; fx09 wire-frame room, orders 18-19, 501 frames; fx10 eye zoom, orders 20-21, 501 frames incl. DAC fade; fx11 starburst, orders 22-23, 334 frames incl. the order-24 DAC fade; fx12 blur-dots, orders 24-25, 795 frames incl. DAC). Scenes 0-12 are all wired into the player.** Credits: code Hoplite, music Dune (KUSI.IT), graphics Der Piipo, animation Frank. Own `.git` in this folder; original files (DEMO.EXE, KUSI.IT, PETTERI) untouched.

Files: DEMO.EXE (MZ stub + PMODE/W 1.20 + uncompressed LE image, Watcom C + hand-written asm), KUSI.IT (Impulse Tracker 2.x module, played by Niklas Beisert's **Indoor Music System v0.6**), PETTERI (1.7 MB container of 23 files: RIX3 pictures, raw 320x200 images, shade tables, an animation; no compression).

What works (see `re/NOTES.md`):
- `re/le.py` loads the LE objects with fixups; `re/emucore.py` + `re/vga.py` + `re/harness.py` run the original under Unicorn (DOS/DPMI/VGA mode 13h + unchained, PIT/IRQ0, virtual clock, checkpoints) with the IMS setup screen answered ("quiet" device).
- `re/petteri.py` unpacks PETTERI into `re/assets/` (+ PNG previews).
- `re/golden/` = native-resolution frames captured from the original (`python3 re/harness.py OUT T0 T1 STEP`).
- The demo is sequenced by the IT **order** (scene changes at orders 2,4,6,8,10,12,15,16,18,20,22,24,25), so seek = pick the order/row and render.

Bit-exact vs approximated: the intro effect (`web/fx/intro.js`) is bit-exact (503 frames, 0 pixel / 0 palette differences, `node re/check_intro.mjs`) given the recorded per-frame inputs (`web/assets/intro_frames.json`, taken from the oracle, not derived); its scroll branch never fires in the oracle (negative time word), so the player feeds a positive word to make the picture animate: that animation is unverified against the original. Scenes 8, 9, 10, 12 are bit-exact given the original's own per-frame time word (`re/check_fx08/09/10/12.mjs`); in the player the time word is derived from the music clock (word = (t - scene start) * 65536, start = the moment the music reaches the scene's order); the real frame times are machine dependent. Scene 12 is a blur feedback, replayed from the scene start; its fade row in order 25 is derived from the time (+-1 call). Scene 10's fade is a pure function of the word. Scenes 2 and 5 (`re/check_fx02.mjs`, `re/check_fx05.mjs`, oracle `re/oracle_s04_10.py`) are bit-exact given the original's own time word and row per call; they are feedback effects, in the player called once per retrace (see Picture rate), rows derived from the time (`web/fx/rate.js`). Scenes 1, 3, 4, 6 and 11 (`re/check_cloud.mjs`, oracle `re/oracle_gen.py`, `re/NOTES.md`): scene 1 is a pure function of (word, order, row); 3, 4, 6, 11 are feedback buffers; like scenes 2 and 5 they are bit-exact given the original's own time word (and order/row) per call, and in the player the word is derived from the music clock, one call per retrace (scenes 6 and 11: the original's word counts *down*). Scenes start with their order in the module as libopenmpt plays it; how that agrees with the original's own player on a real PC was not measured. Run: `cd web && python3 -m http.server`; test: `node test-player.mjs`, `node tools/uitest.mjs` (headless Chrome; also checks seek determinism). The golden frames come from an emulation whose timing model is approximate (instruction/port-cost clock, no real-hardware calibration), so *when* inside a scene a frame appears is approximate; the pixels of a frame are produced by the original code. Display: mode 13h 320x200 and the 320x400 intro are shown at 4:3 (pixels are not square); the player needs pause + seek.

## Picture rate

Every frame function of the original has one wait for the vertical retrace (port 0x3da), so on a CPU that finishes a frame inside one retrace period it draws at the refresh rate of VGA mode 13h, **70.086 pictures/s**. The player draws on that grid (`web/fx/rate.js`): picture n shows music time n / 70.086. There is no other rate and no option; a 60 Hz screen shows 60 of the 70.

| scenes | pictures/s until 2026-12-26 (average call spacing of the 50 MIPS emulator run) | now |
|---|---|---|
| intro | 35 | 35, the original's own rate: it waits for two retraces per picture (0x1028f8, 0x10291b); recorded frame times |
| 1, 8, 9, 10 (pure functions of time) | every screen refresh | 70 |
| 2, 5 | 14 | 70 |
| 3, 4, 6 | 36.5, 35, 35 | 70 |
| 11 | 23.3 | 70 |
| 12 | 69.8 | 70 |

- Motion follows the time word, so it keeps its speed. The feedback (scenes 2-6, 11, 12) decays per picture as in the original, so trails are shorter in time than at the old rates.
- **Our choice, scene 5's pi scroller**: the original moves it by `w >> 14` pixels at every call, so its speed depends on the CPU: 5634 pixels over the scene in the 50 MIPS run, 28139 at 70 calls/s. The player keeps the slow speed (5628 pixels, at most 16 pixels away from that run at its 201 calls) and moves in small steps in between; everything else in the scene runs at 70.
- Checked against the original at its native rate: `~/venv/bin/python3 re/oracle70.py DIR` runs the whole demo under Unicorn with a 500 MIPS clock model (70.0 calls/s, no retrace missed), `node re/check70.mjs DIR` replays its calls through the port and compares hashes of picture and DAC: **7273 of 7273 calls identical** (scene 2 978, 3 1002, 4 1003, 5 1002, 6 1503, 11 986, 12 799). Scene 5's scroller is compared in the original's form there. The older references at the slow call times (`re/check_*.mjs`) still pass with 0 differences.
- Not the same as the original: scenes 5 and 11 start with variables that scenes 2 and 6 left in memory, which depend on the run. The test takes them from the 70 Hz run; the player starts from those of the 50 MIPS run, which changes the first 14 pictures of scene 5 and the first 40 of scene 11.
- Jumps: the player replays scenes 3, 4 and 12 from their start and the others over their last 120 (2, 5), 700 (6) or 400 (11) calls. `STEP=5 node re/seekcheck.mjs`: every fifth picture reached by a cold jump and 60 scrambled jumps per scene equal the uninterrupted run, 0 differ (the pictures in between were not tried).
- Cost in headless Firefox (load average 13): 1.1 to 3.6 ms per picture on average by scene, 99 % within 11 ms (14.3 ms available); the slowest cold jump to a scene's end took 1.4 s (scene 6).
- Not checked: real hardware, Chrome, a 70 Hz or faster screen, the sound (never listened to).

## Music and picture

libopenmpt goes to the next row when it is sent to a time, so after a jump the music was ahead of the picture by up to a row, and the player only corrected more than 250 ms. Now the picture's time comes from the audio clock without its steps (`web/playclock.js`), and the module starts at the picture's time to the sample (`setPosAt`, added to `web/vendor/chiptune3.worklet.js`).

| music minus picture, ms (Firefox, 48 kHz, 2026-12-27) | before | now |
|---|---|---|
| played from the start | -189.3 | +1.0 |
| after 9 jumps | +16.9 to +212.7 | +0.3 to +3.7 |
| after a pause | +209.5 | +0.3 |
| after 20 s of playing | +31.0 | +2.5 |

Measured with `node tools/musictest.mjs` (headless, muted): the samples the player really puts out are recorded in the page, found again in an uninterrupted rendering of the module, and compared with the picture's time at every refresh; one run each. It fails on the old player (`WEB=DIR` serves another copy). The pictures at the 9 jump times are the same as before (`--pictures`). Not checked: the delay of the sound card and the screen, 44.1 kHz, Chrome, the sound by ear.

**Scene starts were late until 2026-12-27.** They were the clock times at which the emulated run changed scene, but in that run the music starts 0.08 s after the clock's zero, and a slow CPU model added loading time. So each scene came 50 to 160 ms after its music (order 6 was the worst), and the rows inside scenes 1, 2, 4, 5 and 11 were counted at 9 a second instead of 8.94. The original changes scene when the music reaches an order (0x1002f0). Now the starts, the rows, the fades of scenes 10 and 12 and the intro's offset come from the module's own rows (`web/fx/rate.js`), and the first picture of each scene is 0 to 13 ms after its order. `node tools/rowtest.mjs` compares 1536 rows with the page's libopenmpt: 0.63 ms at most. The drawing code is unchanged (`re/check70.mjs` again 7273 of 7273). Scenes 2 to 6, 11 and 12 show 1 to 25 pictures more than the reference run has calls (25 in scene 2, 18 in scene 11); those pictures are not compared. The AudioContext is made with 48 kHz, because libopenmpt's tempo depends on the rate (0.06 s at the end at 44.1 kHz). The module's last order names a pattern the file does not hold: libopenmpt stops there (181.01 s), the original plays on to 183.3 s; what is left of the sound by then is very quiet (about -58 dB).

New pictures per second in Firefox at 60 refreshes per second: 31.4 (scene 8, from 118 s) before, 32.5 now.

## Write-ups on the site

The write-ups are published as HTML next to the player (`web/writeups/`, generated from `WRITEUP-*.md` and the referenced `figures/`; needs pandoc). After editing a write-up, regenerate with:

```
../tools/mkwriteups.sh . web    # shared script: demoports/tools/mkwriteups.sh REPO_DIR PUBLISH_SUBDIR
```
