// リズムの計算。画面にも音にもさわらない（tests/rhythm.test.js で確かめる）
const Rhythm = (() => {
  // sounds は、名前を音で分けたもの。数が、たたく回数になる
  const ANIMALS = {
    zou: { name: 'ぞう', color: 'nasu', sounds: ['ぞー'] },
    neko: { name: 'ねこ', color: 'fuji', sounds: ['ね', 'こ'] },
    usagi: { name: 'うさぎ', color: 'kuri', sounds: ['う', 'さ', 'ぎ'] },
    niwatori: { name: 'にわとり', color: 'fuji', sounds: ['に', 'わ', 'と', 'り'] },
    kuma: { name: 'ねむるくま', color: 'nasu', sounds: [] },
  };
  const START_ROW = ['neko', 'usagi', 'niwatori', 'kuma'];
  const TEMPO = { slow: 66, normal: 88 }; // 1分に打つ拍の数
  const ROUNDS = 2;

  // 文字が上がっている長さ。次の音までに必ず戻す
  const LIT_SHARE = 0.65;
  const LIT_MAX = 0.18;
  // 時刻の引き算で出る、ごく小さな誤差の分
  const TINY = 1e-6;

  const countHits = (row) => row.reduce((sum, key) => sum + ANIMALS[key].sounds.length, 0);

  // 名前の頭を少し強くして、言葉のまとまりが聞こえるようにする。
  // 鳴り始めの2拍は小さくして、急に大きな音を出さない
  function levelOf(beat, sound) {
    const opening = [0.6, 0.8][beat] ?? 1;
    return opening * (sound === 0 ? 1 : 0.8);
  }

  // ならびと速さから、たたく時刻の一覧を作る。時刻は、始まりからの秒
  function buildScore(row, tempo, rounds = ROUNDS) {
    const beatLength = 60 / TEMPO[tempo];
    const beats = Array.from({ length: row.length * rounds }, (_, i) => row[i % row.length]);
    const hits = beats.flatMap((key, beat) => {
      const { sounds } = ANIMALS[key];
      return sounds.map((_, sound) => ({
        time: (beat + sound / sounds.length) * beatLength,
        slot: beat % row.length,
        sound,
        level: levelOf(beat, sound),
      }));
    });
    return { row: [...row], beatLength, length: beats.length * beatLength, hits };
  }

  // 始まりから time 秒のときの見た目。
  // slot は今の丸、sound は上がっている文字（なければ null）、resting はお休みの拍
  function stateAt(score, time) {
    const { row, beatLength, length } = score;
    if (time < 0 || time >= length) return { slot: null, sound: null, resting: false };
    const beat = Math.floor(time / beatLength + TINY);
    const slot = beat % row.length;
    const count = ANIMALS[row[slot]].sounds.length;
    if (count === 0) return { slot, sound: null, resting: true };
    const gap = beatLength / count;
    const sinceBeat = Math.max(0, time - beat * beatLength);
    const sound = Math.min(count - 1, Math.floor(sinceBeat / gap + TINY));
    const lit = sinceBeat - sound * gap < Math.min(gap * LIT_SHARE, LIT_MAX);
    return { slot, sound: lit ? sound : null, resting: false };
  }

  // おまかせ。お休みは1つまで。今と同じならびは出さない
  function randomRow(current, random = Math.random) {
    const pick = (list) => list[Math.floor(random() * list.length)];
    const awake = Object.keys(ANIMALS).filter((key) => ANIMALS[key].sounds.length > 0);
    const row = current.map(() => pick(awake));
    if (random() < 0.5) row[Math.floor(random() * row.length)] = 'kuma';
    if (row.some((key, i) => key !== current[i])) return row;
    row[0] = awake.find((key) => key !== row[0]);
    return row;
  }

  return { ANIMALS, START_ROW, TEMPO, ROUNDS, countHits, buildScore, stateAt, randomRow };
})();

if (typeof module !== 'undefined') module.exports = Rhythm;
