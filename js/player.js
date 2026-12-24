// 鳴らす・とめる。音と見た目を、同じ1つの時計で進める
//   音あり … 音を予約した側の時計
//   音なし … ふつうの時計（now）。見た目の作り方は音ありと同じ
const Player = (() => {
  function create({ rhythm, sound, now, lead, requestFrame, cancelFrame, onState, onShow, onEnd }) {
    let run = null;

    function finish() {
      if (!run) return false;
      cancelFrame(run.frame);
      run = null;
      onShow({ slot: null, sound: null, resting: false });
      onState(false);
      return true;
    }

    // 途中でとめる。何も鳴っていなければ、何もしない
    function stop() {
      sound.silence();
      return finish();
    }

    function follow(mine, score, clock) {
      const tick = () => {
        if (run !== mine) return;
        const time = clock();
        if (time >= score.length) {
          // 最後の1打の響きは残したいので、音は消さない
          finish();
          onEnd();
          return;
        }
        onShow(rhythm.stateAt(score, time));
        mine.frame = requestFrame(tick);
      };
      tick();
    }

    async function start(row, tempo, withSound) {
      stop();
      const mine = { frame: 0 };
      run = mine;
      onState(true);
      const score = rhythm.buildScore(row, tempo);
      if (withSound) {
        const ready = await sound.open();
        // 準備を待つあいだに、とめた・押し直した
        if (run !== mine) return;
        if (ready) {
          follow(mine, score, sound.play(score));
          return;
        }
      }
      const startAt = now() + lead;
      follow(mine, score, () => now() - startAt);
    }

    return { start, stop, isPlaying: () => run !== null };
  }

  return { create };
})();

if (typeof module !== 'undefined') module.exports = Player;
