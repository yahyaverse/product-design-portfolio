// Your name, the leaderboard and feedback. worker.js keeps them for everyone. Where that isn't there, like in a copy of
// the game somewhere else, the buttons stay hidden and you can still play.

const Scores = (() => {
  const KEEP = 'toss-player', find = (id) => document.getElementById(id);
  const buttons = [find('cup'), find('talk')], hello = find('hello'), board = find('board'), feedback = find('feedback');

  // ---- You, as this browser remembers you. sent is the best streak the leaderboard has; known: it has counted you.
  let me = { id: '', name: '', asked: false, best: 0, sent: 0, known: false };
  try { me = { ...me, ...JSON.parse(localStorage.getItem(KEEP)) }; } catch { /* a new player */ }
  if (!me.id) me.id = crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(me)); } catch { /* it just isn't remembered */ } };

  // ---- The server.
  let online = false, latest = { top: [], place: null };
  async function ask(what, body) {
    const got = await fetch('api/' + what, body && { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!got.ok || !(got.headers.get('Content-Type') || '').includes('json')) throw new Error(what);
    return got.json();
  }
  async function save() {
    if (!online) return;
    latest = await ask('player', { id: me.id, name: me.name, best: me.best });
    me.known = true; me.sent = latest.best; keep();
  }
  const quietly = (p) => p.catch(() => { /* it is tried again after the next streak */ });
  const there = ask('board').then((got) => { latest = { ...latest, ...got }; online = true; }).catch(() => {});

  // ---- Windows. They stay in the part of the screen that a phone's keyboard leaves free.
  const free = window.visualViewport;
  if (free) for (const what of ['resize', 'scroll']) free.addEventListener(what, () => {
    const under = Math.max(0, innerHeight - free.height - free.offsetTop), typing = under > 80 && free.scale < 1.05;
    document.documentElement.style.setProperty('--top', (typing ? free.offsetTop : 0) + 'px'); document.documentElement.style.setProperty('--bottom', (typing ? under : 0) + 'px');
  });
  function shut(window_) { window_.close(); }
  for (const w of [board, feedback]) {
    w.querySelector('.shut').addEventListener('click', () => shut(w));
    w.addEventListener('pointerdown', (e) => { if (e.target === w) shut(w); }); // beside it
  }

  // ---- Your name: asked the first time, and changed from the leaderboard.
  const field = hello.querySelector('textarea'), empty = hello.querySelector('.wrong'), go = hello.querySelector('.go'), without = hello.querySelector('.plain');
  let then = null;
  function askName(after) {
    then = after; go.textContent = after ? 'Done' : 'Play';
    without.hidden = !!after; empty.textContent = after ? 'Write a name first.' : 'Write a name first, or play without one.';
    field.value = me.name; empty.hidden = true; hello.showModal(); fitName(); field.select();
  }
  // A long name is written smaller, so all of it stays on the sticker.
  function fitName() {
    field.style.fontSize = ''; const over = field.scrollWidth / field.clientWidth;
    if (over > 1) field.style.fontSize = Math.floor(parseFloat(getComputedStyle(field).fontSize) / over * .97) + 'px';
  }
  field.addEventListener('input', () => { empty.hidden = true; fitName(); });
  addEventListener('resize', () => { if (hello.open) fitName(); });
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { if (hello.open) fitName(); });
  const named = hello.querySelector('form'), enter = (e) => { if (e.key === 'Enter' ? !e.isComposing : e.inputType === 'insertLineBreak') { e.preventDefault(); named.requestSubmit(); } };
  field.addEventListener('keydown', enter); field.addEventListener('beforeinput', enter);
  named.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = field.value.replace(/\s+/g, ' ').trim();
    if (!name) { empty.hidden = false; field.focus(); return; }
    me.name = name; hello.close();
  });
  without.addEventListener('click', () => hello.close());
  hello.addEventListener('close', () => {
    me.asked = true; keep();
    const saved = me.known ? quietly(save()) : null, after = then; then = null;
    if (after) after(saved);
  });

  // ---- The leaderboard.
  const list = board.querySelector('ol'), none = board.querySelector('.none'), mine = board.querySelector('.mine'), rename = board.querySelector('.plain');
  function row(place, name, best, you) {
    const li = document.createElement('li'), parts = [place, name, best].map((text) => { const s = document.createElement('span'); s.textContent = text; return s; });
    parts[0].className = 'place'; parts[1].className = 'who'; parts[2].className = 'best'; li.append(...parts); li.classList.toggle('you', !!you);
    if (you) li.setAttribute('aria-current', 'true');
    return li;
  }
  function fill() {
    const { top, place } = latest;
    list.replaceChildren(...top.map((p, i) => row(i + 1, p.name, p.best, p.you)));
    none.hidden = top.length > 0;
    // Below the five best, your own line.
    const own = me.name && place && !top.some((p) => p.you) ? row(place, me.name, latest.best, true) : null;
    if (own) { own.classList.add('own'); list.append(own); }
    // Without a name you aren't on the board.
    mine.textContent = `Your best is ${me.best}.`; mine.hidden = !!me.name || !me.best; rename.hidden = !me.name;
  }
  async function openBoard(saved) {
    fill(); if (!board.open) board.showModal();
    // What it shows is from the last time, until the new one is here.
    try { if (saved) await saved; else if (me.known) await save(); else latest = { ...latest, ...await ask('board') }; fill(); } catch { /* the last one stays */ }
  }
  buttons[0].addEventListener('click', () => openBoard());
  rename.addEventListener('click', () => { board.close(); askName(openBoard); });

  // ---- Feedback.
  const talk = feedback.querySelector('form'), words = talk.querySelector('textarea'), wrong = talk.querySelector('.wrong'), send = talk.querySelector('.go'), thanks = feedback.querySelector('.thanks');
  let bye = 0;
  buttons[1].addEventListener('click', () => { clearTimeout(bye); talk.hidden = false; thanks.hidden = true; wrong.hidden = true; feedback.showModal(); words.focus(); });
  talk.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!words.value.trim()) { wrong.textContent = 'Write something first.'; wrong.hidden = false; words.focus(); return; }
    wrong.hidden = true; send.disabled = true;
    try {
      await ask('feedback', { words: words.value, name: me.name });
      words.value = ''; talk.hidden = true; thanks.hidden = false; thanks.focus(); bye = setTimeout(() => feedback.close(), 1800);
    } catch { wrong.textContent = 'That didn’t send. Try again in a minute.'; wrong.hidden = false; }
    send.disabled = false;
  });

  // ---- What the game tells us.
  // Leaving in the middle of a streak still counts it.
  document.addEventListener('visibilitychange', () => { if (document.hidden && me.best > me.sent) quietly(save()); });
  return {
    // The game is on the screen. The first time, it asks for your name.
    begin() { there.then(() => { if (!online) return; for (const b of buttons) b.hidden = false; if (document.fonts) for (const f of ['600 32px "Cal Sans"', '50px "Sedgwick Ave Display"']) document.fonts.load(f).catch(() => {}); if (!me.asked) setTimeout(() => { if (!document.querySelector('dialog[open]')) askName(); }, 700); }); },
    thrown() { if (!me.known) quietly(save()); },
    made(row) { if (row > me.best) { me.best = row; keep(); } },
    missed() { if (me.best > me.sent) quietly(save()); },
  };
})();
