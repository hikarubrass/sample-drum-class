// 1打の波形を、数字で確かめる。たいこらしく聞こえるかは、耳で確かめる
const test = require('node:test');
const assert = require('node:assert/strict');
const DrumSound = require('../js/sound.js');

const RATE = 48000;
const wave = DrumSound.drumHit(RATE);
const peak = (from, to) => wave.slice(from * RATE, to * RATE).reduce((max, v) => Math.max(max, Math.abs(v)), 0);
// from 秒からの0.1秒に、その高さの音がどれだけ入っているか
function strength(hz, from) {
  let re = 0;
  let im = 0;
  for (let i = 0; i < RATE * 0.1; i++) {
    const value = wave[from * RATE + i];
    re += value * Math.cos((2 * Math.PI * hz * i) / RATE);
    im += value * Math.sin((2 * Math.PI * hz * i) / RATE);
  }
  return Math.hypot(re, im);
}

test('こわれた値がなく、いちばん大きい所が1になる', () => {
  assert.ok(wave.every(Number.isFinite));
  assert.ok(Math.abs(peak(0, 0.6) - 1) < 1e-6);
});

test('すぐ立ち上がり、だんだん小さくなって、最後は0で終わる', () => {
  assert.equal(Math.abs(wave[0]), 0);
  assert.equal(Math.abs(wave.at(-1)), 0);
  assert.ok(peak(0, 0.02) > 0.9);
  assert.ok(peak(0.2, 0.25) < 0.5);
  assert.ok(peak(0.5, 0.6) < 0.1);
});

test('響きの中心は、皮のいちばん低い音（130Hz）', () => {
  assert.ok(strength(130, 0.1) > strength(207, 0.1));
  assert.ok(strength(130, 0.1) > 5 * strength(1000, 0.1));
});

test('音が重なっても、割れる大きさ（1）に届かない', () => {
  // にわとり4ひき・ふつうの速さが、いちばん詰まる
  const mix = new Float32Array(RATE * 2);
  for (let i = 0; i < 8; i++) {
    const start = Math.round((i * 60 * RATE) / 88 / 4);
    wave.forEach((value, k) => (mix[start + k] += value * DrumSound.VOLUME));
  }
  assert.ok(mix.every((value) => Math.abs(value) < 0.6));
});
