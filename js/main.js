// リズムの部品の画面。ならび・速さ・音の選択と、鳴っている所の印を受け持つ
(() => {
  const play = document.getElementById('play');
  const slots = [...play.querySelectorAll('.slot')];
  const picks = [...play.querySelectorAll('.pick')];
  const bigButton = play.querySelector('.big');
  const countText = play.querySelector('.count .vh');
  const countDrawn = play.querySelector('.count .g');
  const message = play.querySelector('.msg');
  const rowStatus = document.getElementById('row-status');
  const messages = {
    done: document.getElementById('msg-done'),
    asleep: document.getElementById('msg-asleep'),
  };

  // 描いた文字の置き場所。[文字コード, 横, 縦]。字の見える範囲の中心を、丸の中心に合わせてある
  const LETTERS = {
    ね: ['306d', -13, -4],
    こ: ['3053', -12, -44],
    う: ['3046', 14, -17],
    さ: ['3055', -12, -4],
    ぎ: ['304e', -31, 12],
    に: ['306b', -17, -21],
    わ: ['308f', 10, -4],
    と: ['3068', -28, -6],
    り: ['308a', -2, -9],
  };
  // 描いた数字の、左はしと幅
  const DIGITS = {
    0: [55, 411],
    1: [95, 358],
    2: [44, 427],
    3: [33, 431],
    4: [18, 468],
    5: [29, 439],
    6: [62, 413],
    7: [48, 426],
    8: [44, 431],
    9: [48, 414],
  };
  const DIGIT_LINE = 110;
  const DIGIT_GAP = 42;

  let row = [...Rhythm.START_ROW];
  let selected = 0;

  // ---- 描く ----
  function svg(viewBox, uses, attributes = {}) {
    const make = (name) => document.createElementNS('http://www.w3.org/2000/svg', name);
    const element = make('svg');
    element.setAttribute('viewBox', viewBox);
    element.setAttribute('aria-hidden', 'true');
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    for (const [id, x = 0, y = 0] of uses) {
      const use = make('use');
      use.setAttribute('href', `#${id}`);
      if (x) use.setAttribute('x', x);
      if (y) use.setAttribute('y', y);
      element.append(use);
    }
    return element;
  }

  function drawSound(sound) {
    const letter = document.createElement('i');
    const look = { class: 'g', 'stroke-width': 105 };
    if (sound === 'ぞー') {
      letter.className = 'long';
      letter.append(svg('0 0 1884 1000', [['g305e', -31], ['g30fc', 903]], look));
    } else {
      const [code, x, y] = LETTERS[sound];
      letter.append(svg('0 0 1000 1000', [[`g${code}`, x, y]], look));
    }
    return letter;
  }

  function drawSlot(index) {
    const slot = slots[index];
    const { name, color, sounds } = Rhythm.ANIMALS[row[index]];
    slot.setAttribute('aria-label', `${index + 1}ばんめ ${name} ${sounds.length ? `${sounds.length}つ` : 'おやすみ'}`);
    slot.querySelector('.disc').style.setProperty('--c', `var(--${color})`);
    slot.querySelector('.disc').replaceChildren(svg('0 0 200 200', [[`a-${row[index]}`]]));
    const beats = slot.querySelector('.beats');
    if (sounds.length) {
      beats.replaceChildren(...sounds.map(drawSound));
    } else {
      const rest = document.createElement('span');
      rest.className = 'rest';
      rest.textContent = 'おやすみ';
      beats.replaceChildren(rest);
    }
  }

  function drawCount() {
    const count = Rhythm.countHits(row);
    let x = 0;
    const uses = [...String(count)].map((digit) => {
      const [left, width] = DIGITS[digit];
      const use = [`g3${digit}`, x + DIGIT_LINE / 2 - left];
      x += width + DIGIT_LINE + DIGIT_GAP;
      return use;
    });
    countText.textContent = `1周で${count}回`;
    countDrawn.setAttribute('viewBox', `0 0 ${x} 1000`);
    countDrawn.replaceChildren(...svg('0 0 1 1', uses).childNodes);
  }

  function drawSelection() {
    slots.forEach((slot, i) => slot.setAttribute('aria-pressed', String(i === selected)));
    picks.forEach((pick) => pick.setAttribute('aria-pressed', String(pick.dataset.animal === row[selected])));
  }

  function say(template) {
    message.replaceChildren(...(template ? [template.content.cloneNode(true)] : []));
  }

  // ---- 鳴らす ----
  // 印は毎フレーム、時計から作り直す。前の印の消し忘れが起きない
  function show(state) {
    slots.forEach((slot, i) => {
      const now = i === state.slot;
      slot.classList.toggle('now', now);
      slot.classList.toggle('resting', now && state.resting);
      slot.classList.toggle('up', now && state.sound !== null);
      slot.classList.toggle('first', now && state.sound === 0);
      slot.querySelectorAll('.beats i').forEach((letter, k) => {
        letter.classList.toggle('on', now && k === state.sound);
      });
    });
  }

  const sound = DrumSound.create(window.AudioContext ?? window.webkitAudioContext, () => player.stop());
  const player = Player.create({
    rhythm: Rhythm,
    sound,
    now: () => performance.now() / 1000,
    lead: DrumSound.LEAD,
    requestFrame: (callback) => requestAnimationFrame(callback),
    cancelFrame: (id) => cancelAnimationFrame(id),
    onShow: show,
    onState(playing) {
      play.classList.toggle('playing', playing);
      bigButton.setAttribute('aria-label', playing ? 'とめる' : 'たたいてみる');
    },
    onEnd: () => say(messages.done),
  });

  // 押したときに上の丸が画面の外にあれば、ボタンが隠れない分だけ戻して、丸とボタンを一緒に見せる
  function bringSlotsIntoView() {
    const ring = 14; // 丸のまわりに出る輪の分
    const hidden = ring - slots[0].getBoundingClientRect().top;
    const room = window.innerHeight - bigButton.getBoundingClientRect().bottom - ring;
    const distance = Math.min(hidden, room);
    if (distance > 0) window.scrollBy(0, -distance);
  }

  const chosen = (name) => play.querySelector(`input[name="${name}"]:checked`).value;

  bigButton.addEventListener('click', () => {
    if (player.isPlaying()) {
      player.stop();
      return;
    }
    if (Rhythm.countHits(row) === 0) {
      say(messages.asleep);
      return;
    }
    say(null);
    bringSlotsIntoView();
    player.start(row, chosen('tempo'), chosen('sound') === 'on');
  });

  // ---- 選ぶ ----
  // 鳴っているあいだに何かを変えたら、とめてから、変えたあとの形を見せる
  function change(update) {
    player.stop();
    say(null);
    update();
    drawSelection();
  }

  function setRow(next) {
    next.forEach((animal, i) => {
      if (animal === row[i]) return;
      row[i] = animal;
      drawSlot(i);
      const disc = slots[i].querySelector('.disc');
      disc.classList.remove('pop');
      void disc.offsetWidth; // 続けて入れ替えても、動きを初めから見せる
      disc.classList.add('pop');
    });
    drawCount();
    const names = row.map((animal) => Rhythm.ANIMALS[animal].name).join('、');
    rowStatus.textContent = `${names}。${countText.textContent}`;
  }

  slots.forEach((slot, i) => {
    slot.addEventListener('click', () => change(() => (selected = i)));
  });
  picks.forEach((pick) => {
    pick.addEventListener('click', () => {
      change(() => setRow(row.map((animal, i) => (i === selected ? pick.dataset.animal : animal))));
    });
  });
  play.querySelectorAll('input[type="radio"]').forEach((input) => {
    input.addEventListener('change', () => change(() => {}));
  });
  document.getElementById('shuffle').addEventListener('click', () => {
    change(() => setRow(Rhythm.randomRow(row)));
  });
  document.getElementById('reset').addEventListener('click', () => {
    change(() => {
      selected = 0;
      setRow(Rhythm.START_ROW);
    });
  });

  // 別のタブやアプリに移ったら、とめる。戻っても、押すまで鳴らさない
  function leave() {
    player.stop();
    sound.sleep();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave();
  });
  window.addEventListener('pagehide', leave);

  slots.forEach((slot) => (slot.disabled = false));
})();
