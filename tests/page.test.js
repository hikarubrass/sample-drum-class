// ページの中身の確かめ。つながり・金額・見本だと分かること
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Rhythm = require('../js/rhythm.js');
const Trial = require('../js/trial.js');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const PAGES = { 'index.html': read('index.html'), '404.html': read('404.html') };
const index = PAGES['index.html'];
const idsOf = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);

test('共有用の URL と画像は、公開している場所を指す', () => {
  const site = 'https://hikarubrass.github.io/sample-drum-class/';
  const meta = (name) => index.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)">`))?.[1] ?? '';
  assert.equal(meta('og:url'), site);
  assert.ok(index.includes(`<link rel="canonical" href="${site}">`));
  assert.ok(meta('og:image').startsWith(site));
  assert.ok(fs.existsSync(path.join(root, meta('og:image').slice(site.length))));
  assert.ok(meta('og:title') && meta('og:description'));
  assert.equal(meta('twitter:card'), 'summary_large_image');
});

// リンクの点検は canonical を外して見るので、404 に入っていないことをここで見る
test('404.html: canonical がない', () => {
  assert.doesNotMatch(PAGES['404.html'], /canonical/i);
});

for (const [file, html] of Object.entries(PAGES)) {
  test(`${file}: リンク・絵・説明のつながり先がある`, () => {
    const ids = idsOf(html);
    assert.equal(new Set(ids).size, ids.length, '同じ id がある');
    for (const [, value] of html.replace(/<link rel="canonical"[^>]*>/, '').matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      if (value.startsWith('data:')) continue;
      assert.doesNotMatch(value, /^([a-z]+:|\/)/i, `相対ではない ${value}`);
      const [target, id] = value.split('#');
      assert.ok(!target || fs.existsSync(path.join(root, target)), `ファイルがない ${value}`);
      if (id) assert.ok((target ? idsOf(read(target)) : ids).includes(id), `id がない ${value}`);
    }
    for (const [, value] of html.matchAll(/\s(?:for|aria-describedby)="([^"]+)"/g)) assert.ok(ids.includes(value), value);
  });

  test(`${file}: 見出しは h1 が1つで、段を飛ばさない`, () => {
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    assert.equal(levels[0], 1);
    assert.equal(levels.filter((level) => level === 1).length, 1);
    levels.forEach((level, i) => assert.ok(!i || level <= levels[i - 1] + 1));
  });

  test(`${file}: 見本だと分かり、検索に出ず、外と通信しない`, () => {
    assert.match(html, /<meta name="robots" content="noindex">/);
    assert.match(html, /connect-src 'none'; form-action 'none'/);
    assert.match(html, /<title>[^<]*【制作サンプル】<\/title>/);
    assert.match(html.replace(/<[^>]+>/g, ''), /制作サンプル・架空の教室です/);
    assert.equal(html.includes('href="#made"'), file === 'index.html');
  });
}

test('描いた文字: スクリプトが使う文字も、全部ページに入っている', () => {
  const ids = idsOf(index);
  for (const [, id] of read('js/main.js').matchAll(/'(30[0-9a-f]{2})'/g)) assert.ok(ids.includes(`g${id}`), id);
  for (let digit = 0; digit < 10; digit++) assert.ok(ids.includes(`g3${digit}`));
  for (const key of Object.keys(Rhythm.ANIMALS)) {
    assert.ok(ids.includes(`a-${key}`));
    assert.ok(index.includes(`data-animal="${key}"`));
  }
});

test('45分の中身は、足すと45分になる', () => {
  const minutes = [...index.matchAll(/--m:(\d+)/g)].map((m) => Number(m[1]));
  assert.deepEqual(minutes, [5, 10, 15, 10, 5]);
});

test('はじめの月の金額は、はじめだけ＋毎月', () => {
  const [, first, month] = [...index.matchAll(/class="y">([\d,]+)円/g)].map((m) => Number(m[1].replace(',', '')));
  assert.equal(first + month, 8000);
  assert.ok(index.includes('入った月は合わせて8,000円、次の月からは5,000円'));
});

test('申し込みの選択肢とクラスの時間が、計算の側と同じ', () => {
  const ages = [...index.matchAll(/name="age" value="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ages, Object.keys(Trial.AGES));
  for (const age of ages) assert.ok(index.includes(`class="tm">${Trial.classOf(age).time}<`));
});
