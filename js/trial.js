// 体験の申し込みの計算。クラスの決まりと、入力のまちがいの言葉（tests/trial.test.js で確かめる）
const Trial = (() => {
  const CLASSES = {
    kotori: { name: 'ことりクラス', time: '9:30〜10:15' },
    kuma: { name: 'くまクラス', time: '10:45〜11:30' },
  };
  const AGES = {
    '4歳': 'kotori',
    '5歳': 'kotori',
    '6歳（小学校に上がる前）': 'kotori',
    小学1年生: 'kuma',
    小学2年生: 'kuma',
    小学3年生: 'kuma',
  };
  const NAME_MAX = 50;
  const NOTE_MAX = 300;
  const SAMPLE = {
    age: '5歳',
    week: '1週目',
    name: '見本 花子',
    mail: 'hanako@example.com',
    note: '大きな音が少し苦手です',
  };

  const classOf = (age) => CLASSES[AGES[age]] ?? null;
  // 絵文字や、2つ分で数えられる漢字も1字と数える
  const lengthOf = (text) => [...text].length;

  // 入力 { age, week, name, mail, note } から、まちがいのある欄だけの言葉を返す
  function findErrors(input) {
    const name = input.name.trim();
    const mail = input.mail.trim();
    const noteLength = lengthOf(input.note.trim());
    const errors = {};
    if (!classOf(input.age)) errors.age = 'お子さんの年齢か学年を選んでください。';
    if (!input.week) errors.week = '行きたい土曜を選んでください。';
    if (!name) errors.name = 'おうちの人のお名前を入れてください。例）見本 花子';
    else if (lengthOf(name) > NAME_MAX) errors.name = `お名前は${NAME_MAX}字までで入れてください。`;
    if (!mail) errors.mail = 'メールアドレスを入れてください。例）hanako@example.com';
    else if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(mail)) {
      errors.mail = 'メールアドレスの形を確かめてください。例）hanako@example.com';
    }
    if (noteLength > NOTE_MAX) {
      errors.note = `${NOTE_MAX}字までで書いてください。今は${noteLength}字です。`;
    }
    return errors;
  }

  return { AGES, SAMPLE, classOf, findErrors };
})();

if (typeof module !== 'undefined') module.exports = Trial;
