// 体験の申し込みの見本。入力した内容は、送らず、保存もしない
(() => {
  const form = document.getElementById('trial-form');
  const done = document.getElementById('trial-done');
  const answer = form.querySelector('.ans');
  const FIELDS = ['age', 'week', 'name', 'mail', 'note'];
  const boxes = Object.fromEntries(FIELDS.map((key) => [key, form.querySelector(`[data-field="${key}"]`)]));
  const isChoice = (key) => key === 'age' || key === 'week';

  const read = () => Object.fromEntries(FIELDS.map((key) => [key, form.elements[key].value]));

  function phrase(text) {
    const span = document.createElement('span');
    span.className = 'nb';
    span.textContent = text;
    return span;
  }

  function showClass() {
    const found = Trial.classOf(form.elements.age.value);
    answer.replaceChildren(...(found ? [phrase(`${found.name}です。`), phrase(found.time)] : []));
  }

  function showError(key, text = '') {
    const box = boxes[key];
    const line = box.querySelector('.err');
    // 選ぶ欄はまとまりに、書く欄は欄そのものに付ける
    const target = isChoice(key) ? box : form.elements[key];
    const words = line.querySelector('span');
    box.classList.toggle('bad', Boolean(text));
    line.hidden = !text;
    // 「例）…」は、途中で折れないようにまとめる
    const [main, example] = text.split(/(?=例）)/);
    words.replaceChildren(main ?? '', ...(example ? [phrase(example)] : []));
    if (text) target.setAttribute('aria-invalid', 'true');
    else target.removeAttribute('aria-invalid');
    const help = [target.dataset.help, text && line.id].filter(Boolean).join(' ');
    if (help) target.setAttribute('aria-describedby', help);
    else target.removeAttribute('aria-describedby');
  }

  // 直している欄だけ、その場で確かめ直す。まだ押していない欄には何も言わない
  form.addEventListener('input', (event) => {
    const key = event.target.name;
    if (key === 'age') showClass();
    if (boxes[key].classList.contains('bad')) showError(key, Trial.findErrors(read())[key]);
  });

  // Tab で長い欄に移ると、ブラウザは1行目だけを見せることがある。画面に入る高さなら、欄の下まで見せる
  form.addEventListener('keyup', (event) => {
    const box = event.target;
    if (event.key !== 'Tab' || !box.matches('textarea')) return;
    if (box.offsetHeight < window.innerHeight) box.scrollIntoView({ block: 'nearest' });
  });

  document.getElementById('fill').addEventListener('click', () => {
    for (const key of FIELDS) {
      if (!form.elements[key].value.trim()) form.elements[key].value = Trial.SAMPLE[key];
    }
    showClass();
    const errors = Trial.findErrors(read());
    for (const key of FIELDS) {
      if (boxes[key].classList.contains('bad')) showError(key, errors[key]);
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = read();
    const errors = Trial.findErrors(input);
    for (const key of FIELDS) showError(key, errors[key]);
    const first = FIELDS.find((key) => errors[key]);
    if (first) {
      (isChoice(first) ? boxes[first].querySelector('input') : form.elements[first]).focus();
      return;
    }
    const { name, time } = Trial.classOf(input.age);
    const result = {
      week: input.week,
      name: input.name.trim(),
      mail: input.mail.trim(),
      note: input.note.trim() || 'なし',
    };
    for (const [key, value] of Object.entries(result)) {
      done.querySelector(`[data-out="${key}"]`).textContent = value;
    }
    done.querySelector('[data-out="class"]').replaceChildren(phrase(`${name}　`), phrase(time));
    // 長いアドレスは、@ のあとで折り返す
    const [user, domain] = result.mail.split('@');
    done.querySelector('[data-out="mail"]').replaceChildren(`${user}@`, document.createElement('wbr'), domain);
    form.hidden = true;
    done.hidden = false;
    done.querySelector('h3').focus();
  });

  document.getElementById('again').addEventListener('click', () => {
    form.reset();
    showClass();
    done.querySelectorAll('[data-out]').forEach((out) => (out.textContent = ''));
    done.hidden = true;
    form.hidden = false;
    form.querySelector('input').focus();
  });

  // 「戻る」で開き直したときに、ブラウザが選んだ年齢を残していることがある
  window.addEventListener('pageshow', showClass);
})();
