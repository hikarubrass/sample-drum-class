// たいこの音。音のファイルは使わず、1打の波形を計算で作り、決めた時刻に並べて鳴らす
const DrumSound = (() => {
  const VOLUME = 0.3; // 大きな音にしない（1 が出せるいちばん大きな音）
  const LEAD = 0.08; // 最初の音を予約するまでの余裕（秒）
  const FADE = 0.015; // とめるときに、プツッと鳴らないように下げる長さ（秒）
  const WAIT = 1000; // 音の準備を待つ長さ（ミリ秒）

  // 1打の波形。皮のふるえ（低い音と、その上の3つの音）に、ばちが当たる短い雑音を足す
  function drumHit(sampleRate) {
    const length = Math.round(sampleRate * 0.6);
    const base = 130; // 皮のいちばん低い音（Hz）
    const bend = 0.6; // 当たった直後だけ、皮が張って音が高くなる割合
    const bendTime = 0.02;
    // 丸い皮のふるえ方の比。上の音ほど小さく、早く消える
    const modes = [
      { ratio: 1, level: 1, decay: 0.16 },
      { ratio: 1.59, level: 0.5, decay: 0.09 },
      { ratio: 2.14, level: 0.32, decay: 0.06 },
      { ratio: 2.65, level: 0.2, decay: 0.04 },
    ];
    const wave = new Float32Array(length);
    let seed = 1;
    let click = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const turns = base * (t + bend * bendTime * (1 - Math.exp(-t / bendTime)));
      let value = 0;
      for (const { ratio, level, decay } of modes) {
        value += level * Math.exp(-t / decay) * Math.sin(2 * Math.PI * ratio * turns);
      }
      // いつも同じ雑音になるように、乱数も計算で作る
      seed = (seed * 16807) % 2147483647;
      click += ((seed / 2147483647) * 2 - 1 - click) * 0.35;
      value += 1.2 * click * Math.exp(-t / 0.006);
      // 強い所を丸めると倍の高さの音が足され、低い音の出ない小さなスピーカーでも聞こえやすい
      const edges = Math.min(1, t / 0.001) * Math.min(1, (length - 1 - i) / (sampleRate * 0.05));
      wave[i] = Math.tanh(1.6 * value) * edges;
    }
    const peak = wave.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
    return wave.map((value) => value / peak);
  }

  // onBreak は、電話などで音が外から止められたときに呼ぶ
  function create(AudioContextClass, onBreak = () => {}) {
    let context = null;
    let hitBuffer = null;
    let current = null;
    let sleeping = false;

    // ボタンを押したときに呼ぶ。鳴らせるなら true
    async function open() {
      if (!AudioContextClass) return false;
      try {
        if (!context) {
          context = new AudioContextClass();
          const wave = drumHit(context.sampleRate);
          hitBuffer = context.createBuffer(1, wave.length, context.sampleRate);
          hitBuffer.getChannelData(0).set(wave);
          context.addEventListener('statechange', () => {
            if (context.state !== 'running' && current) onBreak();
          });
        }
        // 休ませた直後は、state がまだ running のことがある
        if (sleeping || context.state !== 'running') {
          sleeping = false;
          await Promise.race([context.resume(), new Promise((done) => setTimeout(done, WAIT))]);
        }
        return context.state === 'running';
      } catch {
        return false;
      }
    }

    // 前の音を消し、まだ鳴っていない予約もやめる
    function silence() {
      if (!current) return;
      const { bus, sources } = current;
      current = null;
      const now = context.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(VOLUME, now);
      bus.gain.linearRampToValueAtTime(0, now + FADE);
      for (const source of sources) source.stop(now + FADE);
      setTimeout(() => bus.disconnect(), 100);
    }

    // 全部の音を先に予約する。返すのは「今、耳に届いているのは始まりから何秒か」を答える時計
    function play(score) {
      silence();
      const bus = context.createGain();
      bus.gain.value = VOLUME;
      bus.connect(context.destination);
      const startAt = context.currentTime + LEAD;
      const sources = score.hits.map(({ time, level }) => {
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = hitBuffer;
        gain.gain.value = level;
        source.connect(gain).connect(bus);
        source.start(startAt + time);
        return source;
      });
      current = { bus, sources };
      // 無線のイヤホンなどは、音が遅れて届く。その分だけ見た目も待たせる
      return () => context.currentTime - (context.outputLatency || context.baseLatency || 0) - startAt;
    }

    // 使わないあいだは、音の出口も休ませる
    function sleep() {
      silence();
      if (!context || sleeping) return;
      sleeping = true;
      context.suspend().catch(() => {});
    }

    return { open, play, silence, sleep };
  }

  return { VOLUME, LEAD, drumHit, create };
})();

if (typeof module !== 'undefined') module.exports = DrumSound;
