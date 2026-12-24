const test = require('node:test');
const assert = require('node:assert/strict');
const Rhythm = require('../js/rhythm.js');

const near = (actual, expected, gap = 0.001) => assert.ok(Math.abs(actual - expected) <= gap, `${actual} ≒ ${expected}`);
const ROWS = [
  [['neko', 'usagi', 'niwatori', 'kuma'], 9],
  [['zou', 'neko', 'usagi', 'niwatori'], 10],
  [['zou', 'zou', 'zou', 'zou'], 4],
  [['niwatori', 'niwatori', 'niwatori', 'niwatori'], 16],
  [['kuma', 'kuma', 'kuma', 'kuma'], 0],
];

for (const [row, count] of ROWS) {
  test(`1周でたたく数: ${row.join('・')} は ${count}回、2周でその2倍`, () => {
    assert.equal(Rhythm.countHits(row), count);
    assert.equal(Rhythm.buildScore(row, 'normal').hits.length, count * 2);
  });
}

test('はじめのならびは、ねこ・うさぎ・にわとり・ねむるくま', () => {
  assert.deepEqual(Rhythm.START_ROW, ROWS[0][0]);
});

test('速さ: ゆっくりは2周で約7.3秒、ふつうは約5.5秒', () => {
  const slow = Rhythm.buildScore(Rhythm.START_ROW, 'slow');
  const normal = Rhythm.buildScore(Rhythm.START_ROW, 'normal');
  near(slow.beatLength, 0.909);
  near(slow.length, 7.273);
  near(normal.beatLength, 0.682);
  near(normal.length, 5.455);
});

test('1拍を、名前の音の数で等分する', () => {
  const { hits, beatLength } = Rhythm.buildScore(Rhythm.START_ROW, 'normal');
  const inBeat = (beat) => hits.filter(({ time }) => Math.floor(time / beatLength + 1e-6) === beat);
  assert.deepEqual([0, 1, 2, 3, 4].map((beat) => inBeat(beat).length), [2, 3, 4, 0, 2]);
  inBeat(2).forEach(({ time, slot, sound }, i) => {
    near(time, (2 + i / 4) * beatLength, 1e-9);
    assert.deepEqual([slot, sound], [2, i]);
  });
});

test('どの音も、予約した時刻ちょうどに、その文字だけが上がる', () => {
  for (const tempo of ['slow', 'normal']) {
    for (const [row] of ROWS) {
      const score = Rhythm.buildScore(row, tempo);
      for (const { time, slot, sound } of score.hits) {
        assert.deepEqual(Rhythm.stateAt(score, time), { slot, sound, resting: false });
      }
    }
  }
});

test('上がった文字は、次の音の前に戻る。長くても0.18秒', () => {
  for (const [row] of ROWS) {
    const score = Rhythm.buildScore(row, 'normal');
    score.hits.forEach(({ time }, i) => {
      const next = score.hits[i + 1]?.time ?? score.length;
      assert.equal(Rhythm.stateAt(score, next - 0.045).sound, null);
      if (next - time > 0.18) assert.equal(Rhythm.stateAt(score, time + 0.181).sound, null);
    });
  }
});

test('輪は1拍のあいだ付いたまま。お休みの拍は resting になる', () => {
  const score = Rhythm.buildScore(Rhythm.START_ROW, 'normal');
  for (let time = 0; time < score.length; time += 0.01) {
    const beat = Math.floor(time / score.beatLength + 1e-6) % 4;
    const state = Rhythm.stateAt(score, time);
    assert.equal(state.slot, beat);
    assert.equal(state.resting, beat === 3);
  }
});

test('始まる前と終わったあとは、何も光らない', () => {
  const score = Rhythm.buildScore(Rhythm.START_ROW, 'normal');
  for (const time of [-0.01, score.length, score.length + 1]) {
    assert.deepEqual(Rhythm.stateAt(score, time), { slot: null, sound: null, resting: false });
  }
});

test('鳴り始めは小さく、どの音も元の大きさを超えない', () => {
  const { hits } = Rhythm.buildScore(Rhythm.START_ROW, 'normal');
  assert.equal(hits[0].level, 0.6);
  assert.ok(hits.every(({ level }) => level > 0.4 && level <= 1));
});

test('おまかせは、お休みが1つまでで、今とちがうならびになる', () => {
  let row = Rhythm.START_ROW;
  for (let i = 0; i < 2000; i++) {
    const next = Rhythm.randomRow(row);
    assert.equal(next.length, 4);
    assert.ok(next.filter((key) => key === 'kuma').length <= 1);
    assert.notDeepEqual(next, row);
    row = next;
  }
  // くじがいつも同じ目でも、ちがうならびになる
  const usagi = Array(4).fill('usagi');
  assert.notDeepEqual(Rhythm.randomRow(usagi, () => 0.6), usagi);
});
