// 鳴らす・とめるの順番を、にせの時計とにせの音で確かめる
const test = require('node:test');
const assert = require('node:assert/strict');
const Rhythm = require('../js/rhythm.js');
const Player = require('../js/player.js');

function setup({ ready = true } = {}) {
  const log = { shown: [], ended: 0, playing: false, live: 0, plays: 0, most: 0 };
  let time = 100;
  let frames = new Map();
  let id = 0;
  let live = false;
  const sound = {
    open: async () => ready,
    play() {
      this.silence();
      live = true;
      log.plays++;
      const startAt = time + 0.08;
      return () => time - startAt;
    },
    silence: () => (live = false),
  };
  const player = Player.create({
    rhythm: Rhythm,
    sound,
    now: () => time,
    lead: 0.08,
    requestFrame: (callback) => (frames.set(++id, callback), id),
    cancelFrame: (key) => frames.delete(key),
    onState: (playing) => (log.playing = playing),
    onShow: (state) => log.shown.push(state),
    onEnd: () => log.ended++,
  });
  const step = (seconds) => {
    time += seconds;
    const ready = [...frames.values()];
    frames = new Map();
    log.most = Math.max(log.most, ready.length);
    ready.forEach((callback) => callback());
  };
  const playFor = (seconds) => {
    for (let t = 0; t < seconds; t += 0.016) step(0.016);
  };
  return { player, log, step, playFor, isLive: () => live, waiting: () => frames.size };
}
const flush = () => new Promise((done) => setImmediate(done));
// 出た印を、変わり目だけの並びにする
const lit = (shown) => shown.map(({ slot, sound }) => (sound === null ? null : `${slot}-${sound}`))
  .filter((value, i, all) => value !== all[i - 1] && value);

test('最後まで鳴ると、18の文字が順番に上がり、言葉を1回出して終わる', async () => {
  const { player, log, playFor } = setup();
  await player.start(Rhythm.START_ROW, 'normal', true);
  playFor(6);
  const round = ['0-0', '0-1', '1-0', '1-1', '1-2', '2-0', '2-1', '2-2', '2-3'];
  assert.deepEqual(lit(log.shown), [...round, ...round]);
  assert.equal(log.ended, 1);
  assert.equal(log.playing, false);
  assert.equal(log.shown.at(-1).slot, null);
});

test('音なしでも、見た目の順番は音ありと同じ', async () => {
  const results = [];
  for (const withSound of [true, false]) {
    const { player, log, playFor } = setup();
    await player.start(['zou', 'neko', 'usagi', 'niwatori'], 'slow', withSound);
    playFor(8);
    assert.equal(log.plays, withSound ? 1 : 0);
    results.push(log.shown);
  }
  assert.deepEqual(results[0], results[1]);
});

test('途中でとめると、音も印もその場で消え、言葉は出ない', async () => {
  const { player, log, playFor, isLive, waiting } = setup();
  await player.start(Rhythm.START_ROW, 'normal', true);
  playFor(1);
  player.stop();
  assert.equal(isLive(), false);
  assert.equal(waiting(), 0);
  assert.equal(log.shown.at(-1).slot, null);
  playFor(8);
  assert.equal(log.ended, 0);
});

test('続けて何度押しても、動くのはいつも1つだけ', async () => {
  const { player, log, playFor } = setup();
  // 音の準備が終わる前に、押す・とめるをくり返す
  for (let i = 0; i < 9; i++) {
    if (player.isPlaying()) player.stop();
    else player.start(Rhythm.START_ROW, 'normal', true);
  }
  await flush();
  assert.equal(log.plays, 1);
  playFor(6);
  assert.equal(log.most, 1);
  assert.equal(log.ended, 1);
});

test('音の準備を待つあいだにとめたら、あとから鳴り出さない', async () => {
  const { player, log } = setup();
  player.start(Rhythm.START_ROW, 'normal', true);
  player.stop();
  await flush();
  assert.equal(log.plays, 0);
  assert.equal(player.isPlaying(), false);
});

test('音を出せない端末でも、見た目は最後まで進む', async () => {
  const { player, log, playFor } = setup({ ready: false });
  await player.start(Rhythm.START_ROW, 'normal', true);
  playFor(6);
  assert.equal(lit(log.shown).length, 18);
  assert.equal(log.ended, 1);
});
