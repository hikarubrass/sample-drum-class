const test = require('node:test');
const assert = require('node:assert/strict');
const Trial = require('../js/trial.js');

const EMPTY = { age: '', week: '', name: '', mail: '', note: '' };

test('4〜6歳はことりクラス、小学1〜3年生はくまクラス', () => {
  const names = Object.keys(Trial.AGES).map((age) => Trial.classOf(age).name);
  assert.deepEqual(names, [...Array(3).fill('ことりクラス'), ...Array(3).fill('くまクラス')]);
  assert.equal(Trial.classOf('4歳').time, '9:30〜10:15');
  assert.equal(Trial.classOf('小学3年生').time, '10:45〜11:30');
  assert.equal(Trial.classOf(''), null);
});

test('見本の内容は、まちがいなしになる', () => {
  assert.deepEqual(Trial.findErrors(Trial.SAMPLE), {});
});

test('全部空のときは、必須の4つだけに言葉を出す', () => {
  assert.deepEqual(Trial.findErrors(EMPTY), {
    age: 'お子さんの年齢か学年を選んでください。',
    week: '行きたい土曜を選んでください。',
    name: 'おうちの人のお名前を入れてください。例）見本 花子',
    mail: 'メールアドレスを入れてください。例）hanako@example.com',
  });
  assert.deepEqual(Object.keys(Trial.findErrors({ ...EMPTY, name: '　 ' })), ['age', 'week', 'name', 'mail']);
});

test('長さ: お名前は50字まで、伝えておきたいことは300字まで', () => {
  const check = (change) => Trial.findErrors({ ...Trial.SAMPLE, ...change });
  assert.deepEqual(check({ name: 'あ'.repeat(50), note: 'あ'.repeat(300) }), {});
  assert.deepEqual(check({ name: '𠮷'.repeat(50) }), {});
  assert.deepEqual(check({ name: 'あ'.repeat(51), note: 'あ'.repeat(301) }), {
    name: 'お名前は50字までで入れてください。',
    note: '300字までで書いてください。今は301字です。',
  });
});

test('メールアドレスの形', () => {
  const ok = (mail) => !Trial.findErrors({ ...Trial.SAMPLE, mail }).mail;
  for (const mail of ['hanako@example.com', ' a.b+c@mail.example.co.jp ']) assert.ok(ok(mail), mail);
  for (const mail of ['hanako@', '@example.com', 'hanako', 'a b@example.com', 'a@example', 'a@example..com', 'a@b@example.com']) {
    assert.ok(!ok(mail), mail);
  }
});
