// node tools/musictest.mjs [URL] [--short] [--pictures] : music against picture (musiclib.mjs says how).
//   URL: a live page instead of web/; WEB=DIR: serve another copy of web/ (e.g. an older version)
//   --short: start, jumps and pause only; --pictures: only print a fingerprint of the paused picture at each jump time
import { fileURLToPath } from 'url';
import { chiptuneRender, musicTest } from './musiclib.mjs';
const web = fileURLToPath(new URL('../web', import.meta.url));
await musicTest({
  web, root: process.env.WEB, canvas: '#c', ready: 'window.markku && markku.ready',
  render: await chiptuneRender(web, 'vendor/chiptune3.worklet.js', { interpolationFilter: 8 }),
  modules: [{ file: 'kusi.it', from: 0, secs: 185 }],
  play: 'markku.play()', pause: 'markku.pause()', jump: t => `markku.seek(${t})`, time: 'markku.cur()',
  playing: "document.querySelector('#pp').textContent === 'Pause'",
  jumps: [5.33, 20.1, 35.7, 50.05, 65.3, 95.6, 121.7, 135.2, 165.3], long: 118,
  end: { near: 180, is: 'markku.cur() === 183.3' },
});
