/* حرف | HARF — منطق التطبيق
   الرئيسية (الألعاب)، السجل، الإعدادات، اللعب الجماعي (يتكلم مع harf-api)، اللعب لحالك ضد «حرّوف»،
   واللعب على ورقة، و«ملفي» (رمز ٨ أرقام + نسخة احتياطية) و«قروب اللعب».
   الألعاب: سباق الحروف (race)، كلمة السر (word)، خمّن بالإيموجي (emoji)، إنسان حيوان (harf). */
(function () {
  'use strict';
  const VERSION = CONFIG.VERSION, API = CONFIG.API, SITE = CONFIG.SITE, MAIL = CONFIG.MAIL;
  const HD = window.HARF_DATA;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- ثوابت ---------- */
  const COLORS = ['#2F6FDB', '#A13D8F', '#F5B62A', '#23854D', '#D4552B', '#0F8B8D', '#6A45C9', '#C2185B', '#7A5230', '#4A5A6A', '#E07A1F', '#3E8E3E'];
  const ALL_CATS = ['اسم', 'حيوان', 'نبات', 'جماد', 'بلاد', 'أكلة', 'مهنة', 'لون', 'فاكهة', 'مدينة', 'شي في البيت', 'شخصية كرتون', 'ماركة', 'رياضة'];
  const DEF = { cats: ['اسم', 'حيوان', 'نبات', 'جماد', 'بلاد'], rounds: 5, time: 90, mode: 'stop', hard: false };
  const ROUNDS = [3, 5, 7, 10], TIMES = [45, 60, 90, 120, 180], EXTRAS = [0, 15, 30, 45, 60];
  const EASY = 'ابتجحخدرزسشصطعفقكلمنهوي', HARD = 'ثذضظغ';
  const LNAME = { 'ا': 'الألف', 'ب': 'الباء', 'ت': 'التاء', 'ث': 'الثاء', 'ج': 'الجيم', 'ح': 'الحاء', 'خ': 'الخاء', 'د': 'الدال', 'ذ': 'الذال', 'ر': 'الراء', 'ز': 'الزاي', 'س': 'السين', 'ش': 'الشين', 'ص': 'الصاد', 'ض': 'الضاد', 'ط': 'الطاء', 'ظ': 'الظاء', 'ع': 'العين', 'غ': 'الغين', 'ف': 'الفاء', 'ق': 'القاف', 'ك': 'الكاف', 'ل': 'اللام', 'م': 'الميم', 'ن': 'النون', 'ه': 'الهاء', 'و': 'الواو', 'ي': 'الياء' };
  const showL = (l) => (l === 'ا' ? 'أ' : l || '');
  /* الألعاب */
  const KIND = {
    race: { name: 'سباق الحروف', short: 'حرف وفئة… والأسرع ياخذ أكثر', isNew: true, rounds: [5, 10, 15], dr: 10, times: [15, 20, 30], dt: 20, reveal: 7000, em: '⚡',
      how: [['🔤', 'كل جولة يطلع حرف وفئة، مثلاً «حيوان بحرف س».'], ['⚡', 'اكتب أول كلمة تجي في بالك: الأول ياخذ ٣، الثاني ٢، والباقي ١.'], ['🤖', 'العب لحالك ضد «حرّوف»، أو مع جماعتك كل واحد من جهازه.']] },
    word: { name: 'كلمة السر', short: 'كلمة من ٤ حروف… عندك ٦ محاولات', isNew: true, rounds: [1, 3, 5], dr: 3, times: [120, 180, 300], dt: 180, reveal: 10000, em: '🧩',
      how: [['🟩', 'أخضر: الحرف صح وفي مكانه.'], ['🟧', 'برتقالي: الحرف موجود بس في مكان ثاني.'], ['⬜', 'رمادي: الحرف مو موجود. كل يوم كلمة جديدة للكل، وتقدر تتدرب أو تتحدى جماعتك على نفس الكلمة.']] },
    emoji: { name: 'خمّن بالإيموجي', short: 'إيموجي تحكي شي… وش هو؟', isNew: true, rounds: [5, 10, 15], dr: 10, times: [20, 30, 45], dt: 30, reveal: 6000, em: '🎭',
      how: [['🦁', 'تطلع إيموجيات تحكي شي: أكلة، مكان، مهنة، قصة أو مثل.'], ['✍️', 'اكتب الحل وجرّب كم مرة تبي. نص الوقت يطلع لك أول حرف.'], ['⚡', 'أول واحد يحلها ياخذ ٣، الثاني ٢، والباقي ١.']] },
    harf: { name: 'إنسان حيوان', short: 'الكلاسيكية: ستوب! وتصحيح بالتصويت', em: '📝',
      how: [['🎡', 'العجلة تختار الحرف، وكل واحد يكتب في الفئات: اسم وحيوان ونبات وجماد وبلاد.'], ['✋', 'أول واحد يكمّل يقول «ستوب!»، والباقين لهم ٥ ثواني.'], ['✅', 'التصحيح بالتصويت: الفريدة ١٠ والمكررة ٥. وتقدرون تلعبونها على ورقة بدون نت.']] }
  };
  const kindOf = (x) => (x && KIND[x.kind] ? x.kind : 'harf');
  const IC = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z"/></svg>',
    group: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c2.6-.5 4.6 1.2 5 4.3"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>'
  };

  /* ---------- التخزين على الجهاز ---------- */
  const S = Object.assign({ name: '', color: 0, theme: 'auto', sound: true, vib: true, games: [], paperN: 0, soloN: 0, active: null, last: null, lastK: {}, soloLast: {}, wd: null, prof: null, grp: null, sg: [], live: [] }, (() => { try { return JSON.parse(localStorage.getItem('harf') || '{}'); } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem('harf', JSON.stringify(S)); } catch (e) {} };

  /* ---------- أدوات الواجهة ---------- */
  let toastT = 0;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
  let sheetOnClose = null;
  function sheet(html, after, onClose) {
    $('#sheet').innerHTML = '<div class="grip"></div>' + html;
    $('#sheetBg').classList.add('on'); $('#sheet').scrollTop = 0;
    sheetOnClose = onClose || null;
    if (after) after($('#sheet'));
  }
  function closeSheet() { $('#sheetBg').classList.remove('on'); const f = sheetOnClose; sheetOnClose = null; if (f) f(); }
  $('#sheetBg').addEventListener('click', (e) => { if (e.target.id === 'sheetBg') closeSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  function confirmSheet(title, text, yes, onYes, danger) {
    sheet('<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><button class="link-btn ' + (danger ? 'danger' : 'primary') + '" id="cfYes">' + esc(yes) + '</button><button class="link-btn" id="cfNo">رجوع</button>', () => {
      $('#cfYes').onclick = () => { closeSheet(); onYes(); }; $('#cfNo').onclick = closeSheet;
    });
  }
  const ink = (c) => (c === 2 ? '#3A2A00' : '#fff');
  function av(name, color, cls, online) {
    const c = COLORS[color % COLORS.length] || COLORS[0];
    const ch = String(name || '؟').trim().charAt(0) || '؟';
    return '<span class="av ' + (cls || '') + '" style="background:' + c + ';color:' + ink(color) + '" aria-hidden="true">' + esc(ch) + (online ? '<i class="on"></i>' : '') + '</span>';
  }
  const fmtDate = (t) => { try { return new Date(t).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return new Date(t).toDateString(); } };
  const fmtTime = (t) => { try { return new Date(t).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
  const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? n + ' ' + few : n + ' ' + many;

  /* «الأسد» = «اسد»، «ة» = «ه»، «ى» = «ي» — نفس السيرفر (data.js)، و«أل» من أصل الكلمة تبقى (ألمانيا) */
  const norm = (s) => HD.norm(s);

  /* ---------- الأصوات والاهتزاز ---------- */
  let AC = null;
  function tone(f, d, type, v, delay) {
    if (!S.sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(v || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.03);
    } catch (e) {}
  }
  const SND = {
    tick: () => tone(880, 0.06, 'square', 0.03),
    spin: () => tone(400 + Math.random() * 500, 0.04, 'triangle', 0.025),
    ding: () => { tone(660, 0.15); tone(990, 0.3, 'sine', 0.08, 0.12); },
    go: () => tone(1180, 0.2, 'triangle', 0.08),
    stop: () => { tone(330, 0.18, 'sawtooth', 0.05); tone(250, 0.25, 'sawtooth', 0.05, 0.14); },
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.07, i * 0.13)),
    pop: () => tone(520, 0.08, 'sine', 0.05),
    ok: () => { tone(784, 0.1, 'triangle', 0.07); tone(1175, 0.22, 'triangle', 0.07, 0.09); },
    no: () => tone(180, 0.22, 'square', 0.035)
  };
  const vib = (p) => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  document.addEventListener('pointerdown', () => { try { if (S.sound && !AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC && AC.state === 'suspended') AC.resume(); } catch (e) {} }, { passive: true });

  /* ---------- التنقل ---------- */
  let current = 'home';
  function show(v) {
    current = v;
    const tab = v === 'game' || v === 'paper' || v === 'solo' ? '' : v;
    $$('.tabs button').forEach((b) => { b.classList.toggle('on', b.dataset.v === tab); b.setAttribute('aria-current', b.dataset.v === tab ? 'page' : 'false'); });
    $$('.view').forEach((s) => s.classList.toggle('on', s.id === 'v-' + v));
    document.body.classList.toggle('ingame', v === 'game' || v === 'paper' || v === 'solo');
    if (v === 'home') { renderHome(); if (Date.now() - lastSync > 30e3) syncMe(); }
    if (v === 'history') renderHistory();
    if (v === 'points') renderPoints();
    if (v === 'settings') renderSettings();
    window.scrollTo(0, 0);
    if (v !== 'game') schedulePoll();
  }
  $$('.tabs button').forEach((b) => (b.onclick = () => show(b.dataset.v)));

  /* ---------- API ---------- */
  async function api(path, body) {
    try {
      const r = await fetch(API + path, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) } : { cache: 'no-store' });
      const j = await r.json().catch(() => ({ error: 'http' }));
      if (!r.ok && !j.error) j.error = 'http';
      return j;
    } catch (e) { return { error: 'net' }; }
  }
  const ERR = {
    net: 'ما فيه اتصال بالإنترنت', notfound: 'ما لقينا لعبة بهالكود، تأكد منه', locked: 'المضيف قفل اللعبة', full: 'اللعبة مليانة (١٠ لاعبين)',
    name: 'اكتب اسمك', wait: 'محاولات كثيرة، انتظر شوي وجرّب', closed: 'خلص وقت الجولة', done: 'خلصت محاولاتك', busy2: 'لحظة…', host: 'هذا للمضيف بس', busy: 'السيرفر مشغول، جرّب بعد شوي', server: 'صار خطأ، جرّب مرة ثانية', http: 'صار خطأ، جرّب مرة ثانية'
  };
  const errText = (e) => ERR[e] || ERR.server;

  /* ---------- السجل على الجهاز ---------- */
  function hist(g) { return S.games.find((x) => !x.paper && x.g === g); }
  function recordState(s) {
    const gm = s.game; let h = hist(gm.id);
    if (!h) { h = { g: gm.id, t: G.t, me: G.me, created: gm.created, synced: !!G.linked }; S.games.unshift(h); G.linked = false; }
    h.name = gm.name; h.settings = gm.settings; h.status = gm.status; h.code = gm.code; h.host = gm.host === s.me; h.round = gm.round; h.rounds = gm.settings.rounds; h.letters = kindOf(gm) === 'harf' ? gm.used : ''; h.kind = kindOf(gm);
    h.players = s.players.filter((p) => p.gone !== 2).map((p) => ({ id: p.id, name: p.name, color: p.color, score: p.score }));
    if (s.results) { h.winners = s.results.winners; h.finished = gm.finished; h.rounds = s.results.rounds; }
    h.updated = Date.now();
    if (gm.status === 'done' && !h.doneSeen) { h.doneSeen = true; setTimeout(() => syncMe(), 1500); }
    if (S.games.length > 300) S.games.length = 300;
    save();
  }

  /* ================= الرئيسية ================= */
  function renderHome() {
    const a = S.active && hist(S.active.g);
    $('#resumeBox').innerHTML = a ? '<button class="big-btn resume" id="btnResume"><span class="bi" style="background:linear-gradient(135deg,#4FC79A,#21875F)">' + IC.play + '</span><span><b>ارجع للعبة</b><small><bdi>#' + a.g + '</bdi> · ' + esc(KIND[kindOf(a)].name) + ' · ' + statusText(a.status) + '</small></span><svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg></button>' : '';
    if (a) $('#btnResume').onclick = () => enterGame(S.active.g, S.active.t, S.active.me);
    renderGames();
    renderGroupBox();
    const lb = $('#linkBox');
    if (lb) {
      const show = !isStandalone() && isIOS() && S.games.length && !S.linkHint;
      lb.innerHTML = show ? '<div class="gl champ"><span class="crown">' + IC.copy + '</span><span style="flex:1"><small>تلعب من المتصفح</small><b style="font-size:15px">اربط ألعابك هنا بتطبيقك</b></span><button class="lvbtn" id="lkGo">اربط</button><button class="icb" id="lkX" aria-label="إخفاء" style="width:34px;height:34px;color:var(--dim);background:var(--soft);border:0">' + IC.x + '</button></div>' : '';
      if (show) { $('#lkGo').onclick = () => restoreSheet('', true); $('#lkX').onclick = () => { S.linkHint = 1; save(); renderHome(); }; }
    }
    const gc = S.grp && (S.grp.champ || []).filter((c) => c.wins > 0)[0];
    if (gc) { $('#champBox').innerHTML = '<div class="gl champ"><span class="crown">' + IC.trophy + '</span><span><small>بطل القروب</small><b>' + esc(gc.name || '') + '</b> <small style="display:inline">· ' + plural(gc.wins, 'فوز واحد', 'فوزين', 'انتصارات', 'انتصار') + '</small></span></div>'; return; }
    // بطل الشهر: أكثر واحد فاز آخر ٣٠ يوم
    const since = Date.now() - 30 * 864e5, wins = {};
    S.games.forEach((x) => { if (x.status === 'done' && (x.finished || x.created) > since) (x.winners || []).forEach((n) => { wins[n] = (wins[n] || 0) + 1; }); });
    const top = Object.keys(wins).sort((p, q) => wins[q] - wins[p])[0];
    $('#champBox').innerHTML = top ? '<div class="gl champ"><span class="crown">' + IC.trophy + '</span><span><small>بطل الشهر</small><b>' + esc(top) + '</b> <small style="display:inline">· ' + plural(wins[top], 'فوز واحد', 'فوزين', 'انتصارات', 'انتصار') + '</small></span></div>' : '';
  }
  function statusText(st) { return { lobby: 'بانتظار اللاعبين', play: 'يلعبون الحين', review: 'وقت التصحيح', score: 'بين الجولات', reveal: 'يلعبون الحين', done: 'انتهت' }[st] || ''; }
  $('#btnJoin').onclick = () => openJoin('');

  /* ---------- إنشاء لعبة ---------- */
  function settingsForm(st, withHead) {
    st = Object.assign({}, DEF, st || {});
    const cats = ALL_CATS.concat(st.cats.filter((c) => !ALL_CATS.includes(c)));
    return (withHead ? '<label class="flabel" for="cgName">اسم اللعبة</label><input class="tin" id="cgName" maxlength="40" placeholder="مثلاً: سهرة الخميس">' +
      '<label class="flabel" for="cgMe">اسمك</label><input class="tin" id="cgMe" maxlength="20" placeholder="اكتب اسمك" value="' + esc(S.name) + '">' +
      '<div class="flabel">لونك</div><div class="colors big" id="cgColor">' + COLORS.map((c, i) => '<button type="button" data-c="' + i + '" style="background:' + c + '" class="' + (i === S.color ? 'on' : '') + '" aria-label="لون ' + (i + 1) + '"></button>').join('') + '</div>' : '') +
      '<div class="flabel">الفئات <span style="font-weight:500">(من ٣ إلى ٨)</span></div><div class="catpick" id="cgCats">' +
      cats.map((c) => '<button type="button" class="' + (st.cats.includes(c) ? 'on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') +
      '<button type="button" id="cgAddCat">+ فئة</button></div>' +
      '<div class="flabel">عدد الجولات</div><div class="seg wide" id="cgRounds">' + ROUNDS.map((n) => '<button type="button" data-v="' + n + '" class="' + (n === st.rounds ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<div class="flabel">وقت الجولة (ثانية)</div><div class="seg wide" id="cgTime">' + TIMES.map((n) => '<button type="button" data-v="' + n + '" class="' + (n === st.time ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<div class="flabel">متى تخلص الجولة؟</div><div class="seg wide" id="cgMode"><button type="button" data-v="stop" class="' + (st.mode === 'stop' ? 'on' : '') + '">ستوب!</button><button type="button" data-v="time" class="' + (st.mode === 'time' ? 'on' : '') + '">لين يخلص الوقت</button></div>' +
      '<p id="cgModeTxt" style="margin:8px 4px 0;font-size:13px"></p>' +
      '<div class="set" style="margin-top:12px"><div><span class="lbl">الحروف الصعبة<small>ث ذ ض ظ غ تطلع في العجلة</small></span><button type="button" class="switch" role="switch" id="cgHard" aria-checked="' + !!st.hard + '" aria-label="الحروف الصعبة"></button></div>' +
      (withHead && S.grp ? '<div><span class="lbl">لعبة القروب<small>تطلع لأفراد «' + esc(S.grp.name) + '» بدون كود، وتنحفظ في سجل القروب</small></span><button type="button" class="switch" role="switch" id="cgGroup" aria-checked="true" aria-label="لعبة القروب"></button></div>' : '') + '</div>';
  }
  function bindSettingsForm(root) {
    const seg = (id) => $$('#' + id + ' button', root).forEach((b) => (b.onclick = () => { $$('#' + id + ' button', root).forEach((x) => x.classList.toggle('on', x === b)); if (id === 'cgMode') modeTxt(); }));
    ['cgRounds', 'cgTime', 'cgMode'].forEach(seg);
    const modeTxt = () => { const m = $('#cgMode .on', root).dataset.v; $('#cgModeTxt', root).textContent = m === 'stop' ? 'أول واحد يكمّل كل الخانات يضغط «ستوب!» والباقين لهم ٥ ثواني.' : 'الكل ياخذ الوقت كامل، أو تخلص الجولة إذا الكل سلّم.'; };
    modeTxt();
    const bindCat = (b) => (b.onclick = () => { const on = $$('#cgCats button.on', root).length; if (!b.classList.contains('on') && on >= 8) { toast('أكثر شي ٨ فئات'); return; } b.classList.toggle('on'); });
    $$('#cgCats button[data-c]', root).forEach(bindCat);
    $('#cgAddCat', root).onclick = () => {
      const name = (prompt('اسم الفئة الجديدة (مثلاً: لاعب كورة)') || '').trim().slice(0, 20);
      if (!name) return;
      const b = document.createElement('button'); b.type = 'button'; b.dataset.c = name; b.textContent = name;
      $('#cgAddCat', root).before(b); bindCat(b); b.click();
    };
    $('#cgHard', root).onclick = (e) => { const b = e.currentTarget; b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); };
    if ($('#cgGroup', root)) $('#cgGroup', root).onclick = (e) => { const b = e.currentTarget; b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); };
    $$('#cgColor button', root).forEach((b) => (b.onclick = () => $$('#cgColor button', root).forEach((x) => x.classList.toggle('on', x === b))));
  }
  function readSettingsForm(root) {
    return {
      cats: $$('#cgCats button.on', root).map((b) => b.dataset.c),
      rounds: +$('#cgRounds .on', root).dataset.v, time: +$('#cgTime .on', root).dataset.v,
      mode: $('#cgMode .on', root).dataset.v, hard: $('#cgHard', root).getAttribute('aria-checked') === 'true'
    };
  }
  /* إعدادات الألعاب السريعة: عدد الجولات والوقت */
  function kindForm(k, st, withHead) {
    const K = KIND[k]; st = Object.assign({ rounds: K.dr, time: K.dt }, st || {});
    return (withHead ? '<label class="flabel" for="cgName">اسم اللعبة</label><input class="tin" id="cgName" maxlength="40" placeholder="مثلاً: تحدي العشاء">' +
      '<label class="flabel" for="cgMe">اسمك</label><input class="tin" id="cgMe" maxlength="20" placeholder="اكتب اسمك" value="' + esc(S.name) + '">' +
      '<div class="flabel">لونك</div><div class="colors big" id="cgColor">' + COLORS.map((c, i) => '<button type="button" data-c="' + i + '" style="background:' + c + '" class="' + (i === S.color ? 'on' : '') + '" aria-label="لون ' + (i + 1) + '"></button>').join('') + '</div>' : '') +
      '<div class="flabel">' + (k === 'word' ? 'عدد الكلمات' : 'عدد الجولات') + '</div><div class="seg wide" id="cgRounds">' + K.rounds.map((n) => '<button type="button" data-v="' + n + '" class="' + (n === st.rounds ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<div class="flabel">' + (k === 'word' ? 'وقت كل كلمة' : 'وقت الجولة (ثانية)') + '</div><div class="seg wide" id="cgTime">' + K.times.map((n) => '<button type="button" data-v="' + n + '" class="' + (n === st.time ? 'on' : '') + '">' + (n >= 120 ? n / 60 + ' دقائق' : n) + '</button>').join('') + '</div>' +
      (withHead && S.grp ? '<div class="set" style="margin-top:12px"><div><span class="lbl">لعبة القروب<small>تطلع لأفراد «' + esc(S.grp.name) + '» بدون كود، وتنحفظ في سجل القروب</small></span><button type="button" class="switch" role="switch" id="cgGroup" aria-checked="true" aria-label="لعبة القروب"></button></div></div>' : '');
  }
  function bindKindForm(root) {
    ['cgRounds', 'cgTime'].forEach((id) => $$('#' + id + ' button', root).forEach((b) => (b.onclick = () => $$('#' + id + ' button', root).forEach((x) => x.classList.toggle('on', x === b)))));
    if ($('#cgGroup', root)) $('#cgGroup', root).onclick = (e) => { const b = e.currentTarget; b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); };
    $$('#cgColor button', root).forEach((b) => (b.onclick = () => $$('#cgColor button', root).forEach((x) => x.classList.toggle('on', x === b))));
  }
  const readKindForm = (root) => ({ rounds: +$('#cgRounds .on', root).dataset.v, time: +$('#cgTime .on', root).dataset.v });
  function openCreate(prefill, kind) {
    kind = KIND[kind] ? kind : 'harf';
    if (kind !== 'harf') {
      sheet('<h2>' + KIND[kind].name + ' · مع جماعتك</h2><p>تاخذ رقم وكود سري من ٦ أرقام، وترسله لجماعتك. كل واحد يلعب من جهازه.</p>' + kindForm(kind, prefill || (S.lastK || {})[kind], true) +
        '<div class="err" id="cgErr"></div><button class="link-btn primary" id="cgGo">أنشئ اللعبة</button>', (root) => {
        bindKindForm(root);
        $('#cgGo').onclick = async (e) => {
          const btn = e.currentTarget, me = $('#cgMe').value.trim(), st = readKindForm(root);
          if (!me) { $('#cgErr').textContent = 'اكتب اسمك'; $('#cgMe').focus(); return; }
          const color = +(($('#cgColor .on') || {}).dataset || {}).c || 0;
          S.name = me; S.color = color; S.lastK = Object.assign({}, S.lastK, { [kind]: st }); save();
          btn.disabled = true; btn.textContent = 'لحظة…';
          await ensureProfile();
          const ptok = S.prof && S.prof.tok, group = !!($('#cgGroup') && $('#cgGroup').getAttribute('aria-checked') === 'true');
          const r = await api('/create', { kind, name: $('#cgName').value.trim() || KIND[kind].name, player: { name: me, color }, settings: st, ptok, group });
          btn.disabled = false; btn.textContent = 'أنشئ اللعبة';
          if (r.error) { $('#cgErr').textContent = errText(r.error); return; }
          closeSheet(); SND.pop();
          G.linked = !!ptok;
          enterGame(r.g, r.t, r.me, r.state);
        };
      });
      return;
    }
    sheet('<h2>إنسان حيوان · لعبة جديدة</h2><p>تاخذ رقم وكود سري من ٦ أرقام، وترسله لجماعتك.</p>' + settingsForm(prefill || S.last, true) +
      '<div class="err" id="cgErr"></div><button class="link-btn primary" id="cgGo">أنشئ اللعبة</button>', (root) => {
      bindSettingsForm(root);
      $('#cgGo').onclick = async (e) => {
        const btn = e.currentTarget, me = $('#cgMe').value.trim(), st = readSettingsForm(root);
        if (!me) { $('#cgErr').textContent = 'اكتب اسمك'; $('#cgMe').focus(); return; }
        if (st.cats.length < 3) { $('#cgErr').textContent = 'اختر ٣ فئات على الأقل'; return; }
        const color = +(($('#cgColor .on') || {}).dataset || {}).c || 0;
        S.name = me; S.color = color; S.last = st; save();
        btn.disabled = true; btn.textContent = 'لحظة…';
        await ensureProfile();
        const ptok = S.prof && S.prof.tok, group = !!($('#cgGroup') && $('#cgGroup').getAttribute('aria-checked') === 'true');
        const r = await api('/create', { name: $('#cgName').value.trim(), player: { name: me, color }, settings: st, ptok, group });
        btn.disabled = false; btn.textContent = 'أنشئ اللعبة';
        if (r.error) { $('#cgErr').textContent = errText(r.error); return; }
        closeSheet(); SND.pop();
        G.linked = !!ptok;
        enterGame(r.g, r.t, r.me, r.state);
      };
    });
  }

  /* ---------- الدخول بالكود ---------- */
  function openJoin(code) {
    sheet('<h2>ادخل لعبة</h2><p>اطلب الكود من اللي أنشأ اللعبة، أو امسح الباركود من جهازه.</p>' +
      '<label class="flabel" for="jnCode">كود اللعبة</label><input class="tin codein" id="jnCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="------" value="' + esc(code || '') + '">' +
      '<div id="jnInfo" style="text-align:center;font-weight:700;margin-top:8px;min-height:24px"></div>' +
      '<label class="flabel" for="jnMe">اسمك</label><input class="tin" id="jnMe" maxlength="20" placeholder="اكتب اسمك" value="' + esc(S.name) + '">' +
      '<div class="flabel">لونك</div><div class="colors big" id="cgColor">' + COLORS.map((c, i) => '<button type="button" data-c="' + i + '" style="background:' + c + '" class="' + (i === S.color ? 'on' : '') + '" aria-label="لون ' + (i + 1) + '"></button>').join('') + '</div>' +
      '<div class="err" id="jnErr"></div><button class="link-btn primary" id="jnGo">ادخل</button>', (root) => {
      $$('#cgColor button', root).forEach((b) => (b.onclick = () => $$('#cgColor button', root).forEach((x) => x.classList.toggle('on', x === b))));
      const inp = $('#jnCode');
      let lastChk = '';
      const check = async () => {
        const c = inp.value.replace(/\D/g, '').slice(0, 6);
        if (inp.value !== c) inp.value = c;
        $('#jnErr').textContent = '';
        if (c.length < 6) { $('#jnInfo').textContent = ''; lastChk = ''; return; }
        if (c === lastChk) return; lastChk = c;
        const r = await api('/join', { code: c, check: 1 });
        if (inp.value !== c) return;
        $('#jnInfo').innerHTML = r.error ? '<span style="color:var(--bad)">' + esc(errText(r.error)) + '</span>' : '<span style="color:var(--good)">✓ ' + esc(r.name) + ' <span class="num">#' + r.g + '</span></span><div style="font-size:13px;color:var(--dim);font-weight:600">' + esc(KIND[kindOf(r)].name) + '</div>';
        const mine = !r.error && hist(r.g);
        if (mine && mine.status !== 'done') { closeSheet(); toast('رجعناك لنفس اللعبة'); enterGame(mine.g, mine.t, mine.me, null, true); }
      };
      inp.addEventListener('input', check);
      if (code) check(); else setTimeout(() => inp.focus(), 250);
      $('#jnGo').onclick = async (e) => {
        const btn = e.currentTarget, c = inp.value.replace(/\D/g, ''), me = $('#jnMe').value.trim();
        if (c.length !== 6) { $('#jnErr').textContent = 'الكود ٦ أرقام'; inp.focus(); return; }
        if (!me) { $('#jnErr').textContent = 'اكتب اسمك'; $('#jnMe').focus(); return; }
        const color = +(($('#cgColor .on') || {}).dataset || {}).c || 0;
        S.name = me; S.color = color; save();
        btn.disabled = true; btn.textContent = 'لحظة…';
        await ensureProfile();
        const ptok = S.prof && S.prof.tok;
        const r = await api('/join', { code: c, player: { name: me, color }, ptok });
        btn.disabled = false; btn.textContent = 'ادخل';
        if (r.error) { $('#jnErr').textContent = errText(r.error); return; }
        closeSheet(); SND.pop();
        G.linked = !!ptok;
        enterGame(r.g, r.t, r.me, r.state);
      };
    });
  }

  /* ================= اللعبة الجماعية ================= */
  const G = { g: 0, t: '', me: '', s: null, rev: 0, off: 0, pollT: 0, key: '', ans: [], saveT: 0, finalSent: false, failN: 0, revealed: false, cdLast: -1, tickLast: -1, viewCat: null, confetti: 0, spinT: 0 };
  const nowS = () => Date.now() + G.off;
  function enterGame(g, t, me, state, back) {
    if (G.g !== g) Object.assign(G, { g, t, me, s: null, rev: 0, key: '', ans: [], finalSent: false, viewCat: null, confetti: 0, kDone: null });
    S.active = { g, t, me }; save();
    show('game');
    if (state) onState(state);
    else if (G.s && G.s.game.id === g) { G.key = ''; renderGame(); }
    else $('#v-game').innerHTML = '<div class="wait dots" style="margin-top:40vh">جاري الدخول</div>';
    if (back) api('/act', { g, t, a: 'back' }).then((r) => { if (!r.error) onState(r); });
    poll();
  }
  function leaveToHome() { show('home'); }
  async function poll() {
    clearTimeout(G.pollT);
    if (!G.g) return;
    const j = await api('/state?g=' + G.g + '&t=' + encodeURIComponent(G.t) + '&rev=' + (G.s ? G.rev : 0));
    if (j.error === 'net' || j.error === 'server' || j.error === 'http') { G.failN++; $('#net').hidden = G.failN < 3 || current !== 'game'; }
    else { G.failN = 0; $('#net').hidden = true; }
    if (j.kicked) return kicked();
    if (j.error === 'auth') return lost();
    if (j.now) G.off = j.now - Date.now();
    if (!j.error && !j.same) onState(j);
    schedulePoll();
  }
  function schedulePoll(ms) {
    clearTimeout(G.pollT);
    if (!G.g || !S.active || S.active.g !== G.g) return;
    const st = G.s && G.s.game.status;
    if (st === 'done') return;
    const d = ms != null ? ms : current !== 'game' ? 5000 : document.hidden ? 8000 : st === 'play' || st === 'reveal' ? 900 : 1100;
    G.pollT = setTimeout(poll, d);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && G.g && S.active) poll(); });
  function kicked() {
    clearTimeout(G.pollT); const h = hist(G.g); if (h) { h.status = 'done'; h.kicked = true; }
    S.active = null; save();
    $('#v-game').innerHTML = '<div class="panel" style="margin-top:30vh;text-align:center"><h2>المضيف طلّعك من اللعبة</h2><button class="link-btn primary" id="kOk">رجوع</button></div>';
    $('#kOk').onclick = () => { G.g = 0; show('home'); };
  }
  function lost() {
    clearTimeout(G.pollT); S.active = null; save(); G.g = 0;
    toast('ما قدرنا نوصل لهاللعبة'); show('home');
  }

  function onState(s) {
    if (!s || !s.game) return;
    const prev = G.s;
    G.s = s; G.rev = s.rev; if (s.now) G.off = s.now - Date.now();
    recordState(s);
    if (s.game.status === 'done' && S.active && S.active.g === s.game.id) { S.active = null; save(); }
    // أصوات التحولات
    if (prev && prev.game.status !== s.game.status) {
      if (s.game.status === 'review') { SND.stop(); vib(120); }
      if (s.game.status === 'play' && kindOf(s.game) !== 'harf' && prev.game.status === 'lobby') SND.go();
      if (s.game.status === 'done') SND.win();
    }
    if (prev && !prev.game.stop_at && s.game.stop_at && s.game.stop_by !== s.me) { SND.stop(); vib([80, 60, 80]); }
    if (current === 'game') renderGame();
    else if (current === 'home') renderHome();
  }

  const meP = () => G.s.players.find((p) => p.id === G.s.me) || {};
  const isHost = () => G.s && G.s.game.host === G.s.me;
  const activePlayers = () => G.s.players.filter((p) => !p.gone);
  const pById = (id) => G.s.players.find((p) => p.id === id) || { name: '؟', color: 9 };

  function renderGame() {
    const s = G.s; if (!s) return;
    const gm = s.game;
    if (s.left) return rLeft();
    if (kindOf(gm) !== 'harf') {
      const key = kKey(gm), full = key !== G.key; G.key = key;
      if (gm.status === 'lobby') return rLobby();
      if (gm.status === 'done') return rDone(full);
      return rKind(full);
    }
    let key = gm.status + ':' + gm.round;
    if (gm.status === 'play') key += nowS() < gm.starts_at ? ':spin' : ':write';
    const full = key !== G.key; G.key = key;
    if (gm.status === 'lobby') rLobby();
    else if (gm.status === 'play') { if (nowS() < gm.starts_at) { if (full) rSpin(); } else if (full) rWrite(); else uWrite(); }
    else if (gm.status === 'review') rReview(full);
    else if (gm.status === 'score') rScore();
    else if (gm.status === 'done') rDone(full);
  }
  function gtop(sub, extra) {
    const gm = G.s.game;
    const chip = gm.status === 'lobby' ? (isHost() ? 'أنت المضيف' : 'بانتظار المضيف') : gm.status === 'done' ? 'انتهت' : 'الجولة ' + gm.round + ' من ' + gm.settings.rounds;
    return '<header class="gtop"><div class="gr"><button class="icb" id="gBack" aria-label="رجوع للرئيسية">' + IC.back + '</button>' +
      '<div class="gname"><b>' + esc(gm.name) + '</b><small><bdi>#' + gm.id + '</bdi>' + (kindOf(gm) !== 'harf' && gm.name !== KIND[gm.kind].name ? ' · ' + KIND[gm.kind].name : '') + (sub ? ' · ' + sub : '') + '</small></div>' +
      '<span class="rchip">' + chip + '</span><button class="icb" id="gMenu" aria-label="خيارات">' + IC.more + '</button></div>' + (extra ? '<div class="gx">' + extra + '</div>' : '') + '</header>';
  }
  function bindTop() {
    $('#gBack').onclick = leaveToHome;
    $('#gMenu').onclick = openMenu;
  }
  function openMenu() {
    const gm = G.s.game, host = isHost(), done = gm.status === 'done';
    sheet('<h2>' + esc(gm.name) + ' <span class="num">#' + gm.id + '</span></h2><p>' + (done ? 'اللعبة انتهت وانحفظت في السجل.' : 'الكود: <b class="ltr">' + esc(gm.code || '') + '</b>') + '</p>' +
      (!done ? '<button class="link-btn" id="mShare">' + IC.share + 'شارك رابط الدخول</button>' : '') +
      (host ? '<button class="link-btn" id="mRename">غيّر اسم اللعبة</button>' : '') +
      '<button class="link-btn" id="mMe">غيّر اسمي ولوني</button>' +
      (host && !done ? '<button class="link-btn danger" id="mEnd">إنهاء اللعبة للكل</button>' : '') +
      (!done ? '<button class="link-btn danger" id="mLeave">اطلع من اللعبة</button>' : '') +
      '<button class="link-btn" id="mClose">إغلاق</button>', () => {
      const b = (id, f) => { const el = $('#' + id); if (el) el.onclick = f; };
      b('mShare', () => { closeSheet(); shareJoin(); });
      b('mRename', () => renameSheet());
      b('mMe', () => meSheet());
      b('mEnd', () => confirmSheet('إنهاء اللعبة؟', 'تنتهي للكل وتنحسب النتيجة على الجولات اللي خلصت.', 'إنهاء اللعبة', () => act({ a: 'end' }), true));
      b('mLeave', () => confirmSheet('تطلع من اللعبة؟', host ? 'الإدارة تنتقل لواحد ثاني، وتقدر ترجع بنفس الكود.' : 'تقدر ترجع بنفس الكود.', 'اطلع', async () => {
        await act({ a: 'leave' }); clearTimeout(G.pollT); S.active = null; save(); G.g = 0; show('home');
      }, true));
      b('mClose', closeSheet);
    });
  }
  function renameSheet() {
    sheet('<h2>اسم اللعبة</h2><input class="tin" id="rnName" maxlength="40" value="' + esc(G.s.game.name) + '"><button class="link-btn primary" id="rnGo">حفظ</button>', () => {
      $('#rnGo').onclick = async () => { const n = $('#rnName').value.trim(); if (!n) return; closeSheet(); await act({ a: 'rename', name: n }); };
    });
  }
  function meSheet() {
    const me = meP();
    sheet('<h2>اسمي ولوني</h2><input class="tin" id="meName" maxlength="20" value="' + esc(me.name) + '"><div class="colors big" id="cgColor" style="margin-top:14px">' + COLORS.map((c, i) => '<button type="button" data-c="' + i + '" style="background:' + c + '" class="' + (i === me.color ? 'on' : '') + '"></button>').join('') + '</div><button class="link-btn primary" id="meGo">حفظ</button>', (root) => {
      $$('#cgColor button', root).forEach((b) => (b.onclick = () => $$('#cgColor button', root).forEach((x) => x.classList.toggle('on', x === b))));
      $('#meGo').onclick = async () => {
        const n = $('#meName').value.trim(); if (!n) return;
        const color = +$('#cgColor .on').dataset.c;
        S.name = n; S.color = color; save(); closeSheet();
        await act({ a: 'me', player: { name: n, color } });
      };
    });
  }
  async function act(o) {
    const r = await api('/act', Object.assign({ g: G.g, t: G.t }, o));
    if (r.kicked) { kicked(); return r; }
    if (r.error) { if (r.error !== 'closed') toast(errText(r.error)); return r; }
    onState(r);
    return r;
  }
  const joinURL = () => SITE + '#j=' + (G.s.game.code || '');
  async function shareJoin() {
    const gm = G.s.game, text = 'تعال العب معنا «' + gm.name + '» في حرف 🔤\nالكود: ' + gm.code + '\n' + joinURL();
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('انسخ الرابط والكود'); } catch (e) { toast(joinURL()); }
  }
  function qrSVG(text) {
    try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { return ''; }
  }

  /* ----- غرفة الانتظار ----- */
  function rLobby() {
    const s = G.s, gm = s.game, host = isHost(), st = gm.settings, ps = activePlayers();
    $('#v-game').innerHTML = gtop('كود ' + gm.code) +
      '<div class="gl codebox"><div class="cl"><small>كود اللعبة</small><div class="code">' + esc(gm.code) + '</div><small>امسحوا الباركود أو اكتبوا الكود</small>' +
      '<div class="cbtns"><button id="lbCopy">' + 'نسخ الكود' + '</button><button id="lbShare">شارك الرابط</button></div></div>' +
      '<div class="qr" aria-label="باركود الدخول" role="img">' + qrSVG(joinURL()) + '</div></div>' +
      '<div class="panel"><h2>اللاعبين <span style="color:var(--dim);font-weight:500;font-size:14px">(' + ps.length + ')</span></h2>' +
      '<p class="sub">' + (host ? (kindOf(gm) === 'harf' ? 'اضغط على أي لاعب تعطيه وقت إضافي أو تطلّعه.' : 'اضغط على أي لاعب تطلّعه.') : 'اضغط على اسمك تغيّره.') + '</p>' +
      '<div class="pls">' + ps.map((p) => '<button class="pl" data-p="' + p.id + '">' + av(p.name, p.color, '', p.on) +
        '<span class="pn"><b>' + esc(p.name) + (p.id === s.me ? ' (أنت)' : '') + '</b><small>' + (p.on ? 'متصل' : 'غير متصل') + '</small></span>' +
        (p.extra ? '<span class="pill extra">+' + p.extra + ' ث</span>' : '') + (p.id === gm.host ? '<span class="pill host">المضيف</span>' : '') + '</button>').join('') + '</div></div>' +
      (kindOf(gm) !== 'harf' ? '<div class="panel"><h2>' + esc(KIND[gm.kind].name) + '</h2><ul class="ghow" style="margin-top:8px">' + KIND[gm.kind].how.filter(([e]) => e !== '🤖').map(([e, t]) => '<li><b>' + e + '</b><span>' + t + '</span></li>').join('') + '</ul>' +
        '<div class="chips"><span class="chip">' + st.rounds + (gm.kind === 'word' ? ' كلمات' : ' جولات') + '</span><span class="chip">' + (st.time >= 120 ? st.time / 60 + ' دقائق' : st.time + ' ثانية') + (gm.kind === 'word' ? ' لكل كلمة' : ' لكل جولة') + '</span></div>'
      : '<div class="panel"><h2>الإعدادات</h2><div class="chips">' + st.cats.map((c) => '<span class="chip">' + esc(c) + '</span>').join('') + '</div>' +
      '<div class="chips"><span class="chip">' + st.rounds + ' جولات</span><span class="chip">' + st.time + ' ثانية</span><span class="chip">' + (st.mode === 'stop' ? 'ستوب!' : 'لين يخلص الوقت') + '</span>' + (st.hard ? '<span class="chip">الحروف الصعبة</span>' : '') + '</div>') +
      (host ? '<div class="row2"><button class="link-btn" id="lbEdit">تعديل الإعدادات</button><button class="link-btn" id="lbLock">' + (gm.locked ? 'افتح اللعبة' : 'اقفل اللعبة') + '</button></div>' : '') +
      (gm.locked ? '<p class="sub" style="margin-top:10px">اللعبة مقفولة، ما أحد جديد يقدر يدخل.</p>' : '') + '</div>' +
      (host ? '<div class="stickb"><button class="link-btn primary" id="lbStart"' + (ps.length < 1 ? ' disabled' : '') + '>ابدأ اللعب</button></div>' + (ps.length < 2 ? '<p class="wait">تقدر تبدأ لحالك، بس الحماس مع الجماعة</p>' : '')
        : '<p class="wait"><span class="dots">بانتظار المضيف يبدأ</span></p>');
    bindTop();
    $('#lbCopy').onclick = async () => { try { await navigator.clipboard.writeText(gm.code); toast('انسخ الكود'); } catch (e) { toast(gm.code); } };
    $('#lbShare').onclick = shareJoin;
    $$('.pl').forEach((b) => (b.onclick = () => playerSheet(b.dataset.p)));
    if (host) {
      $('#lbEdit').onclick = () => kindOf(gm) !== 'harf' ? sheet('<h2>إعدادات اللعبة</h2>' + kindForm(gm.kind, st, false) + '<button class="link-btn primary" id="stGo">حفظ</button>', (root) => {
        bindKindForm(root);
        $('#stGo').onclick = async () => { const n = readKindForm(root); S.lastK = Object.assign({}, S.lastK, { [gm.kind]: n }); save(); closeSheet(); await act({ a: 'settings', settings: n }); };
      }) : sheet('<h2>إعدادات اللعبة</h2>' + settingsForm(st, false) + '<button class="link-btn primary" id="stGo">حفظ</button>', (root) => {
        bindSettingsForm(root);
        $('#stGo').onclick = async () => { const n = readSettingsForm(root); if (n.cats.length < 3) { toast('اختر ٣ فئات على الأقل'); return; } S.last = n; save(); closeSheet(); await act({ a: 'settings', settings: n }); };
      });
      $('#lbLock').onclick = () => act({ a: 'lock', v: !gm.locked });
      $('#lbStart').onclick = async (e) => { e.currentTarget.disabled = true; SND.go(); await act({ a: 'start' }); };
    }
  }
  function playerSheet(pid) {
    const p = pById(pid), host = isHost(), mine = pid === G.s.me;
    if (!host && !mine) return;
    if (mine && !host) return meSheet();
    sheet('<div style="display:flex;align-items:center;gap:12px;margin-bottom:6px">' + av(p.name, p.color, 'lg') + '<h2 style="margin:0">' + esc(p.name) + '</h2></div>' +
      (kindOf(G.s.game) === 'harf' ? '<div class="flabel">وقت إضافي (للصغار)</div><div class="seg wide" id="exSeg">' + EXTRAS.map((n) => '<button data-v="' + n + '" class="' + (n === (p.extra || 0) ? 'on' : '') + '">' + (n ? '+' + n : 'بدون') + '</button>').join('') + '</div>' +
      '<p style="margin-top:8px;font-size:13px">ثواني زيادة على وقت الجولة وبعد «ستوب!».</p>' : '') +
      (mine ? '<button class="link-btn" id="psMe">غيّر اسمي ولوني</button>' : '<button class="link-btn danger" id="psKick">طلّعه من اللعبة</button>') +
      '<button class="link-btn" id="psClose">تم</button>', () => {
      $$('#exSeg button').forEach((b) => (b.onclick = async () => { $$('#exSeg button').forEach((x) => x.classList.toggle('on', x === b)); await act({ a: 'extra', player: pid, v: +b.dataset.v }); }));
      if ($('#psKick')) $('#psKick').onclick = () => confirmSheet('تطلّع ' + p.name + '؟', 'ما يقدر يرجع لهاللعبة.', 'طلّعه', () => act({ a: 'kick', player: pid }), true);
      if ($('#psMe')) $('#psMe').onclick = meSheet;
      $('#psClose').onclick = closeSheet;
    });
  }

  /* ----- العجلة ----- */
  function wheelSVG(letter) {
    const L = (EASY + (G.s.game.settings.hard ? HARD : '')).split('');
    const n = L.length, r = 41;
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/><circle cx="50" cy="50" r="34" fill="none" stroke="rgba(255,255,255,.3)" stroke-width=".6" stroke-dasharray="1.5 3"/>' +
      '<g class="ring" id="ring" style="transform-origin:50px 50px">' + L.map((ch, i) => {
        const a = -Math.PI / 2 + 2 * Math.PI * i / n, x = 50 + r * Math.cos(a), y = 50 + r * Math.sin(a) + 2.6;
        return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="middle" font-family="Baloo Bhaijaan 2, sans-serif" font-weight="800" font-size="7.5" fill="#fff" opacity="' + (ch === letter ? 1 : 0.6) + '">' + showL(ch) + '</text>';
      }).join('') + '</g></svg>';
  }
  function rSpin() {
    const gm = G.s.game;
    G.revealed = false; G.cdLast = -1; G.finalSent = false; G.viewCat = null;
    $('#v-game').innerHTML = gtop() + '<div class="spin"><div class="lbl">الجولة ' + gm.round + ' من ' + gm.settings.rounds + '</div>' +
      '<div class="wheel">' + wheelSVG(gm.letter) + '<div class="bigtile" id="bt">؟</div></div>' +
      '<div class="lname" id="ln">&nbsp;</div><div class="cd" id="cd"></div></div>';
    bindTop();
    requestAnimationFrame(() => requestAnimationFrame(() => { const r = $('#ring'); if (r) r.style.transform = 'rotate(' + (1080 + Math.random() * 360) + 'deg)'; }));
    clearInterval(G.spinT);
    const pool = (EASY + (gm.settings.hard ? HARD : '')).split('');
    G.spinT = setInterval(() => {
      const left = gm.starts_at - nowS(), bt = $('#bt');
      if (!bt || G.key.indexOf(':spin') < 0) { clearInterval(G.spinT); return; }
      if (left > 3300) { bt.textContent = showL(pool[Math.floor(Math.random() * pool.length)]); SND.spin(); return; }
      if (!G.revealed) {
        G.revealed = true; bt.textContent = showL(gm.letter); bt.classList.add('pop');
        $('#ln').textContent = 'حرف ' + (LNAME[gm.letter] || ''); SND.ding(); vib(60);
      }
      const n = Math.ceil(left / 1000);
      if (n !== G.cdLast && n >= 1 && n <= 3) { G.cdLast = n; const cd = $('#cd'); cd.textContent = n; cd.classList.remove('go'); void cd.offsetWidth; cd.classList.add('go'); SND.tick(); }
      if (left <= 0) { clearInterval(G.spinT); SND.go(); vib(40); renderGame(); }
    }, 90);
  }

  /* ----- وقت الكتابة ----- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const myDeadline = () => { const gm = G.s.game, base = gm.stop_at ? Math.min(gm.ends_at, gm.stop_at + gm.stop_ms) : gm.ends_at; return base + (meP().extra || 0) * 1000; };
  const ansKey = () => 'harf-ans-' + G.g + '-' + G.s.game.round;
  function rWrite() {
    const s = G.s, gm = s.game, st = gm.settings;
    let local = null; try { local = JSON.parse(sessionStorage.getItem(ansKey()) || 'null'); } catch (e) {}
    const srv = s.mine || [];
    G.ans = st.cats.map((_, i) => (local && local[i]) || srv[i] || '');
    G.finalSent = false; G.tickLast = -1;
    $('#v-game').innerHTML = gtop() +
      '<div class="gl phead"><span class="ptile">' + showL(gm.letter) + '</span><span class="pm"><b>حرف ' + esc(LNAME[gm.letter] || '') + '</b><small>' + (st.mode === 'stop' ? 'كمّل كل الخانات واضغط «ستوب!»' : 'اكتب قبل ما يخلص الوقت') + '</small></span>' +
      '<span class="timer" id="tm"><svg viewBox="0 0 64 64"><circle class="tb" cx="32" cy="32" r="27"/><circle class="tf" id="tmf" cx="32" cy="32" r="27" stroke-dasharray="169.6" stroke-dashoffset="0"/></svg><b id="tmn"></b></span></div>' +
      '<div id="pBan"></div>' +
      '<div class="fields">' + st.cats.map((c, i) => '<div><div class="fld" id="f' + i + '"><div class="fi"><label for="in' + i + '">' + esc(c) + '</label><input id="in' + i + '" data-i="' + i + '" enterkeyhint="next" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="30" placeholder="' + esc(c) + ' بحرف ' + showL(gm.letter) + '…" value="' + esc(G.ans[i]) + '"></div>' +
        '<span class="ok" id="ok' + i + '" hidden>' + IC.check + '</span>' + (SR ? '<button class="mic" type="button" data-i="' + i + '" aria-label="اكتب ' + esc(c) + ' بصوتك">' + IC.mic + '</button>' : '') + '</div><div class="fwarn" id="w' + i + '" hidden></div></div>').join('') + '</div>' +
      '<div class="dones" id="pDones"></div><div class="stickb"><button class="link-btn primary" id="pAct"></button></div>';
    bindTop();
    $$('.fld input').forEach((inp) => {
      inp.addEventListener('input', () => { const i = +inp.dataset.i; G.ans[i] = inp.value; validate(i); queueSave(); actBtn(); });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const nx = $('#in' + (+inp.dataset.i + 1)); if (nx) nx.focus(); else inp.blur(); } });
    });
    $$('.fld .mic').forEach((b) => (b.onclick = () => listen(+b.dataset.i, b)));
    $('#pAct').onclick = onAct;
    st.cats.forEach((_, i) => validate(i));
    uWrite();
    if (!meP().done && nowS() < myDeadline()) { const first = G.ans.findIndex((x) => !x); if (first >= 0 && window.innerWidth > 700) $('#in' + first).focus(); }
  }
  function validate(i) {
    const v = G.ans[i], n = norm(v), L = norm(G.s.game.letter), f = $('#f' + i), w = $('#w' + i), ok = $('#ok' + i);
    if (!f) return;
    const bad = n && n[0] !== L;
    f.classList.toggle('warn', !!bad); ok.hidden = !n || bad;
    w.hidden = !bad; if (bad) w.textContent = '«' + v.trim() + '» ما تبدأ بحرف ' + showL(G.s.game.letter);
  }
  function queueSave() {
    try { sessionStorage.setItem(ansKey(), JSON.stringify(G.ans)); } catch (e) {}
    clearTimeout(G.saveT);
    G.saveT = setTimeout(() => sendAns('save'), 1200);
  }
  async function sendAns(a) {
    clearTimeout(G.saveT);
    if (!G.s || G.s.game.status !== 'play') return;
    const r = await api('/act', { g: G.g, t: G.t, a, round: G.s.game.round, answers: G.ans });
    if (r.error) { if (r.error === 'incomplete') toast('كمّل كل الخانات بكلمات تبدأ بالحرف'); else if (r.error !== 'closed' && a !== 'save') toast(errText(r.error)); return r; }
    if (a !== 'save') onState(r);
    return r;
  }
  function locked() { return meP().done || nowS() >= myDeadline() || G.s.game.status !== 'play'; }
  function actBtn() {
    const b = $('#pAct'); if (!b) return;
    const st = G.s.game.settings, done = meP().done, over = nowS() >= myDeadline();
    if (done) { b.disabled = true; b.textContent = 'سلّمت ✓ بانتظار الباقين'; return; }
    if (over) { b.disabled = true; b.textContent = 'خلص الوقت ⏰ نجمع الإجابات'; return; }
    if (st.mode === 'stop' && !G.s.game.stop_at) {
      const L = norm(G.s.game.letter), full = G.ans.every((x) => { const n = norm(x); return n && n[0] === L; });
      b.disabled = !full; b.textContent = full ? 'ستوب! خلصت' : 'ستوب! (كمّل كل الخانات صح)';
    } else { b.disabled = false; b.textContent = 'خلصت، سلّم إجاباتي'; }
  }
  async function onAct(e) {
    const b = e.currentTarget; b.disabled = true;
    const st = G.s.game.settings;
    if (st.mode === 'stop' && !G.s.game.stop_at) { SND.stop(); vib(100); await sendAns('stop'); }
    else await sendAns('done');
    actBtn();
  }
  function uWrite() {
    const s = G.s, gm = s.game;
    const lock = locked();
    $$('.fld input').forEach((i) => { i.disabled = lock; });
    $$('.fld .mic').forEach((i) => { i.disabled = lock; });
    if (lock) document.activeElement && document.activeElement.blur && document.activeElement.tagName === 'INPUT' && document.activeElement.blur();
    const ban = $('#pBan');
    if (ban) {
      if (gm.stop_at) {
        const who = gm.stop_by === s.me ? 'قلت ستوب!' : esc(pById(gm.stop_by).name) + ' قال ستوب!';
        ban.innerHTML = '<div class="banner stop"><span class="grow">' + who + (gm.stop_by === s.me ? ' الباقين لهم ثواني' : ' سلّم بسرعة') + '</span></div>';
      } else ban.innerHTML = '';
    }
    const ps = activePlayers(), d = $('#pDones');
    if (d) d.innerHTML = '<span>سلّموا:</span>' + ps.map((p) => av(p.name, p.color, 'sm' + (p.done ? ' d' : ''))).join('') + '<span>' + ps.filter((p) => p.done).length + ' من ' + ps.length + '</span>';
    actBtn();
  }
  function listen(i, btn) {
    if (!SR || locked()) return;
    try {
      const r = new SR(); r.lang = 'ar-SA'; r.interimResults = false; r.maxAlternatives = 1;
      btn.classList.add('rec');
      r.onresult = (e) => { const t = (e.results[0][0].transcript || '').trim(); if (!t) return; G.ans[i] = t; const inp = $('#in' + i); if (inp) inp.value = t; validate(i); queueSave(); actBtn(); };
      r.onend = () => btn.classList.remove('rec');
      r.onerror = () => { btn.classList.remove('rec'); toast('ما سمعتك، جرّب مرة ثانية أو اكتبها'); };
      r.start();
    } catch (e) { btn.classList.remove('rec'); }
  }

  /* ----- التصحيح والتصويت ----- */
  const ST_TXT = { uniq: 'فريدة +10', dup: 'مكررة +5', bad: 'حرف غلط', rej: 'مرفوضة', empty: '—' };
  function rReview(full) {
    const s = G.s, gm = s.game, st = gm.settings, host = isHost();
    if (full) G.viewCat = null;
    if (G.lastRcat !== gm.rcat) { G.viewCat = null; G.lastRcat = gm.rcat; }
    const c = G.viewCat != null ? G.viewCat : gm.rcat;
    const ids = Object.keys(s.review || {});
    const order = s.players.filter((p) => ids.includes(p.id));
    const myTotal = (s.roundTotals || {})[s.me] || 0;
    const sy = window.scrollY;
    $('#v-game').innerHTML = gtop() +
      '<div class="gl phead"><span class="ptile sm">' + showL(gm.letter) + '</span><span class="pm"><b>التصحيح</b><small>' + (host ? 'أنت تقلب الفئات، والكل يصوّت' : 'المضيف يقلب الفئات، وأنت صوّت') + '</small></span><span class="pill">مجموعك ' + myTotal + '</span></div>' +
      '<div class="cats">' + st.cats.map((x, i) => '<button data-c="' + i + '" class="' + (i === c ? 'on' : i <= gm.rcat ? 'seen' : '') + '">' + esc(x) + '</button>').join('') + '</div>' +
      '<div class="rtitle">' + esc(st.cats[c]) + ' بحرف ' + showL(gm.letter) + '<small>' + (c === gm.rcat ? 'الإجابة اللي ما يوافقون عليها أكثرهم ما تنحسب' : 'تشوف فئة غير اللي عند المضيف') + '</small></div>' +
      order.map((p) => {
        const e = s.review[p.id][c], mine = p.id === s.me, mv = (s.myVotes || {})[p.id + '|' + c];
        const stCls = e.tie ? 'tie' : e.st, stTxt = e.tie ? 'تعادل، المضيف يحسم' : ST_TXT[e.st];
        return '<div class="ans' + (mine ? ' me' : '') + '"><div class="a1">' + av(p.name, p.color) + '<span class="aw"><small>' + esc(p.name) + (mine ? ' (أنت)' : '') + '</small>' + (e.t ? '<b>' + esc(e.t) + '</b>' : '<b class="none">ما كتب شي</b>') + '</span>' +
          (host && e.t ? '<button class="st ' + stCls + '" data-p="' + p.id + '" data-c="' + c + '">' + stTxt + '</button>' : '<span class="st ' + stCls + '">' + stTxt + '</span>') + '</div>' +
          (e.t ? (mine ? '<div class="votes"><span class="q">رأيهم: ✓ ' + e.acc + ' · ✗ ' + e.rej + '</span></div>'
            : '<div class="votes"><span class="q">تنحسب؟</span><button class="vb yes' + (mv === 1 ? ' on' : '') + '" data-p="' + p.id + '" data-v="1">' + IC.check + e.acc + '</button><button class="vb no' + (mv === 0 ? ' on' : '') + '" data-p="' + p.id + '" data-v="0">' + IC.x + e.rej + '</button></div>') : '') +
          (e.ovr !== null ? '<div class="ovr">قرار المضيف: ' + (e.ovr ? 'تنحسب' : 'ما تنحسب') + '</div>' : '') + '</div>';
      }).join('') +
      (host ? '<div class="stickb">' + (gm.rcat < st.cats.length - 1 ? '<button class="link-btn primary" id="rvNext">الفئة الجاية: ' + esc(st.cats[gm.rcat + 1]) + '</button>' : '<button class="link-btn primary" id="rvNext">اعرض نتيجة الجولة</button>') + '</div>' +
        (gm.rcat < st.cats.length - 1 ? '<button class="txt-btn" id="rvFinish" style="display:block;margin:6px auto 0">خلّص التصحيح واعرض النتيجة</button>' : '') : '<p class="wait"><span class="dots">المضيف يقلب الفئات</span></p>');
    window.scrollTo(0, full ? 0 : sy);
    bindTop();
    $$('.cats button').forEach((b) => (b.onclick = () => { const i = +b.dataset.c; if (host) { G.viewCat = null; act({ a: 'cat', cat: i }); } else { G.viewCat = i; rReview(false); } }));
    $$('.vb').forEach((b) => (b.onclick = () => {
      const pid = b.dataset.p, v = +b.dataset.v, cur = (G.s.myVotes || {})[pid + '|' + c];
      SND.pop(); act({ a: 'vote', player: pid, cat: c, v: cur === v ? null : v });
    }));
    $$('button.st').forEach((b) => (b.onclick = () => decideSheet(b.dataset.p, +b.dataset.c)));
    if ($('#rvNext')) $('#rvNext').onclick = (e) => { e.currentTarget.disabled = true; act({ a: 'next' }); };
    if ($('#rvFinish')) $('#rvFinish').onclick = () => confirmSheet('تخلّص التصحيح؟', 'الفئات الباقية تنحسب مثل ما هي.', 'اعرض النتيجة', () => act({ a: 'next', finish: 1 }));
    const on = $('.cats button.on'); if (on && on.scrollIntoView) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  function decideSheet(pid, c) {
    const e = G.s.review[pid][c], p = pById(pid);
    sheet('<h2>قرار المضيف</h2><p>«' + esc(e.t) + '» من ' + esc(p.name) + ' · ✓ ' + e.acc + ' · ✗ ' + e.rej + '</p>' +
      '<button class="link-btn primary" data-v="1">تنحسب</button><button class="link-btn danger" data-v="0">ما تنحسب</button><button class="link-btn" data-v="-1">خلّها للتصويت</button>', (root) => {
      $$('button[data-v]', root).forEach((b) => (b.onclick = () => { const v = +b.dataset.v; closeSheet(); act({ a: 'decide', player: pid, cat: c, v: v < 0 ? null : v }); }));
    });
  }

  /* ----- نتيجة الجولة ----- */
  function ranking() {
    const ps = G.s.players.filter((p) => p.gone !== 2).slice().sort((a, b) => b.score - a.score);
    let rank = 0, prev = null;
    return ps.map((p, i) => { if (p.score !== prev) { rank = i + 1; prev = p.score; } return Object.assign({ rank }, p); });
  }
  function rScore() {
    const s = G.s, gm = s.game, st = gm.settings, host = isHost(), last = gm.round >= st.rounds;
    const rt = s.roundTotals || {}, rows = ranking();
    $('#v-game').innerHTML = gtop() +
      '<div class="gl phead"><span class="ptile sm">' + showL(gm.letter) + '</span><span class="pm"><b>نتيجة الجولة ' + gm.round + ' من ' + st.rounds + '</b><small>' + (rows[0] && rows[0].score ? esc(rows[0].name) + ' في الصدارة' : 'بداية حماسية') + '</small></span></div>' +
      '<div class="gl tbl"><div class="tr th"><span>#</span><span>اللاعب</span><span style="text-align:center">الجولة</span><span style="text-align:left">المجموع</span></div>' +
      rows.map((p) => '<div class="tr' + (p.rank === 1 && p.score ? ' lead' : '') + '"><span class="rk">' + p.rank + '</span><span class="who">' + av(p.name, p.color, 'sm') + '<b>' + esc(p.name) + '</b></span><span class="plus">+' + (rt[p.id] || 0) + '</span><span class="tot">' + p.score + '</span></div>').join('') + '</div>' +
      (host ? '<div class="stickb"><button class="link-btn primary" id="scNext">' + (last ? 'النتيجة النهائية' : 'الجولة الجاية') + '</button></div>' + (!last ? '<button class="txt-btn" id="scEnd" style="display:block;margin:6px auto 0">إنهاء اللعبة هنا</button>' : '')
        : '<p class="wait"><span class="dots">' + (last ? 'بانتظار المضيف يعرض النتيجة' : 'بانتظار المضيف يبدأ الجولة الجاية') + '</span></p>');
    bindTop();
    if ($('#scNext')) $('#scNext').onclick = (e) => { e.currentTarget.disabled = true; act({ a: 'next' }); };
    if ($('#scEnd')) $('#scEnd').onclick = () => confirmSheet('إنهاء اللعبة؟', 'النتيجة تنحسب على ' + gm.round + ' جولات.', 'إنهاء اللعبة', () => act({ a: 'end' }), true);
  }

  /* ----- نهاية اللعبة ----- */
  function podiumHTML(rows) {
    const p = (r, cls) => r ? '<div class="pod ' + cls + '">' + (cls === 'p1' ? '<span class="crown">' + IC.crown + '</span>' : '') + av(r.name, r.color, cls === 'p1' ? 'lg' : '') + '<span class="pnm">' + esc(r.name) + '</span><span class="pts">' + r.score + '</span><span class="blk">' + r.rank + '</span></div>' : '<div></div>';
    return '<div class="podium">' + p(rows[1], 'p2') + p(rows[0], 'p1') + p(rows[2], 'p3') + '</div>';
  }
  /* عنوان الجولة في الجدول: الحرف، أو الإيموجي، أو كلمة السر */
  function rLabel(kind, letter) {
    const a = String(letter || '').split('|');
    if (kind === 'race') return showL(a[0]);
    if (kind === 'emoji') return '<span style="font-size:15px;font-family:var(--ui)">' + esc(a[0]) + '</span>';
    if (kind === 'word') return '<span style="font-size:14px">' + esc(a[0]) + '</span>';
    return showL(letter);
  }
  function roundsGrid(rounds, players, kind) {
    if (!rounds || !rounds.length) return '';
    return '<div class="gl rgrid" style="padding:4px 10px"><table><tr><th>اللاعب</th>' + rounds.map((r) => '<th class="lt">' + rLabel(kind, r.letter) + '</th>').join('') + '<th>المجموع</th></tr>' +
      players.map((p) => '<tr><td>' + esc(p.name) + '</td>' + rounds.map((r) => '<td>' + ((r.scores || {})[p.id] || 0) + '</td>').join('') + '<td><b>' + p.score + '</b></td></tr>').join('') + '</table></div>';
  }
  function rDone(full) {
    const s = G.s, gm = s.game, rows = (s.results && s.results.players) || ranking();
    const win = rows.filter((r) => r.rank === 1 && r.score > 0);
    $('#v-game').innerHTML = gtop('', '<div class="win-t">انتهت اللعبة</div><div class="win-n">' +
      (win.length ? (win.length > 1 ? 'تعادل! ' : 'الفايز: ') + esc(win.map((w) => w.name).join(' و ')) : 'ولا نقطة! نعيدها؟') + '</div>') +
      podiumHTML(rows) +
      '<div class="gl tbl">' + rows.map((p) => '<div class="tr' + (p.rank === 1 && p.score ? ' lead' : '') + '"><span class="rk">' + p.rank + '</span><span class="who">' + av(p.name, p.color, 'sm') + '<b>' + esc(p.name) + '</b></span><span></span><span class="tot">' + p.score + '</span></div>').join('') + '</div>' +
      roundsGrid(s.rounds, rows, kindOf(gm)) +
      '<p class="wait">انحفظت في السجل: <bdi>#' + gm.id + '</bdi> · ' + esc(gm.name) + (() => { const me = rows.find((p) => p.id === s.me); if (!me || !(s.results && s.results.rounds)) return ''; const top = Math.max(0, ...rows.map((p) => p.score)); return '<br>خذيت ' + earnedLine(HD.rankStars(1 + rows.filter((p) => p.score > me.score).length, rows.length, top)) + ' في «نقاطي»'; })() + '</p>' +
      '<button class="link-btn primary" id="dnShare">' + IC.share + 'شارك النتيجة</button>' +
      '<div class="row2"><button class="link-btn" id="dnNew">لعبة جديدة</button><button class="link-btn" id="dnHome">الرئيسية</button></div>';
    bindTop();
    $('#dnShare').onclick = () => shareResult(gm.id, gm.name, rows, kindOf(gm) === 'harf' ? s.rounds : null);
    $('#dnNew').onclick = () => { G.g = 0; openCreate(gm.settings, kindOf(gm)); };
    $('#dnHome').onclick = () => { G.g = 0; show('home'); };
    if (full && G.confetti !== gm.id) { G.confetti = gm.id; confetti(); askSaveCode(3500); }
  }
  function confetti() {
    const box = document.createElement('div'); box.className = 'confetti';
    const cols = ['#f5841f', '#ffb067', '#2BB3A3', '#0F7A71', '#f5b62a', '#c2185b', '#FFF4E2'];
    for (let i = 0; i < 70; i++) { const el = document.createElement('i'); el.style.left = Math.random() * 100 + '%'; el.style.background = cols[i % cols.length]; el.style.animationDuration = 2 + Math.random() * 2 + 's'; el.style.animationDelay = Math.random() * 0.8 + 's'; box.appendChild(el); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 5200);
  }
  async function shareResult(id, name, rows, rounds) {
    const medal = ['🥇', '🥈', '🥉'];
    const text = 'حرف 🔤 ' + (id ? '#' + id + ' · ' : '') + name + '\n' + rows.map((r) => (medal[r.rank - 1] || '•') + ' ' + r.name + ': ' + r.score).join('\n') +
      (rounds && rounds.length ? '\nالحروف: ' + rounds.map((r) => showL(r.letter)).join(' ') : '') + '\n' + SITE;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('انسخت النتيجة'); } catch (e) { toast('ما قدرنا ننسخ'); }
  }
  function rLeft() {
    $('#v-game').innerHTML = gtop() + '<div class="panel" style="text-align:center;margin-top:20vh"><h2>طلعت من اللعبة</h2><p class="sub">تقدر ترجع لها ما دامها شغالة.</p><button class="link-btn primary" id="lfBack">ارجع للعبة</button><button class="link-btn" id="lfHome">الرئيسية</button></div>';
    bindTop();
    $('#lfBack').onclick = () => act({ a: 'back' });
    $('#lfHome').onclick = () => { S.active = null; save(); G.g = 0; show('home'); };
  }

  /* ----- المؤقت: كل ربع ثانية ----- */
  setInterval(() => {
    if (current !== 'game' || !G.s || G.s.game.status !== 'play') return;
    const gm = G.s.game;
    if (G.key.endsWith(':spin')) { if (nowS() >= gm.starts_at + 300) renderGame(); return; }
    const dl = myDeadline(), left = dl - nowS(), total = gm.settings.time * 1000 + (meP().extra || 0) * 1000;
    const f = $('#tmf'), n = $('#tmn');
    if (f) { f.style.strokeDashoffset = (169.6 * (1 - Math.max(0, Math.min(1, left / total)))).toFixed(1); }
    if (n) n.textContent = Math.max(0, Math.ceil(left / 1000));
    const tm = $('#tm'); if (tm) tm.classList.toggle('low', left < 10000);
    const sec = Math.ceil(left / 1000);
    if (sec !== G.tickLast) { G.tickLast = sec; if (sec <= 5 && sec >= 1 && !meP().done) { SND.tick(); vib(20); } }
    if (left <= 0 && !G.finalSent) {
      G.finalSent = true;
      if (!meP().done) { sendAns('done'); }
      uWrite();
    }
  }, 250);

  /* ================= الألعاب السريعة: سباق الحروف، خمّن بالإيموجي، كلمة السر =================
     نفس الشاشات للعب لحالك (ضد «حرّوف») واللعب مع الجماعة: الشاشة تاخذ «نموذج» الجولة وأوامر (إرسال، رفض، التالي). */
  const BOT = { id: 'bot', name: 'حرّوف', color: 6 };
  const LV = {
    easy: { n: 'سهل', d: 'يفكر على راحته', p: { race: 0.5, emoji: 0.4 }, w: [0.5, 0.9] },
    mid: { n: 'متوسط', d: 'سريع شوي', p: { race: 0.72, emoji: 0.62 }, w: [0.3, 0.7] },
    hard: { n: 'صعب', d: 'ما يرحم', p: { race: 0.9, emoji: 0.85 }, w: [0.14, 0.45] }
  };
  const MEDAL = ['🥇', '🥈', '🥉'];
  const EMO_CAT = { 'شي': 'شي', 'أكلة': 'أكلة', 'مكان': 'مكان', 'مهنة': 'مهنة', 'مناسبة': 'مناسبة', 'قصة': 'قصة', 'مثل': 'مثل شعبي' };
  const secs = (ms) => (Math.max(0, ms) / 1000).toFixed(1);

  function kindIcon(k) {
    if (k === 'race') return '<span class="gi"><span class="t">س</span><span class="bolt"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.5z"/></svg></span></span>';
    if (k === 'emoji') return '<span class="gi"><span class="e">🦁👑</span></span>';
    if (k === 'word') return '<span class="gi"><span class="wq"><i class="g">ك</i><i class="o">ت</i><i class="x">ا</i><i class="g">ب</i></span></span>';
    return '<span class="gi"><span class="pp"><svg viewBox="0 0 24 24" fill="none" stroke="#3C6189" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 12h6M9 16h4"/></svg></span></span>';
  }
  function renderGames() {
    const box = $('#gamesBox'); if (!box) return;
    box.innerHTML = ['race', 'word', 'emoji', 'harf'].map((k) => '<button class="gcard ' + k + '" data-k="' + k + '">' + (KIND[k].isNew ? '<span class="new">جديدة</span>' : '') + kindIcon(k) + '<b>' + KIND[k].name + '</b><small>' + KIND[k].short + '</small></button>').join('');
    $$('.gcard', box).forEach((b) => (b.onclick = () => { SND.pop(); openKind(b.dataset.k); }));
  }
  function openKind(k) {
    const K = KIND[k];
    const head = '<div class="kh"><span class="gcard ' + k + '" style="min-height:0;padding:8px;border-radius:18px;box-shadow:none">' + kindIcon(k) + '</span><span><h2>' + K.name + '</h2><small>' + K.short + '</small></span></div>';
    const how = '<ul class="ghow">' + K.how.map(([e, t]) => '<li><b>' + e + '</b><span>' + t + '</span></li>').join('') + '</ul>';
    if (k === 'harf') {
      sheet(head + how + '<button class="link-btn primary" id="okMulti">' + IC.group + 'العب مع جماعتك</button><button class="link-btn" id="okPaper">العب على ورقة<small style="font-weight:500;color:var(--dim)">&nbsp;· بدون نت</small></button>', () => {
        $('#okMulti').onclick = () => openCreate();
        $('#okPaper').onclick = () => openPaperSetup();
      });
      return;
    }
    if (k === 'word') {
      const W = wdStats(), today = HD.dayNo(), ds = W.dstate && W.dstate.day === today ? W.dstate : null;
      sheet(head + how +
        '<button class="link-btn primary" id="okDaily">' + (ds && ds.done ? (ds.solved ? '✓ حليت كلمة اليوم بـ' + ds.rows.length + ' · شوف النتيجة' : 'كلمة اليوم · شوف النتيجة') : ds ? 'كمّل كلمة اليوم' : 'كلمة اليوم') + '</button>' +
        '<div class="row2"><button class="link-btn" id="okPractice">تدريب لحالك</button><button class="link-btn" id="okMulti">' + IC.group + 'مع جماعتك</button></div>' +
        (W.played ? '<div class="flabel">إحصائياتك</div>' + wdStatsHTML(W) : ''), () => {
        $('#okDaily').onclick = () => { closeSheet(); wordSolo('daily'); };
        $('#okPractice').onclick = () => { closeSheet(); wordSolo('practice'); };
        $('#okMulti').onclick = () => openCreate(null, 'word');
      });
      return;
    }
    sheet(head + how + '<button class="link-btn primary" id="okSolo">' + IC.play + 'العب لحالك ضد «حرّوف»</button><button class="link-btn" id="okMulti">' + IC.group + 'العب مع جماعتك</button>', () => {
      $('#okSolo').onclick = () => soloSetup(k);
      $('#okMulti').onclick = () => openCreate(null, k);
    });
  }

  /* ---------- شاشة الجولة (سباق الحروف والإيموجي) ---------- */
  function kPhase(m) { return m.phase === 'reveal' ? 'reveal' : m.now() < m.starts ? 'count' : 'play'; }
  function blanksHTML(P) {
    const lens = P.lens || [];
    let first = true;
    return lens.map((n) => '<span>' + Array.from({ length: n }, (_, i) => { const h = first && i === 0 && P.h; if (i === 0) first = false; return '<i>' + (h ? esc(P.h) : '') + '</i>'; }).join('') + '</span>').join('');
  }
  function kRace(el, m, H, head, full) {
    const P = m.prompt || {}, em = m.kind === 'emoji', ph = kPhase(m);
    if (full) {
      const ph1 = em ? '<div class="kp-cat sm"><span class="kp-pill">' + esc(EMO_CAT[P.c] || P.c || '') + '</span><small>' + (ph === 'count' ? 'استعد…' : 'وش يقصد؟') + '</small></div>' +
          '<div class="kp-emo' + (ph === 'count' ? ' kcd' : ' pop') + '" id="kBig">' + (ph === 'count' ? '' : esc(P.e || '')) + '</div><div class="kp-bl" id="kBl">' + (ph === 'count' ? '' : blanksHTML(P)) + '</div>'
        : '<div class="kp-cat">' + esc(P.c || '') + '<small>يبدأ بحرف</small></div><div class="kp-tile' + (ph === 'count' ? ' kcd' : ' pop') + '" id="kBig">' + (ph === 'count' ? '' : showL(P.l)) + '</div>';
      el.innerHTML = head + '<div class="kp' + (em ? ' em' : '') + '">' + ph1 + '<div class="kbar" id="kBarW"><i id="kBar"></i></div><div class="kp-t" id="kT"></div></div>' +
        '<form class="kin" id="kForm" autocomplete="off"><input id="kIn" enterkeyhint="send" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="40" placeholder="' + (ph === 'count' ? 'استعد…' : em ? 'اكتب الحل…' : esc((P.c || '') + ' بحرف ' + showL(P.l) + '…')) + '"><button class="kgo" id="kGo">أرسل</button></form>' +
        '<div class="kmsg" id="kMsg"></div><div class="kps" id="kPs"></div>';
      H.bindTop();
      const inp = $('#kIn', el);
      $('#kForm', el).onsubmit = async (e) => {
        e.preventDefault();
        const v = inp.value.trim(); if (!v || inp.disabled) return;
        if (!em) { const n = norm(v); if (n[0] !== norm(P.l)) { kMsg('«' + v + '» ما تبدأ بحرف ' + showL(P.l), 'bad'); SND.no(); shakeIt(inp); return; } }
        const go = $('#kGo', el); go.disabled = true;
        const r = await H.submit(v);
        if (go.isConnected) go.disabled = false;
        if (r && r.error) {
          if (r.error === 'wrong') { SND.no(); vib(80); shakeIt(inp); inp.select(); kMsg('لا، مو هذي… جرّب ثاني', 'bad'); return; }
          if (r.error === 'letter') { SND.no(); kMsg('لازم تبدأ بحرف ' + showL(P.l), 'bad'); return; }
          if (r.error !== 'closed') toast(errText(r.error));
          return;
        }
        SND.ok(); vib(40);
      };
      inp.addEventListener('input', () => { const n = norm(inp.value); if (!em && n && n[0] !== norm(P.l)) kMsg('لازم تبدأ بحرف ' + showL(P.l), 'warn'); else if (!m.mine) kMsg('', ''); });
      if (ph === 'play' && !m.mine && window.innerWidth > 700) inp.focus();
    }
    kRaceU(el, m);
  }
  function shakeIt(x) { x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); }
  function kMsg(t, cls) { const e = $('#kMsg'); if (e) { e.textContent = t; e.className = 'kmsg' + (cls ? ' ' + cls : ''); } }
  function kRaceU(el, m) {
    const ph = kPhase(m), now = m.now(), P = m.prompt || {};
    const big = $('#kBig', el); if (!big) return;
    if (ph === 'count') {
      const n = Math.max(1, Math.ceil((m.starts - now) / 1000));
      if (big.textContent !== String(n)) { big.textContent = n; SND.tick(); }
    }
    const total = m.ends - m.starts, left = ph === 'count' ? total : Math.max(0, m.ends - now);
    const bar = $('#kBar', el); if (bar) bar.style.width = (100 * left / total).toFixed(1) + '%';
    const bw = $('#kBarW', el); if (bw) bw.classList.toggle('low', left < 5000 && ph === 'play');
    const t = $('#kT', el); if (t) t.textContent = ph === 'count' ? '' : Math.ceil(left / 1000) + ' ث';
    if (m.kind === 'emoji' && ph === 'play' && P.h) { const bl = $('#kBl', el), f = bl && bl.querySelector('i'); if (f && !f.textContent) { f.textContent = P.h; SND.pop(); } }
    const inp = $('#kIn', el), over = ph === 'play' && now > m.ends;
    if (inp) {
      const lock = ph !== 'play' || !!m.mine || over;
      inp.disabled = lock; $('#kGo', el).disabled = lock;
      if (m.mine && inp.value !== m.mine.txt) inp.value = m.mine.txt;
    }
    if (m.mine) kMsg(m.kind === 'emoji' ? 'صح! 🎉 حليتها بـ' + secs(m.mine.t) + ' ث' : 'جاوبت «' + m.mine.txt + '» ✓' + (m.mine.ok ? '' : ' (تنعرض على الباقين)'), 'ok');
    else if (over) kMsg('خلص الوقت ⏰', 'bad');
    else if (ph === 'count') kMsg('', '');
    const ps = $('#kPs', el);
    if (ps) {
      const html = m.players.map((p) => '<span class="kpl' + (p.done ? ' d' : '') + '">' + av(p.name, p.color, 'sm') + '<span>' + esc(p.me ? 'أنت' : p.name) + '</span>' + (p.done ? '<span class="ck">' + IC.check + '</span>' : '<span class="sc">' + p.score + '</span>') + '</span>').join('');
      if (ps.innerHTML !== html) ps.innerHTML = html;
    }
  }
  function kReveal(el, m, H, head) {
    const P = m.prompt || {}, R = m.reveal || { answers: [] }, em = m.kind === 'emoji';
    const answered = new Set(R.answers.map((a) => a.pid));
    const pName = (id) => (m.players.find((p) => p.id === id) || m.all.find((p) => p.id === id) || { name: '؟', color: 9 });
    let place = 0;
    const rows = R.answers.map((a) => {
      const p = pName(a.pid), mine = a.pid === m.me;
      const md = a.valid ? (MEDAL[place++] || '•') : '✗';
      return '<div class="rva' + (a.valid ? '' : ' x') + (mine ? ' me' : '') + '"><span class="md">' + md + '</span>' + av(p.name, p.color, 'sm') +
        '<span class="w"><b>' + esc(a.txt) + (em ? '' : !a.valid ? '<span class="no">مرفوضة</span>' : !a.ok ? '<span class="q">مو في قاموسنا</span>' : '') + '</b><small>' + esc(mine ? 'أنت' : p.name) + ' · ' + secs(a.t) + ' ث</small></span>' +
        (!em && !a.ok && !mine && H.reject ? '<button class="rjb' + (a.mine ? ' on' : '') + '" data-p="' + a.pid + '">' + IC.x + 'مو صحيحة' + (a.rej ? ' ' + a.rej : '') + '</button>' : '') +
        '<span class="pts">' + (a.pts ? '+' + a.pts : '0') + '</span></div>';
    }).join('') + m.players.filter((p) => !answered.has(p.id)).map((p) => '<div class="rva x"><span class="md">—</span>' + av(p.name, p.color, 'sm') + '<span class="w"><b style="font-size:15px;font-weight:600">' + (em ? 'ما حلها' : 'ما لحق') + '</b><small>' + esc(p.me ? 'أنت' : p.name) + '</small></span><span class="pts">0</span></div>').join('');
    const headCard = em
      ? '<div class="gl rvh"><span class="re">' + esc(P.e || '') + '</span><span class="pm"><b>' + esc(P.a || '') + '</b><small>' + esc(EMO_CAT[P.c] || P.c || '') + '</small></span></div>'
      : '<div class="gl rvh"><span class="ptile sm">' + showL(P.l) + '</span><span class="pm"><b>' + esc(P.c || '') + ' بحرف ' + showL(P.l) + '</b><small>' + (R.answers.length ? 'أسرع إجابة صحيحة تاخذ ٣' : 'ولا أحد جاوب!') + '</small></span></div>';
    const tot = (p) => p.score + (m.pending ? ((R.answers.find((a) => a.pid === p.id) || {}).pts || 0) : 0);
    const tots = m.players.slice().sort((a, b) => tot(b) - tot(a)).map((p) => '<span class="chip">' + esc(p.me ? 'أنت' : p.name) + ' · <b class="ltr">' + tot(p) + '</b></span>').join('');
    el.innerHTML = head + headCard + rows +
      (R.examples && R.examples.length ? '<div class="rex">كلمات ثانية: ' + R.examples.map((w) => '<b>' + esc(w) + '</b>').join('') + '</div>' : '') +
      '<div class="tots">' + tots + '</div>' +
      '<div class="nxt"><div class="kbar"><i id="kNx"></i></div><small>' + (m.last ? 'النتيجة النهائية بعد ثواني' : 'الجولة الجاية بعد ثواني') + '</small>' +
      (H.next ? '<button class="link-btn primary" id="kNext">' + (m.last ? 'النتيجة النهائية' : 'الجولة الجاية') + '</button>' : '') + '</div>';
    H.bindTop();
    $$('.rjb', el).forEach((b) => (b.onclick = () => { SND.pop(); H.reject(b.dataset.p, !b.classList.contains('on')); }));
    if ($('#kNext', el)) $('#kNext', el).onclick = (e) => { e.currentTarget.disabled = true; H.next(); };
    kRevealU(el, m);
  }
  function kRevealU(el, m) {
    const i = $('#kNx', el); if (!i || !m.rend) return;
    const total = m.revealMs || 6000, left = Math.max(0, m.rend - m.now());
    i.style.width = (100 * left / total).toFixed(1) + '%';
  }

  /* ---------- كلمة السر ---------- */
  const WB = { cur: '', key: '', busy: false };
  function wTiles(rows, cur, done, cls) {
    let h = '';
    for (let r = 0; r < 6; r++) {
      const row = rows[r];
      h += '<div class="wrow' + (r === rows.length && cls ? ' ' + cls : '') + '" data-r="' + r + '">';
      for (let i = 0; i < 4; i++) {
        if (row) h += '<span class="wt c' + row.p[i] + (row.fresh ? ' flip' : '') + '"' + (row.fresh ? ' style="animation-delay:' + i * 0.12 + 's"' : '') + '>' + esc(row.w[i] || '') + '</span>';
        else if (r === rows.length && !done) h += '<span class="wt' + (cur[i] ? ' f' : '') + '">' + esc(cur[i] || '') + '</span>';
        else h += '<span class="wt"></span>';
      }
      h += '</div>';
    }
    return h;
  }
  function keyColors(rows) {
    const c = {};
    rows.forEach((r) => r.w.split('').forEach((ch, i) => { const v = +r.p[i]; if (c[ch] == null || v > c[ch]) c[ch] = v; }));
    return c;
  }
  const BKSP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z"/><path d="M12 10l4 4M16 10l-4 4"/></svg>';
  function kbHTML(rows) {
    const c = keyColors(rows);
    return '<div class="kb" id="wKb">' + HD.KEYS.map((r, ri) => '<div class="kr">' + (ri === 2 ? '<button class="wide" data-k="enter">إدخال</button>' : '') +
      r.map((k) => '<button data-k="' + k + '" class="' + (c[k] != null ? 'c' + c[k] : '') + '">' + k + '</button>').join('') + (ri === 2 ? '<button class="wide" data-k="back" aria-label="مسح">' + BKSP + '</button>' : '') + '</div>').join('') + '</div>';
  }
  function miniHTML(list) {
    let h = '<span class="mini">';
    for (let r = 0; r < 6; r++) for (let i = 0; i < 4; i++) h += '<i class="' + (list[r] ? 'c' + list[r].p[i] : '') + '"></i>';
    return h + '</span>';
  }
  function kWord(el, m, H, head, full) {
    const key = (m.solo ? 'solo' : G.g) + ':' + m.round;
    if (WB.key !== key) { WB.key = key; WB.cur = ''; WB.busy = false; }
    const rows = m.mine || [], done = !!m.wdone, ph = kPhase(m);
    WB.n = rows.length;
    if (full || !$('#wGrid', el)) {
      el.innerHTML = head + (m.solo ? '' : '<div class="wops" id="wOps"></div><div class="wbar"><div class="kbar" id="kBarW"><i id="kBar"></i></div></div>') +
        '<div class="wgrid" id="wGrid"></div><div class="wmsg" id="wMsg"></div><div id="wEnd"></div>' + (done ? '' : kbHTML(rows));
      H.bindTop();
      const kb = $('#wKb', el);
      if (kb) kb.onclick = (e) => { const b = e.target.closest('button'); if (b) wKey(b.dataset.k, m, H, el); };
    }
    $('#wGrid', el).innerHTML = wTiles(rows, WB.cur, done || ph !== 'play');
    rows.forEach((r) => { delete r.fresh; });
    const kb = $('#wKb', el);
    if (kb) { const c = keyColors(rows); $$('button[data-k]', kb).forEach((b) => { const v = c[b.dataset.k]; b.className = (b.classList.contains('wide') ? 'wide ' : '') + (v != null ? 'c' + v : ''); }); }
    if (done && kb) kb.remove();
    const ops = $('#wOps', el);
    if (ops) ops.innerHTML = m.players.filter((p) => !p.me).map((p) => { const pr = (m.prog || {})[p.id] || []; return '<span class="wop' + (p.done ? ' d' : '') + '">' + av(p.name, p.color, 'sm') + '<span class="nm">' + esc(p.name) + '</span>' + miniHTML(pr) + '</span>'; }).join('');
    const msg = $('#wMsg', el);
    if (msg) {
      const solved = rows.some((r) => r.p === '2222');
      if (ph === 'count') { msg.className = 'wmsg'; msg.textContent = 'استعد… ' + Math.max(1, Math.ceil((m.starts - m.now()) / 1000)); }
      else if (solved) { msg.className = 'wmsg ok'; msg.textContent = 'حليتها بـ' + plural(rows.length, 'محاولة وحدة', 'محاولتين', 'محاولات', 'محاولة') + ' 🎉' + (m.solo ? '' : ' بانتظار الباقين'); }
      else if (done) { msg.className = 'wmsg bad'; msg.textContent = m.solo ? 'ما لحقت عليها' : 'خلصت محاولاتك · بانتظار الباقين'; }
      else if (!WB.err) { msg.className = 'wmsg'; msg.textContent = 'باقي ' + (6 - rows.length) + ' من 6 محاولات'; }
    }
    kWordU(el, m);
  }
  function kWordU(el, m) {
    const bar = $('#kBar', el); if (!bar || m.solo) return;
    const ph = kPhase(m), total = m.ends - m.starts, left = ph === 'count' ? total : Math.max(0, m.ends - m.now());
    bar.style.width = (100 * left / total).toFixed(1) + '%';
    const bw = $('#kBarW', el); if (bw) bw.classList.toggle('low', left < 15000 && ph === 'play');
    if (ph === 'count') { const msg = $('#wMsg', el); if (msg) msg.textContent = 'استعد… ' + Math.max(1, Math.ceil((m.starts - m.now()) / 1000)); }
  }
  async function wKey(k, m, H, el) {
    if (m.wdone || WB.busy || kPhase(m) !== 'play') return;
    WB.err = '';
    if (k === 'back') WB.cur = WB.cur.slice(0, -1);
    else if (k === 'enter') {
      if (WB.cur.length < 4) { wErr(el, 'الكلمة ٤ حروف'); return; }
      WB.busy = true;
      const w = WB.cur; WB.cur = '';
      const r = await H.guess(w);
      WB.busy = false;
      if (r && r.error) { WB.cur = w; if (r.error !== 'closed') wErr(el, r.error === 'len' ? 'الكلمة ٤ حروف' : errText(r.error)); return; }
      return;
    } else if (WB.cur.length < 4) { WB.cur += k; SND.tick(); }
    const row = $('#wGrid .wrow[data-r="' + (m.mine || []).length + '"]', el);
    if (row) $$('.wt', row).forEach((t, i) => { t.textContent = WB.cur[i] || ''; t.classList.toggle('f', !!WB.cur[i]); });
  }
  function wErr(el, t) {
    WB.err = t; const msg = $('#wMsg', el); if (msg) { msg.className = 'wmsg bad'; msg.textContent = t; }
    const row = $('#wGrid .wrow[data-r="' + WB.n + '"]', el); if (row) shakeIt(row);
    SND.no(); setTimeout(() => { if (WB.err === t) WB.err = ''; }, 1800);
  }
  document.addEventListener('keydown', (e) => {
    if ((current !== 'game' && current !== 'solo') || e.metaKey || e.ctrlKey || $('#sheetBg').classList.contains('on') || !$('#wKb')) return;
    const k = e.key === 'Backspace' ? 'back' : e.key === 'Enter' ? 'enter' : HD.wnorm(e.key);
    if (k && (k === 'back' || k === 'enter' || $('#wKb button[data-k="' + k + '"]'))) { e.preventDefault(); const b = $('#wKb button[data-k="' + k + '"]'); if (b) b.click(); }
  });
  function kWordReveal(el, m, H, head) {
    const P = m.prompt || {}, R = (m.reveal && m.reveal.word) || [];
    const by = {}; R.forEach((r) => { by[r.pid] = r; });
    const list = m.players.slice().sort((a, b) => ((by[b.id] || {}).pts || 0) - ((by[a.id] || {}).pts || 0));
    el.innerHTML = head + '<div class="gl wres"><small style="color:var(--dim)">كلمة السر</small><div class="wword">' + String(P.a || '').split('').map((c) => '<span class="wt c2">' + esc(c) + '</span>').join('') + '</div></div>' +
      list.map((p) => { const r = by[p.id], pr = (m.prog || {})[p.id] || []; return '<div class="rva' + (r && r.solved ? '' : ' x') + (p.me ? ' me' : '') + '">' + av(p.name, p.color, 'sm') + '<span class="w"><b style="font-size:16px">' + esc(p.me ? 'أنت' : p.name) + (r && r.fast ? ' ⚡' : '') + '</b><small>' + (r && r.solved ? 'حلها بـ' + plural(r.tries, 'محاولة وحدة', 'محاولتين', 'محاولات', 'محاولة') : r ? 'ما حلها' : 'ما لعب') + '</small></span>' + miniHTML(pr) + '<span class="pts">' + (r && r.pts ? '+' + r.pts : '0') + '</span></div>'; }).join('') +
      '<div class="tots">' + m.players.map((p) => Object.assign({}, p, { t: p.score + ((by[p.id] || {}).pts || 0) })).sort((a, b) => b.t - a.t).map((p) => '<span class="chip">' + esc(p.me ? 'أنت' : p.name) + ' · <b class="ltr">' + p.t + '</b></span>').join('') + '</div>' +
      '<div class="nxt"><div class="kbar"><i id="kNx"></i></div><small>' + (m.last ? 'النتيجة النهائية بعد ثواني' : 'الكلمة الجاية بعد ثواني') + '</small>' + (H.next ? '<button class="link-btn primary" id="kNext">' + (m.last ? 'النتيجة النهائية' : 'الكلمة الجاية') + '</button>' : '') + '</div>';
    H.bindTop();
    if ($('#kNext', el)) $('#kNext', el).onclick = (e) => { e.currentTarget.disabled = true; H.next(); };
    kRevealU(el, m);
  }

  /* ---------- اللعب الجماعي: النموذج من السيرفر ---------- */
  function mMulti() {
    const s = G.s, gm = s.game, ps = s.players.filter((p) => p.gone !== 2);
    return {
      kind: gm.kind, solo: false, phase: gm.status === 'reveal' ? 'reveal' : 'play', round: gm.round, rounds: gm.settings.rounds, last: gm.round >= gm.settings.rounds,
      starts: gm.starts_at, ends: gm.ends_at, rend: gm.rend, revealMs: KIND[gm.kind].reveal, now: nowS, prompt: gm.prompt || {}, me: s.me,
      players: ps.filter((p) => !p.gone).map((p) => ({ id: p.id, name: p.name, color: p.color, score: p.score, done: !!p.done, me: p.id === s.me })),
      all: ps, mine: s.mine, reveal: s.reveal, prog: s.prog || {}, wdone: gm.kind === 'word' && !!meP().done, pending: true
    };
  }
  const HM = {
    bindTop: () => bindTop(),
    submit: async (txt) => { const r = await api('/act', { g: G.g, t: G.t, a: 'ans', round: G.s.game.round, txt }); if (r.error) return r; onState(r); return r; },
    guess: async (w) => { const r = await api('/act', { g: G.g, t: G.t, a: 'guess', round: G.s.game.round, w }); if (r.error) return r; const n = (r.mine || []).length; if (r.mine && r.mine[n - 1]) r.mine[n - 1].fresh = true; if (r.mine && r.mine[n - 1] && r.mine[n - 1].p === '2222') { SND.win(); vib([60, 40, 60]); } else SND.pop(); onState(r); return r; },
    reject: (pid, v) => act({ a: 'rej', player: pid, v: v ? 1 : 0 }),
    next: () => act({ a: 'next' })
  };
  function rKind(full) {
    const m = mMulti(), el = $('#v-game'), head = gtop();
    const H = Object.assign({}, HM, { next: isHost() ? HM.next : null, reject: m.kind === 'race' ? HM.reject : null });
    const doneN = m.players.filter((p) => p.done && !p.me).length;
    if (G.kDone != null && doneN > G.kDone && m.phase === 'play' && !full) SND.pop();
    G.kDone = doneN;
    if (m.phase === 'reveal') { if (full) { SND.ding(); vib(50); } return m.kind === 'word' ? kWordReveal(el, m, H, head) : kReveal(el, m, H, head); }
    if (m.kind === 'word') return kWord(el, m, H, head, full);
    kRace(el, m, H, head, full);
  }
  /* المؤقت للألعاب السريعة (جماعي ولحالك) */
  setInterval(() => {
    if (current === 'solo' && SO) return soloTick();
    if (current !== 'game' || !G.s || !KIND[G.s.game.kind] || G.s.game.kind === 'harf') return;
    const gm = G.s.game;
    if (gm.status !== 'play' && gm.status !== 'reveal') return;
    const k = kKey(gm);
    if (k !== G.key) { if (gm.status === 'play' && nowS() >= gm.starts_at && G.key.endsWith(':c')) { SND.go(); vib(40); } return renderGame(); }
    const m = mMulti(), el = $('#v-game');
    if (gm.status === 'reveal') return kRevealU(el, m);
    if (gm.kind === 'word') return kWordU(el, m);
    kRaceU(el, m);
  }, 200);
  const kKey = (gm) => gm.status + ':' + gm.round + (gm.status === 'play' ? (nowS() < gm.starts_at ? ':c' : ':p') : '');

  /* ---------- اللعب لحالك ضد «حرّوف» ---------- */
  let SO = null;
  function soloSetup(k) {
    const last = (S.soloLast || {})[k] || {}, rounds = last.rounds || 10, lv = last.lv || 'mid';
    sheet('<h2>' + KIND[k].name + ' · لحالك</h2><p>تلعب ضد «حرّوف» 🤖، اللي يجاوب أول ياخذ ٣ والثاني ٢.</p>' +
      '<div class="flabel">مستوى حرّوف</div><div class="lvl" id="soLv">' + Object.keys(LV).map((x) => '<button type="button" data-v="' + x + '" class="' + (x === lv ? 'on' : '') + '">' + LV[x].n + '<small>' + LV[x].d + '</small></button>').join('') + '</div>' +
      '<div class="flabel">عدد الجولات</div><div class="seg wide" id="soRounds">' + KIND[k].rounds.map((n) => '<button type="button" data-v="' + n + '" class="' + (n === rounds ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<button class="link-btn primary" id="soGo">' + IC.play + 'ابدأ</button>', (root) => {
      ['soLv', 'soRounds'].forEach((id) => $$('#' + id + ' button', root).forEach((b) => (b.onclick = () => $$('#' + id + ' button', root).forEach((x) => x.classList.toggle('on', x === b)))));
      $('#soGo').onclick = () => {
        const lvv = $('#soLv .on').dataset.v, rn = +$('#soRounds .on').dataset.v;
        S.soloLast = Object.assign({}, S.soloLast, { [k]: { lv: lvv, rounds: rn } }); save();
        closeSheet(); soloStart(k, lvv, rn);
      };
    });
  }
  function soloStart(k, lv, rounds) {
    S.soloN = (S.soloN || 0) + 1; save();
    SO = { kind: k, lv, rounds, time: KIND[k].dt, round: 0, used: [], phase: 'count', me: { score: 0 }, bot: { score: 0 }, hist: [], pid: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: S.soloN, created: Date.now(), key: '' };
    show('solo'); soloRound();
  }
  function soloRound() {
    const k = SO.kind; SO.round++;
    let prompt, botTxt;
    if (k === 'race') {
      const all = HD.combos().filter(([l, c]) => !SO.used.includes(l + c)), usedL = SO.used.map((u) => u[0]);
      const fresh = all.filter(([l]) => !usedL.includes(l)), pool = fresh.length ? fresh : all;
      const [l, c] = pool[Math.floor(Math.random() * pool.length)];
      prompt = { l, c }; SO.used.push(l + c);
      const ws = HD.words(c, l); botTxt = ws[Math.floor(Math.random() * ws.length)];
    } else {
      let pool = HD.EMOJI.map((_, i) => i).filter((i) => !SO.used.includes(i)); if (!pool.length) pool = HD.EMOJI.map((_, i) => i);
      const i = pool[Math.floor(Math.random() * pool.length)], E = HD.EMOJI[i];
      prompt = { i, e: E[0], c: E[1], lens: HD.lens(E[2]), h: null, a: E[2], ans: E.slice(2) }; SO.used.push(i); botTxt = E[2];
    }
    const L = LV[SO.lv], T = SO.time * 1000;
    SO.prompt = prompt; SO.phase = 'play'; SO.starts = Date.now() + 3500; SO.ends = SO.starts + T; SO.rend = 0;
    SO.me.ans = null; SO.bot.ans = null;
    SO.bot.will = Math.random() < L.p[k]; SO.bot.at = T * (L.w[0] + Math.random() * (L.w[1] - L.w[0])); SO.bot.txt = botTxt;
    SO.key = ''; soloRender();
  }
  function mSolo() {
    const me = { id: 'me', name: S.name || 'أنت', color: S.color || 0, score: SO.me.score, done: !!SO.me.ans, me: true };
    const bot = { id: 'bot', name: BOT.name, color: BOT.color, score: SO.bot.score, done: !!SO.bot.ans };
    const P = Object.assign({}, SO.prompt);
    if (SO.kind === 'emoji') { if (SO.phase === 'reveal' || Date.now() >= SO.starts + (SO.ends - SO.starts) / 2) P.h = String(P.a).trim()[0]; if (SO.phase !== 'reveal') delete P.a; }
    return { kind: SO.kind, solo: true, phase: SO.phase, round: SO.round, rounds: SO.rounds, last: SO.round >= SO.rounds, starts: SO.starts, ends: SO.ends, rend: SO.rend, revealMs: 5000, now: Date.now,
      prompt: P, me: 'me', players: [me, bot], all: [me, bot], mine: SO.me.ans, reveal: SO.reveal };
  }
  const HS = {
    bindTop: () => { $('#sBack').onclick = soloQuit; },
    submit: async (txt) => {
      if (SO.phase !== 'play' || SO.me.ans || Date.now() < SO.starts) return { error: 'closed' };
      const t = Date.now() - SO.starts;
      if (SO.kind === 'emoji') { if (!HD.match(txt, SO.prompt.ans)) return { error: 'wrong' }; SO.me.ans = { txt, ok: true, t }; }
      else { if (norm(txt)[0] !== norm(SO.prompt.l)) return { error: 'letter' }; SO.me.ans = { txt, ok: HD.known(SO.prompt.c, txt), t }; }
      // حرّوف يستعجل لما تجاوب قبله (ما ننتظره كثير)
      if (SO.bot.will && !SO.bot.ans && SO.bot.at > t) SO.bot.at = Math.min(SO.bot.at, t + 900 + Math.random() * 1600);
      soloRender(); return {};
    },
    next: () => soloAdvance()
  };
  function sTop() {
    const chip = SO.phase === 'done' ? 'انتهت' : 'الجولة ' + SO.round + ' من ' + SO.rounds;
    return '<header class="gtop"><div class="gr"><button class="icb" id="sBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>' + KIND[SO.kind].name + '</b><small>لحالك ضد حرّوف · ' + LV[SO.lv].n + '</small></div><span class="rchip">' + chip + '</span></div></header>';
  }
  function soloKey() { return SO.phase + ':' + SO.round + (SO.phase === 'play' ? (Date.now() < SO.starts ? ':c' : ':p') : ''); }
  function soloRender() {
    const el = $('#v-solo'), k = soloKey(), full = k !== SO.key; SO.key = k;
    if (SO.phase === 'done') return soloDone();
    const m = mSolo();
    if (SO.phase === 'reveal') { if (full) kReveal(el, m, Object.assign({}, HS, { reject: null }), sTop()); return; }
    kRace(el, m, HS, sTop(), full);
  }
  function soloTick() {
    if (!SO || SO.phase === 'done' || SO.kind === 'word') return;
    const now = Date.now();
    if (SO.phase === 'play') {
      if (soloKey() !== SO.key) { if (now >= SO.starts) { SND.go(); vib(40); } return soloRender(); }
      if (now >= SO.starts && SO.bot.will && !SO.bot.ans && now - SO.starts >= SO.bot.at && now < SO.ends) {
        SO.bot.ans = { txt: SO.bot.txt, ok: true, t: now - SO.starts }; SND.pop();
        if (!SO.me.ans) kMsg('حرّوف جاوب! أسرع ⚡', 'warn');
      }
      const botDone = SO.bot.ans || !SO.bot.will || now - SO.starts >= SO.bot.at;
      if (now >= SO.ends + 300 || (SO.me.ans && botDone && now - SO.starts >= (SO.me.ans.t + 900))) return soloReveal();
      kRaceU($('#v-solo'), mSolo());
    } else if (SO.phase === 'reveal') {
      kRevealU($('#v-solo'), mSolo());
      if (now >= SO.rend) soloAdvance();
    }
  }
  function soloReveal() {
    const list = [];
    if (SO.me.ans) list.push({ pid: 'me', txt: SO.me.ans.txt, ok: SO.me.ans.ok, t: SO.me.ans.t, valid: true });
    if (SO.bot.ans) list.push({ pid: 'bot', txt: SO.bot.ans.txt, ok: true, t: SO.bot.ans.t, valid: true });
    list.sort((a, b) => a.t - b.t);
    list.forEach((a, i) => { a.pts = 3 - i; });
    const mp = (list.find((a) => a.pid === 'me') || {}).pts || 0, bp = (list.find((a) => a.pid === 'bot') || {}).pts || 0;
    SO.me.score += mp; SO.bot.score += bp;
    SO.hist.push({ l: SO.kind === 'race' ? SO.prompt.l + '|' + SO.prompt.c : SO.prompt.e + '|' + SO.prompt.a, me: mp, bot: bp });
    let ex = [];
    if (SO.kind === 'race') { const said = list.map((a) => norm(a.txt)); ex = HD.words(SO.prompt.c, SO.prompt.l).filter((w) => !said.includes(norm(w))).sort(() => Math.random() - 0.5).slice(0, 4); }
    SO.reveal = { answers: list, examples: ex };
    SO.phase = 'reveal'; SO.rend = Date.now() + 5000;
    SND.ding(); if (mp === 3) vib([40, 30, 40]);
    soloRender();
  }
  function soloAdvance() {
    if (!SO || SO.phase !== 'reveal') return;
    if (SO.round >= SO.rounds) { SO.phase = 'done'; soloRender(); return; }
    soloRound();
  }
  function soloRows() {
    const r = [{ name: S.name || 'أنت', color: S.color || 0, score: SO.me.score }, { name: BOT.name, color: BOT.color, score: SO.bot.score, bot: true }].sort((a, b) => b.score - a.score);
    let rank = 0, prev = null;
    return r.map((p, i) => { if (p.score !== prev) { rank = i + 1; prev = p.score; } return Object.assign({ rank }, p); });
  }
  function soloSave() {
    let h = S.games.find((x) => x.solo && x.pid === SO.pid);
    if (!h) { h = { solo: true, pid: SO.pid, n: SO.n, created: SO.created, kind: SO.kind }; S.games.unshift(h); }
    const rows = soloRows(), top = rows[0].score;
    Object.assign(h, { name: KIND[SO.kind].name + ' ضد حرّوف', status: 'done', lv: SO.lv, players: rows.map((p) => ({ name: p.name, color: p.color, score: p.score, bot: !!p.bot })), rounds: SO.hist.length, rl: SO.hist, winners: top ? rows.filter((p) => p.score === top).map((p) => p.name) : [], finished: Date.now(), synced: false });
    save(); clearTimeout(paperSyncT); paperSyncT = setTimeout(() => syncMe(), 2000);
  }
  function soloDone() {
    soloSave();
    const rows = soloRows(), meWin = SO.me.score > SO.bot.score, tie = SO.me.score === SO.bot.score;
    $('#v-solo').innerHTML = '<header class="gtop"><div class="gr"><button class="icb" id="sBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>' + KIND[SO.kind].name + '</b><small>لحالك ضد حرّوف · ' + LV[SO.lv].n + '</small></div><span class="rchip">انتهت</span></div>' +
      '<div class="gx"><div class="win-t">انتهت اللعبة</div><div class="win-n">' + (tie ? 'تعادل! 🤝' : meWin ? 'فزت على حرّوف! 🎉' : 'حرّوف فاز هالمرة 🤖') + '</div></div></header>' +
      podiumHTML(rows) + '<div class="gl tbl">' + rows.map((p) => '<div class="tr' + (p.rank === 1 && p.score ? ' lead' : '') + '"><span class="rk">' + p.rank + '</span><span class="who">' + av(p.name, p.color, 'sm') + '<b>' + esc(p.name) + '</b></span><span></span><span class="tot">' + p.score + '</span></div>').join('') + '</div>' +
      '<p class="wait">خذيت ' + earnedLine(HD.soloStars(SO.lv, SO.me.score, SO.bot.score)) + ' في «نقاطي» · ' + (meWin ? (SO.lv !== 'hard' ? 'جرّب المستوى الأصعب؟' : 'بطل! حتى الصعب ما قدر عليك') : 'عيدها وخذ حقك!') + '</p>' +
      '<button class="link-btn primary" id="sAgain">' + IC.play + 'العب مرة ثانية</button><div class="row2"><button class="link-btn" id="sShare">' + IC.share + 'شارك</button><button class="link-btn" id="sHome">الرئيسية</button></div>';
    $('#sBack').onclick = () => { SO = null; show('home'); };
    $('#sAgain').onclick = () => { const k = SO.kind, lv = SO.lv, r = SO.rounds; soloStart(k, lv, r); };
    $('#sShare').onclick = () => shareResult(0, KIND[SO.kind].name + ' ضد حرّوف', rows);
    $('#sHome').onclick = () => { SO = null; show('home'); };
    if (meWin) { SND.win(); confetti(); }
    askSaveCode(3500);
  }
  function soloQuit() {
    if (!SO || SO.phase === 'done') { SO = null; show('home'); return; }
    if (SO.kind === 'word') { SO = null; show('home'); return; }
    confirmSheet('تطلع من اللعبة؟', 'اللعبة ما تنحفظ إذا طلعت قبل ما تخلص.', 'اطلع', () => { SO = null; show('home'); });
  }

  /* ---------- كلمة السر لحالك: كلمة اليوم وتدريب ---------- */
  function wdStats() {
    if (!S.wd) S.wd = { played: 0, wins: 0, streak: 0, best: 0, dist: [0, 0, 0, 0, 0, 0], last: 0, dstate: null };
    return S.wd;
  }
  function wdStatsHTML(W) {
    const mx = Math.max(1, ...W.dist);
    return '<div class="wstat"><span><b>' + W.played + '</b><span>لعبت</span></span><span><b>' + (W.played ? Math.round(100 * W.wins / W.played) : 0) + '%</b><span>فزت</span></span><span><b>' + W.streak + '</b><span>متتالية</span></span><span><b>' + W.best + '</b><span>أفضل سلسلة</span></span></div>' +
      '<div class="wdist">' + W.dist.map((n, i) => '<div><span>' + (i + 1) + '</span><i class="' + (n ? 'on' : '') + '" style="width:' + Math.max(8, 100 * n / mx) + '%">' + n + '</i></div>').join('') + '</div>';
  }
  function wordSolo(mode) {
    const W = wdStats(), today = HD.dayNo();
    let st;
    if (mode === 'daily') {
      if (!W.dstate || W.dstate.day !== today) W.dstate = { day: today, rows: [], done: false, solved: false };
      st = W.dstate; save();
    } else st = { rows: [], done: false, solved: false };
    const word = mode === 'daily' ? HD.daily(today) : (() => { const l = HD.w4(); return l[Math.floor(Math.random() * l.length)]; })();
    SO = { kind: 'word', mode, word, st, round: 1, rounds: 1, phase: 'play', key: '' };
    show('solo'); wordSoloRender(true);
  }
  function wordSoloRender(full) {
    const el = $('#v-solo'), st = SO.st;
    const m = { kind: 'word', solo: true, phase: 'play', round: SO.mode === 'daily' ? 'd' + st.day : 'p' + SO.word, starts: 0, ends: Infinity, now: Date.now, mine: st.rows, wdone: st.done, players: [], prog: {} };
    const head = '<header class="gtop"><div class="gr"><button class="icb" id="sBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>كلمة السر</b><small>' + (SO.mode === 'daily' ? 'كلمة اليوم · ' + fmtDate(Date.now()) : 'تدريب لحالك') + '</small></div><span class="rchip">' + (st.done ? (st.solved ? 'حليتها ✓' : 'انتهت') : 'المحاولة ' + (st.rows.length + 1) + ' من 6') + '</span></div></header>';
    kWord(el, m, { bindTop: () => { $('#sBack').onclick = soloQuit; }, guess: wordSoloGuess }, head, full);
    if (st.done) wordSoloEnd();
  }
  async function wordSoloGuess(w) {
    const st = SO.st; if (st.done) return { error: 'done' };
    const g = HD.wnorm(w); if (g.length !== 4) return { error: 'len' };
    const p = HD.wpat(g, SO.word);
    st.rows.push({ w: g, p, fresh: true });
    if (p === '2222' || st.rows.length >= 6) {
      st.done = true; st.solved = p === '2222';
      const W = wdStats(); W.played++;
      if (st.solved) { W.wins++; W.dist[st.rows.length - 1]++; }
      if (SO.mode === 'daily') { W.streak = st.solved && W.last === st.day - 1 ? W.streak + 1 : st.solved ? 1 : 0; W.best = Math.max(W.best, W.streak); W.last = st.solved ? st.day : W.last; W.days = Object.assign({}, W.days, { [st.day]: st.solved ? st.rows.length : 0 }); }
      W.synced = false; clearTimeout(paperSyncT); paperSyncT = setTimeout(() => syncMe(), 2000);
      if (st.solved) { setTimeout(() => { SND.win(); confetti(); }, 650); } else SND.stop();
    } else SND.pop();
    save();
    wordSoloRender(false);
    return {};
  }
  function wordSoloEnd() {
    const st = SO.st, W = wdStats(), box = $('#wEnd'); if (!box) return;
    const nextMs = (HD.dayNo() + 1) * 864e5 - 3 * 3600e3 - Date.now(), hh = Math.floor(nextMs / 3600e3), mm = Math.floor(nextMs % 3600e3 / 6e4);
    box.innerHTML = '<div class="gl wres"><small style="color:var(--dim)">' + (st.solved ? 'الكلمة' : 'كانت الكلمة') + '</small><div class="wword">' + HD.wshow(SO.word).split('').map((c) => '<span class="wt c2">' + esc(c) + '</span>').join('') + '</div></div>' +
      (SO.mode === 'daily' ? '<div class="gl" style="padding:14px;margin-top:10px">' + (st.solved ? '<p class="wait" style="margin:0 0 8px">خذيت ' + earnedLine(HD.wordStars(st.rows.length)) + ' في «نقاطي»</p>' : '') + wdStatsHTML(W) + '<p class="wait" style="margin:0">الكلمة الجاية بعد ' + hh + ' ساعة و' + mm + ' دقيقة</p></div>' : '') +
      '<button class="link-btn primary" id="wShare">' + IC.share + 'شارك نتيجتك</button>' +
      '<div class="row2"><button class="link-btn" id="wNew">' + (SO.mode === 'daily' ? 'تدريب' : 'كلمة ثانية') + '</button><button class="link-btn" id="wHome">الرئيسية</button></div>';
    $('#wShare').onclick = async () => {
      const grid = st.rows.map((r) => r.p.split('').map((c) => (c === '2' ? '🟩' : c === '1' ? '🟧' : '⬜')).reverse().join('')).join('\n');
      const text = 'كلمة السر في حرف 🧩 ' + (SO.mode === 'daily' ? fmtDate(Date.now()) + ' ' : '') + (st.solved ? st.rows.length : 'X') + '/6\n' + grid + '\n' + SITE;
      if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(text); toast('انسخت النتيجة'); } catch (e) { toast('ما قدرنا ننسخ'); }
    };
    $('#wNew').onclick = () => wordSolo('practice');
    $('#wHome').onclick = () => { SO = null; show('home'); };
  }

  /* ================= السجل ================= */
  let histTab = 'mine';
  function histCard(h, src, i) {
    const live = !h.paper && !h.solo && h.status && h.status !== 'done';
    const ps = (h.players || []).slice().sort((a, b) => b.score - a.score);
    const win = h.winners && h.winners.length ? h.winners.join(' و ') : '';
    const half = !h.paper && !h.solo && h.status === 'done' && !h.rounds;
    return '<button class="hist" data-src="' + src + '" data-i="' + i + '"><span class="h1"><span class="num">' + (h.paper ? 'ورقة ' + (h.n || '') : h.solo ? 'لحالك' : '#' + h.g) + '</span><span class="nm"><span class="kbadge">' + KIND[kindOf(h)].em + '</span>' + esc(h.name || '') + '</span>' +
      (live ? '<span class="tag live">' + statusText(h.status) + '</span>' : h.paper ? '<span class="tag paper">على ورقة</span>' : h.solo ? '<span class="tag solo">' + (LV[h.lv] ? LV[h.lv].n : 'لحالك') + '</span>' : h.kicked ? '<span class="tag half">طلعت منها</span>' : half ? '<span class="tag half">ما كملت</span>' : '') + '</span>' +
      '<span class="h2"><span class="avs">' + ps.slice(0, 5).map((p) => av(p.name, p.color || 0, 'sm')).join('') + '</span><span>' + fmtDate(h.created) + '</span>' +
      (win ? '<span class="win">' + IC.crown + esc(win) + '</span>' : '') + '</span></button>';
  }
  function renderHistory() {
    const g = S.grp;
    if (!g) histTab = 'mine';
    const seg = g ? '<div class="seg wide" id="hTabs" style="margin-top:16px"><button data-v="mine" class="' + (histTab === 'mine' ? 'on' : '') + '">ألعابي</button><button data-v="group" class="' + (histTab === 'group' ? 'on' : '') + '">' + esc(g.name) + '</button></div>' : '';
    let html = seg;
    if (histTab === 'group') {
      const list = (S.sg || []).slice().sort((a, b) => (b.created || 0) - (a.created || 0));
      const ch = (g.champ || []).filter((c) => c.games > 0);
      html += (ch.length ? '<div class="gl tbl" style="margin-top:12px"><div class="tr th"><span>#</span><span>بطل القروب</span><span style="text-align:center">فوز</span><span style="text-align:left">نقاط</span></div>' +
        ch.map((c, i) => '<div class="tr' + (i === 0 && c.wins ? ' lead' : '') + '"><span class="rk">' + (i + 1) + '</span><span class="who">' + av(c.name, c.color, 'sm') + '<b>' + esc(c.name || '') + '</b></span><span class="plus" style="color:var(--fg)">' + c.wins + '</span><span class="tot">' + c.points + '</span></div>').join('') + '</div>' : '') +
        (list.length ? '<div class="hhead"><h2>ألعاب القروب</h2><span>' + list.length + ' لعبة</span></div>' + list.map((h, i) => histCard(h, 'g', i)).join('')
          : '<div class="gl empty">ألعاب القروب تنحفظ هنا: أي لعبة يلعبها اثنين أو أكثر من أفراد القروب.</div>');
      $('#histList').innerHTML = html;
      $$('.hist').forEach((b) => (b.onclick = () => openHist(S.sg.slice().sort((a, b) => (b.created || 0) - (a.created || 0))[+b.dataset.i], true)));
    } else {
      const list = S.games.slice().sort((a, b) => (b.created || 0) - (a.created || 0));
      html += list.length ? '<div class="hhead"><h2>ألعابك</h2><span>' + list.length + ' لعبة</span></div>' + list.map((h) => histCard(h, 'm', S.games.indexOf(h))).join('')
        : '<div class="gl empty"><div class="tiles"><span class="tile o">ح</span><span class="tile">ر</span><span class="tile">ف</span></div>ما لعبت للحين. أي لعبة تلعبها، لحالك أو مع جماعتك، تنحفظ هنا بنتيجتها.</div>';
      if (S.prof && S.prof.code) html += '<button class="txt-btn" id="hCode" style="display:block;margin:14px auto 0">ألعابك محفوظة في ملفك · رمز ملفي</button>';
      $('#histList').innerHTML = html;
      $$('.hist').forEach((b) => (b.onclick = () => openHist(S.games[+b.dataset.i])));
      if ($('#hCode')) $('#hCode').onclick = () => codeSheet();
    }
    $$('#hTabs button').forEach((b) => (b.onclick = () => { histTab = b.dataset.v; renderHistory(); }));
  }
  async function openHist(h, fromGroup) {
    if (!h) return;
    const mineH = !h.paper && hist(h.g);
    if (fromGroup && mineH) h = mineH;
    const ps = (h.players || []).slice().sort((a, b) => b.score - a.score);
    let rank = 0, prev = null; const rows = ps.map((p, i) => { if (p.score !== prev) { rank = i + 1; prev = p.score; } return Object.assign({ rank }, p); });
    const head = '<div class="ab-hero"><h2>' + esc(h.name || '') + '</h2><div class="v">' + esc(KIND[kindOf(h)].name) + ' · ' + (h.paper ? 'ورقة ' + h.n : h.solo ? 'لحالك' : '#' + h.g) + ' · ' + fmtDate(h.created) + ' ' + fmtTime(h.created) + '</div></div>';
    if (h.solo) {
      sheet(head + podiumHTML(rows) + (h.rl && h.rl.length ? '<div class="gl rgrid" style="padding:4px 10px;margin-top:12px"><table><tr><th>اللاعب</th>' + h.rl.map((r) => '<th class="lt">' + rLabel(h.kind, r.l) + '</th>').join('') + '<th>المجموع</th></tr>' +
        [['me', rows.find((p) => !p.bot)], ['bot', rows.find((p) => p.bot)]].map(([k, p]) => p ? '<tr><td>' + esc(p.name) + '</td>' + h.rl.map((r) => '<td>' + (r[k] || 0) + '</td>').join('') + '<td><b>' + p.score + '</b></td></tr>' : '').join('') + '</table></div>' : '') +
        '<button class="link-btn primary" id="hAgain">' + IC.play + 'العب مرة ثانية</button><button class="link-btn" id="hShare">' + IC.share + 'شارك النتيجة</button><button class="link-btn danger" id="hDel">احذفها من سجلّي</button>', () => {
        $('#hAgain').onclick = () => { closeSheet(); soloStart(h.kind, h.lv || 'mid', (S.soloLast && S.soloLast[h.kind] && S.soloLast[h.kind].rounds) || 10); };
        $('#hShare').onclick = () => shareResult(0, h.name, rows);
        $('#hDel').onclick = () => confirmSheet('تحذفها من سجلّك؟', 'تنحذف من سجلّك وملفك.', 'احذف', () => {
          if (S.prof && S.prof.tok) api('/me', { a: 'paperdel', tok: S.prof.tok, pid: h.pid });
          const i = S.games.indexOf(h); if (i >= 0) S.games.splice(i, 1); save(); renderHistory();
        }, true);
      });
      return;
    }
    const live = !h.paper && h.status !== 'done' && !h.kicked;
    sheet(head + (rows.length ? podiumHTML(rows) : '') + '<div id="hDet"></div>' +
      (live ? '<button class="link-btn primary" id="hGo">ارجع للعبة</button>' : '') +
      (rows.length ? '<button class="link-btn" id="hShare">' + IC.share + 'شارك النتيجة</button>' : '') +
      (!h.paper && h.host ? '<button class="link-btn" id="hRen">غيّر الاسم</button>' : '') +
      (!live ? '<button class="link-btn" id="hAgain">العب مرة ثانية بنفس الإعدادات</button>' : '') +
      (h.paper || h.t ? '<button class="link-btn danger" id="hDel">احذفها من سجلّي</button>' : ''), async () => {
      if ($('#hGo')) $('#hGo').onclick = () => { closeSheet(); if (h.t) enterGame(h.g, h.t, h.me, null, true); else if (h.code) joinLive({ id: h.g, code: h.code }); };
      if ($('#hShare')) $('#hShare').onclick = () => shareResult(h.paper ? 0 : h.g, h.name, rows, h.paper ? (h.letters || '').split('').map((l) => ({ letter: l })) : kindOf(h) === 'harf' ? h.rounds_d : null);
      if ($('#hRen')) $('#hRen').onclick = () => sheet('<h2>اسم اللعبة</h2><input class="tin" id="rnName" maxlength="40" value="' + esc(h.name) + '"><button class="link-btn primary" id="rnGo">حفظ</button>', () => {
        $('#rnGo').onclick = async () => { const n = $('#rnName').value.trim(); if (!n) return; const r = await api('/act', { g: h.g, t: h.t, a: 'rename', name: n }); if (r.error) { toast(errText(r.error)); return; } h.name = n; save(); closeSheet(); renderHistory(); };
      });
      if ($('#hAgain')) $('#hAgain').onclick = () => { closeSheet(); if (h.paper) openPaperSetup(h); else openCreate(h.settings || (kindOf(h) === 'harf' ? S.last : null), kindOf(h)); };
      if ($('#hDel')) $('#hDel').onclick = () => confirmSheet('تحذفها من سجلّك؟', 'تنحذف من سجلّك وملفك. اللعبة نفسها تبقى عند اللي لعبوها معك.', 'احذف', () => {
        if (S.prof && S.prof.tok) api('/me', h.paper ? { a: 'paperdel', tok: S.prof.tok, pid: h.pid } : { a: 'hide', tok: S.prof.tok, g: h.g });
        const i = S.games.indexOf(h); if (i >= 0) S.games.splice(i, 1);
        if (S.active && S.active.g === h.g) S.active = null;
        save(); renderHistory();
      }, true);
      if (h.paper) { $('#hDet').innerHTML = h.letters ? '<p style="text-align:center;margin-top:12px">الحروف: <b class="fd">' + h.letters.split('').map(showL).join(' ') + '</b></p>' : ''; return; }
      $('#hDet').innerHTML = '<p class="wait dots">نجيب التفاصيل</p>';
      const d = await api('/game?g=' + h.g + (h.t ? '&t=' + encodeURIComponent(h.t) : '&ptok=' + encodeURIComponent((S.prof && S.prof.tok) || '')));
      const box = $('#hDet'); if (!box) return;
      if (d.error) { box.innerHTML = '<p class="wait">' + (d.error === 'net' ? 'التفاصيل تحتاج إنترنت' : 'ما قدرنا نجيب التفاصيل') + '</p>'; return; }
      h.settings = d.game.settings; h.rounds_d = d.rounds; save();
      const pl = d.players.filter((p) => p.gone !== 2);
      if (kindOf(d.game) !== 'harf') {
        const k = d.game.kind, byR = {};
        (d.moves || []).forEach((m) => { (byR[m.round] = byR[m.round] || []).push(m); });
        box.innerHTML = roundsGrid(d.rounds, pl.slice().sort((a, b) => b.score - a.score), k) +
          (d.rounds || []).map((r) => {
            const lab = String(r.letter || '').split('|');
            const title = k === 'race' ? lab[1] + ' بحرف <span class="fd" style="color:var(--accent)">' + showL(lab[0]) + '</span>' : k === 'emoji' ? esc(lab[0]) + ' · ' + esc(lab[1] || '') : 'كلمة السر: <b>' + esc(lab[0]) + '</b>';
            const ms = byR[r.round] || [];
            const lines = k === 'word'
              ? pl.map((p) => { const mine = ms.filter((m) => m.player === p.id).sort((a, b) => a.n - b.n); if (!mine.length) return ''; const win = mine.find((m) => m.res === '2222'); return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0"><span>' + esc(p.name) + ': ' + (win ? 'حلها بـ' + win.n : 'ما حلها') + '</span>' + miniHTML(mine.map((m) => ({ p: m.res }))) + '</div>'; }).join('')
              : ms.filter((m) => m.n === 0).map((m) => { const p = pl.find((x) => x.id === m.player) || { name: '؟' }; return '<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0"><span>' + esc(p.name) + ': <b>' + esc(m.txt) + '</b></span><span style="color:var(--dim);font-size:13px">' + secs(m.t) + ' ث · +' + ((r.scores || {})[m.player] || 0) + '</span></div>'; }).join('');
            return '<details class="gl" style="margin-top:10px;padding:10px 14px"><summary style="font-weight:700;cursor:pointer">' + r.round + '. ' + title + '</summary>' + (lines || '<p class="wait" style="margin:6px 0">ولا أحد جاوب</p>') + '</details>';
          }).join('');
        return;
      }
      const byRound = {};
      (d.answers || []).forEach((a) => { (byRound[a.round] = byRound[a.round] || []).push(a); });
      box.innerHTML = roundsGrid(d.rounds, pl.slice().sort((a, b) => b.score - a.score)) +
        (d.rounds || []).map((r) => '<details class="gl" style="margin-top:10px;padding:10px 14px"><summary style="font-weight:700;cursor:pointer">الجولة ' + r.round + ' · حرف <span class="fd" style="color:var(--accent)">' + showL(r.letter) + '</span></summary>' +
          d.game.settings.cats.map((c, ci) => '<div style="margin-top:8px"><div style="font-size:13px;color:var(--dim);font-weight:600">' + esc(c) + '</div>' +
            (byRound[r.round] || []).map((a) => { const p = pl.find((x) => x.id === a.player) || { name: '؟' }; const t = a.txt[ci] || ''; const rs = a.res ? a.res[ci] : null; return t ? '<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0"><span>' + esc(p.name) + ': <b>' + esc(t) + '</b></span><span class="st ' + (rs ? rs[0] : 'empty') + '" style="padding:2px 8px;font-size:12px">' + (rs ? '+' + rs[1] : '') + '</span></div>' : ''; }).join('') + '</div>').join('') + '</details>').join('');
    });
  }

  /* ================= اللعب على ورقة ================= */
  let P = null, paperT = 0, paperSyncT = 0;
  function openPaperSetup(prev) {
    const names = (prev && prev.players ? prev.players.map((p) => p.name) : [S.name || '']).filter(Boolean);
    const st = Object.assign({}, DEF, (prev && prev.settings) || S.last || {});
    sheet('<h2>إنسان حيوان · على ورقة</h2><p>كل واحد يكتب في ورقة، والتطبيق يطلع الحرف ويشغّل الوقت ويجمع النقاط.</p>' +
      '<label class="flabel" for="ppName">اسم اللعبة</label><input class="tin" id="ppName" maxlength="40" placeholder="مثلاً: كشتة البر">' +
      '<div class="flabel">اللاعبين</div><div class="chips" id="ppPl"></div>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><input class="tin" id="ppAdd" maxlength="20" placeholder="اسم لاعب" enterkeyhint="done"><button class="link-btn" id="ppAddB" style="margin:0;width:auto;padding:0 18px">إضافة</button></div>' +
      '<div class="flabel">عدد الجولات</div><div class="seg wide" id="cgRounds">' + ROUNDS.map((n) => '<button type="button" data-v="' + n + '" class="' + (n === st.rounds ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<div class="flabel">وقت الجولة (ثانية)</div><div class="seg wide" id="cgTime">' + TIMES.map((n) => '<button type="button" data-v="' + n + '" class="' + (n === st.time ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<div class="set" style="margin-top:12px"><div><span class="lbl">الحروف الصعبة<small>ث ذ ض ظ غ</small></span><button type="button" class="switch" role="switch" id="cgHard" aria-checked="' + !!st.hard + '" aria-label="الحروف الصعبة"></button></div></div>' +
      '<div class="err" id="ppErr"></div><button class="link-btn primary" id="ppGo">ابدأ</button>', (root) => {
      const list = names.slice();
      const draw = () => { $('#ppPl').innerHTML = list.map((n, i) => '<button class="chip" data-i="' + i + '">' + esc(n) + ' ✕</button>').join('') || '<span class="sub" style="font-size:13px;color:var(--dim)">أضف اللاعبين</span>'; $$('#ppPl button').forEach((b) => (b.onclick = () => { list.splice(+b.dataset.i, 1); draw(); })); };
      const add = () => { const v = $('#ppAdd').value.trim().slice(0, 20); if (!v) return; if (list.length >= 12) { toast('أكثر شي ١٢ لاعب'); return; } list.push(v); $('#ppAdd').value = ''; draw(); $('#ppAdd').focus(); };
      draw();
      $('#ppAddB').onclick = add;
      $('#ppAdd').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      ['cgRounds', 'cgTime'].forEach((id) => $$('#' + id + ' button', root).forEach((b) => (b.onclick = () => $$('#' + id + ' button', root).forEach((x) => x.classList.toggle('on', x === b)))));
      $('#cgHard').onclick = (e) => { const b = e.currentTarget; b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); };
      $('#ppGo').onclick = () => {
        if ($('#ppAdd').value.trim()) add();
        if (!list.length) { $('#ppErr').textContent = 'أضف لاعب واحد على الأقل'; return; }
        S.paperN = (S.paperN || 0) + 1; save();
        P = { pid: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n: S.paperN, name: $('#ppName').value.trim() || 'ورقة ' + S.paperN, created: Date.now(), players: list.map((n, i) => ({ name: n, color: i % COLORS.length, score: 0 })),
          settings: { rounds: +$('#cgRounds .on').dataset.v, time: +$('#cgTime .on').dataset.v, hard: $('#cgHard').getAttribute('aria-checked') === 'true', cats: st.cats },
          round: 0, used: '', letter: '', phase: 'spin', ends: 0, pts: [] };
        closeSheet(); show('paper'); paperNext();
      };
    });
  }
  function pTop(extra) { return '<header class="gtop"><div class="gr"><button class="icb" id="ppBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>' + esc(P.name) + '</b><small>على ورقة</small></div><span class="rchip">' + (P.phase === 'done' ? 'انتهت' : 'الجولة ' + P.round + ' من ' + P.settings.rounds) + '</span></div>' + (extra ? '<div class="gx">' + extra + '</div>' : '') + '</header>'; }
  function pBind() { $('#ppBack').onclick = () => { if (P.phase === 'done') { P = null; show('home'); return; } confirmSheet('تطلع من اللعبة؟', 'النقاط اللي سجلتها تنحفظ في السجل.', 'اطلع', () => { paperSave(); P = null; clearInterval(paperT); show('home'); }); }; }
  function paperNext() {
    if (P.round >= P.settings.rounds) return paperDone();
    const pool = (EASY + (P.settings.hard ? HARD : '')).split('').filter((c) => !P.used.includes(c));
    if (!pool.length) return paperDone();
    P.round++; P.letter = pool[Math.floor(Math.random() * pool.length)]; P.used += P.letter; P.phase = 'spin';
    const t0 = Date.now();
    $('#v-paper').innerHTML = pTop() + '<div class="spin"><div class="lbl">الجولة ' + P.round + ' من ' + P.settings.rounds + '</div><div class="wheel"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/></svg><div class="bigtile" id="bt">؟</div></div><div class="lname" id="ln">&nbsp;</div><div class="cd" id="cd"></div></div>';
    pBind();
    clearInterval(paperT);
    let shown = false, cdl = -1;
    paperT = setInterval(() => {
      const el = Date.now() - t0, bt = $('#bt'); if (!bt) { clearInterval(paperT); return; }
      if (el < 3200) { bt.textContent = showL(pool[Math.floor(Math.random() * pool.length)]); SND.spin(); return; }
      if (!shown) { shown = true; bt.textContent = showL(P.letter); bt.classList.add('pop'); $('#ln').textContent = 'حرف ' + LNAME[P.letter]; SND.ding(); vib(60); }
      const n = Math.ceil((6500 - el) / 1000);
      if (n !== cdl && n >= 1 && n <= 3) { cdl = n; $('#cd').textContent = n; SND.tick(); }
      if (el >= 6500) { clearInterval(paperT); SND.go(); paperWrite(); }
    }, 90);
  }
  function paperWrite() {
    P.phase = 'write'; P.ends = Date.now() + P.settings.time * 1000;
    $('#v-paper').innerHTML = pTop() + '<div class="gl phead"><span class="ptile">' + showL(P.letter) + '</span><span class="pm"><b>حرف ' + LNAME[P.letter] + '</b><small>' + esc(P.settings.cats.join(' · ')) + '</small></span></div>' +
      '<div class="bigtimer"><svg viewBox="0 0 100 100"><circle class="tb" cx="50" cy="50" r="44"/><circle class="tf" id="ptf" cx="50" cy="50" r="44" stroke-dasharray="276.5" stroke-dashoffset="0"/></svg><b id="ptn"></b></div>' +
      '<button class="link-btn primary" id="ppStop">ستوب!</button>';
    pBind();
    const stop = () => { clearInterval(paperT); SND.stop(); vib(120); paperScore(); };
    $('#ppStop').onclick = stop;
    let last = -1;
    clearInterval(paperT);
    paperT = setInterval(() => {
      const left = P.ends - Date.now(), f = $('#ptf'); if (!f) { clearInterval(paperT); return; }
      f.style.strokeDashoffset = (276.5 * (1 - Math.max(0, left) / (P.settings.time * 1000))).toFixed(1);
      const s = Math.max(0, Math.ceil(left / 1000)); $('#ptn').textContent = s;
      if (s !== last) { last = s; if (s <= 5 && s >= 1) SND.tick(); }
      if (left <= 0) stop();
    }, 250);
  }
  function paperScore() {
    P.phase = 'score';
    const max = P.settings.cats.length * 10, cur = P.players.map(() => 0);
    $('#v-paper').innerHTML = pTop() + '<div class="gl phead"><span class="ptile sm">' + showL(P.letter) + '</span><span class="pm"><b>نقاط الجولة</b><small>فريدة ١٠ · مكررة ٥ · غلط أو فاضية صفر</small></span></div>' +
      '<div class="pls">' + P.players.map((p, i) => '<div class="pl">' + av(p.name, p.color) + '<span class="pn"><b>' + esc(p.name) + '</b><small>المجموع ' + p.score + '</small></span><span class="step"><button data-i="' + i + '" data-d="-5" aria-label="ناقص ٥">−</button><output id="po' + i + '">0</output><button data-i="' + i + '" data-d="5" aria-label="زائد ٥">+</button></span></div>').join('') + '</div>' +
      '<div class="stickb"><button class="link-btn primary" id="ppNext">' + (P.round >= P.settings.rounds ? 'النتيجة النهائية' : 'الجولة الجاية') + '</button></div>' + (P.round < P.settings.rounds ? '<button class="txt-btn" id="ppEnd" style="display:block;margin:6px auto 0">إنهاء اللعبة هنا</button>' : '');
    pBind();
    $$('.step button').forEach((b) => (b.onclick = () => { const i = +b.dataset.i; cur[i] = Math.max(0, Math.min(max, cur[i] + +b.dataset.d)); $('#po' + i).textContent = cur[i]; SND.pop(); }));
    const commit = () => { P.players.forEach((p, i) => { p.score += cur[i]; }); P.pts.push({ letter: P.letter, pts: cur.slice() }); paperSave(); };
    $('#ppNext').onclick = () => { commit(); paperNext(); };
    if ($('#ppEnd')) $('#ppEnd').onclick = () => { commit(); paperDone(); };
  }
  function paperSave() {
    let h = S.games.find((x) => x.paper && x.pid === P.pid);
    if (!h) { h = { paper: true, pid: P.pid, n: P.n, created: P.created }; S.games.unshift(h); }
    const ps = P.players.slice().sort((a, b) => b.score - a.score), top = ps[0] ? ps[0].score : 0;
    Object.assign(h, { name: P.name, status: 'done', players: P.players.map((p) => ({ name: p.name, color: p.color, score: p.score })), letters: P.pts.map((x) => x.letter).join(''), rounds: P.pts.length, settings: P.settings, winners: top ? ps.filter((p) => p.score === top).map((p) => p.name) : [], finished: Date.now(), synced: false });
    save();
    clearTimeout(paperSyncT); paperSyncT = setTimeout(() => syncMe(), 2000);
  }
  function paperDone() {
    clearInterval(paperT); P.phase = 'done'; paperSave();
    const ps = P.players.slice().sort((a, b) => b.score - a.score);
    let rank = 0, prev = null; const rows = ps.map((p, i) => { if (p.score !== prev) { rank = i + 1; prev = p.score; } return Object.assign({ rank }, p); });
    const win = rows.filter((r) => r.rank === 1 && r.score > 0);
    $('#v-paper').innerHTML = pTop('<div class="win-t">انتهت اللعبة</div><div class="win-n">' + (win.length ? 'الفايز: ' + esc(win.map((w) => w.name).join(' و ')) : 'نعيدها؟') + '</div>') +
      podiumHTML(rows) + '<div class="gl tbl">' + rows.map((p) => '<div class="tr"><span class="rk">' + p.rank + '</span><span class="who">' + av(p.name, p.color, 'sm') + '<b>' + esc(p.name) + '</b></span><span></span><span class="tot">' + p.score + '</span></div>').join('') + '</div>' +
      '<p class="wait">انحفظت في السجل: ورقة ' + P.n + ' · ' + esc(P.name) + '</p><button class="link-btn primary" id="ppShare">' + IC.share + 'شارك النتيجة</button><button class="link-btn" id="ppHome">الرئيسية</button>';
    pBind(); SND.win(); confetti(); askSaveCode(3500);
    const n = P.name, letters = P.pts.map((x) => ({ letter: x.letter }));
    $('#ppShare').onclick = () => shareResult(0, n, rows, letters);
    $('#ppHome').onclick = () => { P = null; show('home'); };
  }

  /* ================= ملفي: رمز ٨ أرقام ونسخة احتياطية ================= */
  const fmtCode = (c) => String(c || '').replace(/^(\d{4})(\d{4})$/, '$1 $2');
  const ptok = () => (S.prof && S.prof.tok) || '';
  async function ensureProfile() {
    if (S.prof && S.prof.tok) return true;
    const r = await api('/me', { a: 'new', name: S.name, color: S.color });
    if (r.error) return false;
    S.prof = { tok: r.tok, code: r.code, id: r.id, saved: false, handle: r.handle || '' };
    save();
    return true;
  }
  function paperData(x) { const d = Object.assign({}, x); delete d.synced; return d; }
  let syncBusy = false, syncAgain = false, lastSync = 0;
  async function syncMe() {
    if (syncBusy) { syncAgain = true; return; }
    syncBusy = true;
    try {
      if (!(await ensureProfile())) return;
      const games = S.games.filter((x) => !x.paper && x.t && !x.synced);
      const paper = S.games.filter((x) => (x.paper || x.solo) && !x.synced);
      paper.forEach((x) => { if (!x.pid) x.pid = 'p' + (x.created || Date.now()).toString(36) + (x.n || ''); });
      const pl = paper.map((x) => ({ pid: x.pid, data: JSON.stringify(paperData(x)) }));
      const W = S.wd && !S.wd.synced ? S.wd : null;
      if (W) pl.push({ pid: 'wstats', data: JSON.stringify(Object.assign({}, W, { synced: undefined })) });
      const r = await api('/me', { a: 'sync', tok: ptok(), name: S.name, color: S.color, games: games.map((x) => ({ g: x.g, t: x.t })), paper: pl });
      if (r.error === 'auth') { S.prof = null; save(); syncAgain = true; return; }
      if (r.error) return;
      games.concat(paper).forEach((x) => { x.synced = true; });
      if (W) W.synced = true;
      lastSync = Date.now();
      applyMe(r);
      if (!S.prof.asked && S.games.length) askSaveCode(1200);
    } finally { syncBusy = false; if (syncAgain) { syncAgain = false; setTimeout(syncMe, 300); } }
  }
  function applyMe(r) {
    if (!r || !r.profile) return;
    S.prof.code = r.profile.code; S.prof.id = r.profile.id; if (r.profile.handle) S.prof.handle = r.profile.handle;
    if (!S.name && r.profile.name) { S.name = r.profile.name; S.color = r.profile.color || 0; }
    S.grp = r.group || null; S.live = r.live || [];
    S.sg = S.grp ? r.games.filter((x) => x.grp === S.grp.id) : [];
    for (const x of r.games) {
      if (!x.t) continue;
      let h = hist(x.g);
      if (!h) { h = { g: x.g }; S.games.push(h); }
      Object.assign(h, { t: x.t, me: x.me, name: x.name, status: x.status, host: x.host, letters: x.letters, rounds: x.rounds, winners: x.winners, finished: x.finished, kind: x.kind || 'harf',
        created: x.created, settings: x.settings, code: x.code, grp: x.grp, synced: true, players: x.players.map((p) => ({ id: p.id, name: p.name, color: p.color, score: p.score })) });
      if (x.status === 'done' && S.active && S.active.g === x.g && G.g !== x.g) S.active = null;
    }
    for (const pp of r.paper || []) {
      let d; try { d = JSON.parse(pp.data); } catch (e) { continue; }
      if (pp.pid === 'wstats') { if (d) mergeWd(d, true); continue; }
      if (S.games.some((x) => (x.paper || x.solo) && x.pid === pp.pid)) continue;
      d.pid = pp.pid; if (!d.solo) d.paper = true; d.synced = true; S.games.push(d);
      if (d.solo) S.soloN = Math.max(S.soloN || 0, d.n || 0); else S.paperN = Math.max(S.paperN || 0, d.n || 0);
    }
    S.games.sort((a, b) => (b.created || 0) - (a.created || 0));
    save();
    if (current === 'home') renderHome();
    else if (current === 'history') renderHistory();
    else if (current === 'settings') renderSettings();
  }

  function codeSheet(ask) {
    if (!S.prof || !S.prof.code) { toast('ما فيه اتصال، جرّب بعد شوي'); syncMe(); return; }
    sheet('<div class="ab-hero"><span class="bi-big">' + IC.group.replace('viewBox', 'width="34" height="34" viewBox') + '</span><h2>' + (ask ? 'احفظ رمز ملفك' : 'رمز ملفي') + '</h2></div>' +
      '<div class="bigcode ltr" id="cdCode">' + fmtCode(S.prof.code) + '</div>' +
      '<p style="text-align:center">بهالرمز ترجع كل ألعابك وألعاب الورقة وقروبك، لو غيّرت جوالك أو حذفت التطبيق أو لعبت من جهاز ثاني. احفظه في مكان آمن ولا تعطيه أحد.</p>' +
      '<div class="row2"><button class="link-btn" id="cdCopy">' + IC.copy + 'نسخ</button><button class="link-btn" id="cdImg">' + IC.share + 'احفظه صورة</button></div>' +
      '<button class="link-btn primary" id="cdOk">' + (S.prof.saved ? 'تم' : 'حفظته ✓') + '</button>' +
      (!ask ? '<button class="txt-btn" id="cdRestore" style="display:block;margin:8px auto 0">عندي رمز ثاني؟ استرجع ملفي</button>' : ''), () => {
      $('#cdCopy').onclick = async () => { try { await navigator.clipboard.writeText(S.prof.code); toast('انسخ الرمز'); } catch (e) { toast(S.prof.code); } };
      $('#cdImg').onclick = codeImage;
      $('#cdOk').onclick = () => { S.prof.saved = true; S.prof.asked = true; save(); closeSheet(); if (current === 'settings') renderSettings(); };
      if ($('#cdRestore')) $('#cdRestore').onclick = () => restoreSheet();
    }, () => { S.prof.asked = true; save(); });
  }
  let askT = 0;
  function askSaveCode(delay) {
    if (!S.prof || S.prof.saved || S.prof.asked) return;
    clearTimeout(askT);
    // ما يغطي اللعب ولا النتيجة: ينتظر لين ترجع للرئيسية أو السجل أو الإعدادات
    const tryAsk = () => {
      if (!S.prof || S.prof.asked || S.prof.saved) return;
      if (current === 'game' || current === 'paper' || current === 'solo' || $('#sheetBg').classList.contains('on') || !$('#gate').hidden) { askT = setTimeout(tryAsk, 2000); return; }
      codeSheet(true);
    };
    askT = setTimeout(tryAsk, delay || 1500);
  }
  /* صورة فيها الرمز تنحفظ في الصور */
  async function codeImage() {
    try {
      const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
      const x = c.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 400, 1350); gr.addColorStop(0, '#16A08F'); gr.addColorStop(0.5, '#0F7A71'); gr.addColorStop(1, '#0A5953');
      x.fillStyle = gr; x.fillRect(0, 0, 1080, 1350);
      x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 4;
      [[90, 120, 120, -0.2], [880, 160, 90, 0.18], [140, 1080, 100, 0.25], [860, 1040, 130, -0.12], [520, 70, 60, 0.1]].forEach(([a, b, w, r]) => { x.save(); x.translate(a, b); x.rotate(r); x.beginPath(); x.roundRect(-w / 2, -w / 2, w, w, w * 0.26); x.stroke(); x.restore(); });
      const tiles = [['ف', '#FFF4E2', '#C9590A', 380], ['ر', '#FFF4E2', '#C9590A', 540], ['ح', '#F5841F', '#ffffff', 700]];
      tiles.forEach(([ch, bg, fg, cx]) => { x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.roundRect(cx - 70, 260, 140, 140, 36); x.fill(); x.fillStyle = bg; x.beginPath(); x.roundRect(cx - 70, 248, 140, 140, 36); x.fill();
        x.fillStyle = fg; x.font = '800 96px "Baloo Bhaijaan 2","IBM Plex Sans Arabic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, cx, 330); });
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.direction = 'rtl';
      x.font = '700 64px "IBM Plex Sans Arabic",sans-serif'; x.fillText('رمز ملفي في حرف', 540, 520);
      x.fillStyle = '#FFF8EE'; x.beginPath(); x.roundRect(120, 600, 840, 230, 48); x.fill();
      x.fillStyle = '#0B5F58'; x.direction = 'ltr'; x.font = '800 150px -apple-system,"SF Pro Rounded",system-ui,sans-serif'; x.fillText(fmtCode(S.prof.code), 540, 718);
      x.direction = 'rtl'; x.fillStyle = 'rgba(255,255,255,.95)'; x.font = '500 40px "IBM Plex Sans Arabic",sans-serif';
      x.fillText('يرجّع كل ألعابك وقروبك على أي جهاز', 540, 920); x.fillText('الإعدادات ← استرجاع ملفي', 540, 980);
      x.fillStyle = '#F26B1D'; x.beginPath(); x.roundRect(390, 1170, 300, 76, 38); x.fill();
      x.fillStyle = '#fff'; x.direction = 'ltr'; x.font = '700 38px "IBM Plex Sans Arabic",sans-serif'; x.fillText('WAMD ARC', 540, 1210);
      x.fillStyle = 'rgba(255,255,255,.85)'; x.font = '400 30px Montserrat,system-ui,sans-serif'; x.fillText('harf.wamdarc.com', 540, 1290);
      const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
      const file = new File([blob], 'harf-code-' + S.prof.code + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    } catch (e) { toast('ما قدرنا نسوي الصورة، انسخ الرمز'); }
  }
  function restoreSheet(code, browser) {
    sheet('<h2>' + (browser ? 'اربط ألعابك بتطبيقك' : 'استرجاع ملفي') + '</h2>' +
      '<p>' + (browser ? 'تلعب من المتصفح، وألعابك هنا محفوظة لحالها. افتح تطبيق حرف ← الإعدادات ← «رمز ملفي»، واكتب الرمز هنا. تنضم كل ألعابك في ملف واحد.' : 'اكتب رمز ملفك (٨ أرقام). ترجع كل ألعابك وقروبك، والألعاب اللي على هالجهاز تنضاف معها.') + '</p>' +
      '<input class="tin codein" id="rsCode" inputmode="numeric" maxlength="9" placeholder="--------" value="' + esc(code || '') + '">' +
      '<div class="err" id="rsErr"></div><button class="link-btn primary" id="rsGo">' + (browser ? 'اربط' : 'استرجع') + '</button>', () => {
      const inp = $('#rsCode');
      inp.addEventListener('input', () => { const v = inp.value.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').slice(0, 8); if (inp.value !== v) inp.value = v; $('#rsErr').textContent = ''; });
      setTimeout(() => inp.focus(), 250);
      $('#rsGo').onclick = async (e) => {
        const c = inp.value.replace(/\D/g, '');
        if (c.length !== 8) { $('#rsErr').textContent = 'الرمز ٨ أرقام'; return; }
        if (S.prof && c === S.prof.code) { $('#rsErr').textContent = 'هذا رمز ملفك الحالي'; return; }
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'لحظة…';
        const r = await restoreCode(c);
        btn.disabled = false; btn.textContent = browser ? 'اربط' : 'استرجع';
        if (r.error) { $('#rsErr').textContent = r.error === 'isgroup' ? 'هذا رمز قروب، تدخله من «قروب اللعب»' : r.error === 'nocode' ? 'ما لقينا ملف بهالرمز، تأكد منه' : errText(r.error); return; }
        closeSheet(); SND.pop();
        toast('رجع ملفك: ' + S.games.length + ' لعبة' + (S.grp ? ' · قروب ' + S.grp.name : ''));
      };
    });
  }
  async function restoreCode(code) {
    await ensureProfile();
    const r = await api('/restore', { code, tok: ptok() });
    if (r.error) return r;
    S.prof = { tok: r.tok, code: r.profile.code, id: r.profile.id, saved: true, asked: true };
    save();
    applyMe(r);
    await syncMe();
    return r;
  }
  /* نسخة احتياطية: ملف فيه كل سجلّك ورمز ملفك */
  /* إحصائيات كلمة السر من جهاز ثاني أو نسخة: نخلي الأكثر لعباً، وأيام «كلمة اليوم» تنجمع من الاثنين */
  function mergeWd(d, fromServer) {
    const loc = S.wd, base = !loc || (d.played || 0) > (loc.played || 0) ? Object.assign({}, d) : loc;
    const days = Object.assign({}, d.days || {}, (loc && loc.days) || {});
    base.days = days;
    base.synced = fromServer && base !== loc && Object.keys(days).length === Object.keys(d.days || {}).length;
    if (!fromServer) base.synced = false;
    S.wd = base;
  }
  function backupData() {
    const d = new Date();
    return { app: 'harf', v: VERSION, date: d.toISOString(), prof: S.prof ? { code: S.prof.code } : null, name: S.name, color: S.color, wd: S.wd ? Object.assign({}, S.wd, { synced: undefined }) : null, games: S.games.map((x) => { const y = Object.assign({}, x); delete y.synced; return y; }) };
  }
  /* دمج نسخة (ملف أو درايف) مع اللي عندي: الألعاب الناقصة تنضاف، ورمز الملف يسترجع لو مختلف */
  async function mergeBackup(b, withProf) {
    let added = 0;
    for (const x of b.games || []) {
      if (!x || typeof x !== 'object') continue;
      if (x.paper || x.solo) { if (!x.pid) x.pid = 'p' + (x.created || 0).toString(36) + (x.n || ''); if (S.games.some((y) => (y.paper || y.solo) && y.pid === x.pid)) continue; }
      else if (!x.g || hist(x.g)) continue;
      x.synced = false; S.games.push(x); added++;
    }
    if (added) S.games.sort((a, c) => (c.created || 0) - (a.created || 0));
    if (!S.name && b.name) { S.name = b.name; S.color = b.color || 0; }
    if (b.wd) mergeWd(b.wd, false);
    save();
    if (withProf && b.prof && b.prof.code && (!S.prof || S.prof.code !== b.prof.code)) { const r = await restoreCode(b.prof.code); if (r.error && r.error !== 'nocode') toast(errText(r.error)); }
    return added;
  }
  async function exportBackup() {
    const d = new Date(), day = d.toISOString().slice(0, 10);
    const data = backupData();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const file = new File([blob], 'harf-backup-' + day + '.json', { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'نسخة حرف الاحتياطية' }); toastLater(); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toastLater();
  }
  function toastLater() { S.backupAt = Date.now(); save(); if (current === 'settings') renderSettings(); }
  function importBackup() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      let b; try { b = JSON.parse(await f.text()); } catch (e) { toast('الملف مو نسخة حرف'); return; }
      if (!b || b.app !== 'harf' || !Array.isArray(b.games)) { toast('الملف مو نسخة حرف'); return; }
      const added = await mergeBackup(b, true);
      await syncMe();
      toast(added ? 'رجعت ' + added + ' لعبة من النسخة' : 'كل ألعاب النسخة موجودة عندك');
      renderSettings();
    };
    inp.click();
  }

  /* ================= نقاطي: النجوم ⭐ والصدارة ورمز اللاعب =================
     النجوم تنحسب بنفس القواعد في data.js (التطبيق والسيرفر):
     الجماعية حسب ترتيبك، لحالك حسب النتيجة والمستوى، وكلمة اليوم حسب المحاولات. */
  const RANKN = ['الأول', 'الثاني', 'الثالث'];
  const STAR = '⭐';
  const handle = () => (S.prof && S.prof.handle) || '';
  function myEntries() {
    const out = [];
    for (const h of S.games) {
      if (h.paper) continue;
      if (h.solo) {
        const me = (h.players || []).find((p) => !p.bot), bot = (h.players || []).find((p) => p.bot);
        if (!me || !bot) continue;
        out.push({ type: 'solo', h, kind: kindOf(h), t: h.finished || h.created || 0, stars: HD.soloStars(h.lv, me.score, bot.score), res: me.score > bot.score ? 'win' : me.score === bot.score ? 'tie' : 'loss', score: me.score, other: bot.score });
        continue;
      }
      if (h.status !== 'done' || !h.rounds || h.kicked) continue;
      const ps = h.players || [], me = ps.find((p) => p.id === h.me);
      if (!me) continue;
      const top = Math.max(0, ...ps.map((p) => p.score)), rank = 1 + ps.filter((p) => p.score > me.score).length;
      out.push({ type: 'multi', h, kind: kindOf(h), t: h.finished || h.created || 0, stars: HD.rankStars(rank, ps.length, top), rank, n: ps.length, top, score: me.score, with: ps.filter((p) => p.id !== h.me) });
    }
    const days = (S.wd && S.wd.days) || {};
    for (const d of Object.keys(days)) out.push({ type: 'daily', kind: 'word', day: +d, t: +d * 864e5 + 9 * 3600e3, tries: days[d], stars: HD.wordStars(days[d]) });
    return out.sort((a, b) => b.t - a.t);
  }
  const sumStars = (E) => E.reduce((n, e) => n + e.stars, 0);
  const starsTxt = (n) => (n > 0 ? '+' : '') + n;
  let bdScope = 'all', peAll = false;
  function renderPoints() {
    const E = myEntries(), total = sumStars(E), week = sumStars(E.filter((e) => e.t >= Date.now() - 7 * 864e5)), L = HD.level(total);
    const pct = L.next ? Math.max(3, Math.round(100 * (total - L.from) / (L.to - L.from))) : 100;
    const list = peAll ? E : E.slice(0, 15);
    $('#ptsBox').innerHTML =
      '<div class="gl lvc"><div class="lvt"><span class="lvtile">' + showL(L.l) + '</span><small>المستوى ' + L.i + '</small></div>' +
        '<div class="lvm"><div class="st"><b class="ltr">' + total + '</b><span>نجمة ' + STAR + '</span></div>' + (week ? '<span class="wk">+' + week + ' آخر ٧ أيام</span>' : '') +
        '<div class="lvbar"><i style="width:' + pct + '%"></i></div><small>' + (L.next ? 'باقي ' + (L.to - total) + ' نجمة على مستوى «' + showL(L.next) + '»' : 'وصلت آخر مستوى «ي» 👑') + '</small></div></div>' +
      '<div class="gl idc"><span class="k"><small>رمز اللاعب</small><span class="hid" id="ptHandle">' + (handle() || '…') + '</span></span>' +
        '<button class="icb2" id="ptCopy" aria-label="نسخ الرمز"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg></button>' +
        '<button class="icb2" id="ptShare" aria-label="مشاركة الرمز">' + IC.share + '</button></div>' +
      '<div class="gl brd"><div class="brh"><h2>الصدارة</h2><span class="seg" id="bdSeg"><button data-v="week" class="' + (bdScope === 'week' ? 'on' : '') + '">آخر ٧ أيام</button><button data-v="all" class="' + (bdScope === 'all' ? 'on' : '') + '">الكل</button></span></div>' +
        '<div id="ptBoard"></div><button class="link-btn" id="ptAdd">' + IC.group + 'أضف أحد برمزه</button></div>' +
      '<button class="link-btn" id="ptRules">كيف أجمع النجوم؟</button>' +
      '<div class="sech"><span>ألعابي ونجومي</span>' + (E.length > 15 ? '<button id="peMore">' + (peAll ? 'أقل' : 'الكل (' + E.length + ')') + '</button>' : '') + '</div>' +
      (list.length ? list.map((e, i) => peRow(e, i)).join('') : '<div class="gl empty" style="margin-top:8px">ما جمعت نجوم للحين. العب أي لعبة لحالك أو مع جماعتك وتطلع هنا.</div>');
    $('#ptCopy').onclick = () => copyHandle();
    $('#ptShare').onclick = () => shareHandle();
    $$('#bdSeg button').forEach((b) => (b.onclick = () => { bdScope = b.dataset.v; $$('#bdSeg button').forEach((x) => x.classList.toggle('on', x === b)); drawBoard(); }));
    $('#ptAdd').onclick = () => addFriendSheet('');
    $('#ptRules').onclick = rulesSheet;
    if ($('#peMore')) $('#peMore').onclick = () => { peAll = !peAll; renderPoints(); };
    $$('.pe[data-i]').forEach((b) => (b.onclick = () => { const e = list[+b.dataset.i]; if (e && e.h) openHist(e.h); }));
    drawBoard();
    loadBoard();
  }
  function peRow(e, i) {
    const K = KIND[e.kind] || KIND.harf;
    let title, sub, tag;
    if (e.type === 'daily') {
      title = 'كلمة اليوم'; sub = (e.tries ? 'حليتها بـ' + plural(e.tries, 'محاولة وحدة', 'محاولتين', 'محاولات', 'محاولة') : 'ما حليتها') + ' · ' + fmtDate(e.t); tag = '';
    } else if (e.type === 'solo') {
      title = K.name + ' ضد حرّوف'; sub = (e.res === 'win' ? 'فزت' : e.res === 'tie' ? 'تعادل' : 'خسرت') + ' · أنت ' + e.score + ' وحرّوف ' + e.other + ' · ' + (LV[e.h.lv] ? LV[e.h.lv].n : '') + ' · ' + fmtDate(e.t); tag = e.res === 'win' ? 'فزت' : '';
    } else {
      const w = e.with.map((p) => p.name);
      title = e.h.name || K.name; sub = (w.length ? 'مع ' + w.slice(0, 3).join('، ') + (w.length > 3 ? ' +' + (w.length - 3) : '') : 'لحالك') + ' · ' + fmtDate(e.t);
      tag = e.n > 1 && e.top ? (RANKN[e.rank - 1] || 'المركز ' + e.rank) : '';
    }
    return '<button class="pe"' + (e.h ? ' data-i="' + i + '"' : '') + '><span class="ki ' + e.kind + '">' + K.em + '</span><span class="w"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span>' +
      '<span class="sv' + (e.stars ? '' : ' z') + '"><b>' + starsTxt(e.stars) + ' ' + STAR + '</b><small>' + esc(tag) + '</small></span></button>';
  }
  async function loadBoard() {
    if (!navigator.onLine) return;
    if (!(await ensureProfile())) return;
    const r = await api('/me', { a: 'board', tok: ptok() });
    if (r.error) { if (r.error === 'auth') { S.prof = null; save(); } return; }
    applyBoard(r);
  }
  function applyBoard(r) {
    S.board = { at: Date.now(), rows: r.board || [] };
    if (r.handle && S.prof) S.prof.handle = r.handle;
    save();
    if (current === 'points') { drawBoard(); const h = $('#ptHandle'); if (h) h.textContent = handle() || '…'; }
    if (current === 'settings') renderSettings();
  }
  function drawBoard() {
    const el = $('#ptBoard'); if (!el) return;
    const B = (S.board && S.board.rows) || [];
    if (!B.length) { el.innerHTML = '<div class="brempty">' + (navigator.onLine ? 'لحظة…' : 'تحتاج نت عشان تشوف الصدارة') + '</div>'; return; }
    const key = bdScope === 'week' ? 'week' : 'stars';
    const rows = B.slice().sort((a, b) => b[key] - a[key] || (b.me ? 1 : 0) - (a.me ? 1 : 0));
    let rank = 0, prev = null;
    el.innerHTML = rows.map((r, i) => {
      if (r[key] !== prev) { rank = i + 1; prev = r[key]; }
      const md = r[key] && rank <= 3 ? MEDAL[rank - 1] : rank;
      const rel = r.me ? '' : r.rel === 'group' ? 'القروب' : r.rel === 'friend' ? 'أضفته' : '';
      return '<button class="br' + (r.me ? ' me' : '') + '" data-id="' + r.id + '"><span class="rk' + (typeof md === 'string' ? ' m' : '') + '">' + md + '</span>' + av(r.name, r.color, 'sm') +
        '<span class="nm"><b>' + esc(r.me ? 'أنت' : r.name) + (rel ? '<span class="rel">' + rel + '</span>' : '') + '</b><small><span class="hid" style="font-size:11.5px;font-weight:600;color:var(--faint)">' + esc(r.handle) + '</span></small></span>' +
        '<span class="ss"><span class="ltr">' + r[key] + '</span><i>' + STAR + '</i></span></button>';
    }).join('') + (rows.length < 2 ? '<div class="brempty">العب مع أحد، أو أضفه برمزه، ويطلع هنا معك.</div>' : '');
    $$('.br', el).forEach((b) => (b.onclick = () => personSheet(rows.find((r) => r.id === +b.dataset.id))));
  }
  function personSheet(r) {
    if (!r) return;
    if (r.me) { shareHandle(); return; }
    const L = HD.level(r.stars);
    sheet('<div class="ab-hero">' + av(r.name, r.color, 'lg') + '<h2>' + esc(r.name) + '</h2><div class="v"><span class="hid" style="font-size:15px">' + esc(r.handle) + '</span></div></div>' +
      '<div class="wstat" style="grid-template-columns:repeat(3,1fr)"><span><b>' + r.stars + '</b><span>نجمة</span></span><span><b>' + r.week + '</b><span>آخر ٧ أيام</span></span><span><b>' + showL(L.l) + '</b><span>المستوى ' + L.i + '</span></span></div>' +
      (r.friend ? '<button class="link-btn danger" id="pfDel">شيله من صدارتي</button>' : '') + '<button class="link-btn" id="pfOk">تم</button>', () => {
      $('#pfOk').onclick = closeSheet;
      if ($('#pfDel')) $('#pfDel').onclick = async () => { const x = await api('/me', { a: 'unfriend', tok: ptok(), id: r.id }); closeSheet(); if (!x.error) applyBoard(x); };
    });
  }
  function addFriendSheet(pre) {
    sheet('<h2>أضف أحد برمزه</h2><p>اكتب رمز اللاعب اللي يطلع له في «نقاطي»، ويطلع كل واحد فيكم في صدارة الثاني.</p>' +
      '<input class="tin hin" id="afIn" maxlength="14" placeholder="HARF-AC-2641" autocapitalize="characters" autocomplete="off" spellcheck="false" value="' + esc(pre || '') + '">' +
      '<div class="err" id="afErr"></div><button class="link-btn primary" id="afGo">أضف</button>', () => {
      const inp = $('#afIn');
      inp.addEventListener('input', () => { const p = inp.selectionStart; inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''); try { inp.setSelectionRange(p, p); } catch (e) {} $('#afErr').textContent = ''; });
      $('#afGo').onclick = async (ev) => {
        const btn = ev.currentTarget, v = inp.value.trim();
        if (!/^(HARF-?)?[A-Z]{2}-?\d{4}$/.test(v)) { $('#afErr').textContent = 'الرمز مثل HARF-AC-2641'; return; }
        btn.disabled = true;
        if (!(await ensureProfile())) { btn.disabled = false; $('#afErr').textContent = errText('net'); return; }
        const r = await api('/me', { a: 'friend', tok: ptok(), handle: v });
        btn.disabled = false;
        if (r.error) { $('#afErr').textContent = { nohandle: 'ما لقينا لاعب بهالرمز', selfhandle: 'هذا رمزك أنت 😄', handle: 'الرمز مثل HARF-AC-2641' }[r.error] || errText(r.error); return; }
        applyBoard(r); closeSheet(); SND.ding();
        const p = (r.board || []).find((x) => x.id === r.added); toast(p ? 'انضاف ' + p.name + ' لصدارتك' : 'انضاف');
      };
      if (!pre) setTimeout(() => inp.focus(), 250);
    });
  }
  function rulesSheet() {
    sheet('<h2>كيف أجمع النجوم؟ ' + STAR + '</h2>' +
      '<div class="flabel">مع جماعتك</div><ul class="rules"><li>الأول<b>10 ' + STAR + '</b></li><li>الثاني<b>6 ' + STAR + '</b></li><li>الثالث<b>4 ' + STAR + '</b></li><li>الباقي، أو لعبت لحالك فيها<b>2 ' + STAR + '</b></li></ul>' +
      '<div class="flabel">لحالك ضد حرّوف</div><ul class="rules"><li>فزت على السهل / المتوسط / الصعب<b>3 / 5 / 8 ' + STAR + '</b></li><li>تعادل<b>2 ' + STAR + '</b></li><li>خسرت<b>1 ' + STAR + '</b></li></ul>' +
      '<div class="flabel">كلمة اليوم</div><ul class="rules"><li>حليتها بمحاولة وحدة<b>6 ' + STAR + '</b></li><li>وكل محاولة زيادة تنقص نجمة</li></ul>' +
      '<p>كل ' + HD.STEP + ' نجمة مستوى جديد، والمستويات بالحروف من «أ» إلى «ي».</p><button class="link-btn primary" id="ruOk">تم</button>', () => { $('#ruOk').onclick = closeSheet; });
  }
  async function copyHandle() {
    if (!handle()) { toast('الرمز يطلع بعد ثواني'); loadBoard(); return; }
    try { await navigator.clipboard.writeText(handle()); toast('انسخ الرمز ' + handle()); } catch (e) { toast(handle()); }
  }
  async function shareHandle() {
    if (!handle()) { toast('الرمز يطلع بعد ثواني'); loadBoard(); return; }
    const text = 'أضفني في حرف 🔤 رمزي: ' + handle() + '\n' + SITE + '#u=' + handle();
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('انسخ الرمز والرابط'); } catch (e) { toast(handle()); }
  }
  /* النجوم اللي خذيتها من لعبة (تطلع في شاشة النهاية) */
  function earnedLine(n) { return n ? '<span class="earn">' + starsTxt(n) + ' ' + STAR + '</span>' : ''; }

  /* ================= Google Drive: نسخة تلقائية في درايفك =================
     صلاحية drive.file فقط: حرف يشوف الملفات اللي أنشأها هو بس، في مجلد «حرف HARF».
     الدخول بتحويل الصفحة نفسها لقوقل والرجوع (أضمن طريقة على الآيفون من الشاشة الرئيسية). */
  const GCID = CONFIG.GCID || '';
  const GD = { API: 'https://www.googleapis.com/drive/v3', UP: 'https://www.googleapis.com/upload/drive/v3', SCOPE: 'https://www.googleapis.com/auth/drive.file', TK: 'harf-gd-token', ST: 'harf-gd-state', DIRTY: 'harf-gd-dirty' };
  const gdOn = () => !!(S.drive && S.drive.on);
  const gdReady = () => !!GCID;
  function gdToken() { try { const t = JSON.parse(localStorage.getItem(GD.TK) || 'null'); return t && t.exp > Date.now() + 60000 ? t.v : null; } catch (e) { return null; } }
  const gdDirty = () => { try { return +localStorage.getItem(GD.DIRTY) || 0; } catch (e) { return 0; } };
  let gdSyncing = false, gdTimer = null, gdNeedTap = false;
  // أي تغيير في السجل أو النتائج = نسخة جديدة لدرايف
  const bkSig = () => S.games.length + '|' + S.games.map((x) => (x.g || x.pid) + (x.status || '') + (x.finished || '')).join(',').length + '|' + ((S.wd && S.wd.played) || 0) + '|' + S.name;
  let lastSig = bkSig();
  function gdWatch() {
    const sg = bkSig(); if (sg === lastSig) return; lastSig = sg;
    if (gdSyncing || !gdOn()) return;
    try { if (!gdDirty()) localStorage.setItem(GD.DIRTY, String(Date.now())); } catch (e) {}
    if (gdToken()) { clearTimeout(gdTimer); gdTimer = setTimeout(() => gdSync(false), 4000); }
  }
  setInterval(gdWatch, 5000);
  const gdRedirect = () => location.origin + location.pathname.replace(/index\.html$/, '');
  function gdAuth(silent) {
    if (!gdReady()) return;
    const st = Math.random().toString(36).slice(2) + Date.now().toString(36);
    try { localStorage.setItem(GD.ST, JSON.stringify({ st, silent: !!silent, at: Date.now() })); } catch (e) {}
    const q = new URLSearchParams({ client_id: GCID, redirect_uri: gdRedirect(), response_type: 'token', scope: GD.SCOPE, include_granted_scopes: 'true', state: st });
    if (silent) q.set('prompt', 'none');
    if (S.drive && S.drive.email) q.set('login_hint', S.drive.email);
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + q.toString());
  }
  // الرجوع من قوقل: #access_token=…&state=… أو #error=…
  const gdReturn = (() => {
    if (!/[#&]state=/.test(location.hash)) return null;
    const p = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, '', location.pathname + location.search);
    let saved = null; try { saved = JSON.parse(localStorage.getItem(GD.ST) || 'null'); localStorage.removeItem(GD.ST); } catch (e) {}
    if (!saved || saved.st !== p.get('state')) return { error: 'state' };
    if (p.get('error')) return { error: p.get('error'), silent: saved.silent };
    if (!(p.get('scope') || '').split(' ').includes(GD.SCOPE)) return { error: 'scope', silent: saved.silent };
    try { localStorage.setItem(GD.TK, JSON.stringify({ v: p.get('access_token'), exp: Date.now() + (+p.get('expires_in') || 3600) * 1000 })); } catch (e) {}
    return { ok: true, silent: saved.silent };
  })();
  async function gdFetch(url, opt) {
    const tk = gdToken(); if (!tk) { const e = new Error('auth'); e.auth = true; throw e; }
    opt = opt || {}; opt.headers = Object.assign({ Authorization: 'Bearer ' + tk }, opt.headers || {});
    const r = await fetch(url, opt);
    if (r.status === 401) { try { localStorage.removeItem(GD.TK); } catch (e) {} const e = new Error('auth'); e.auth = true; throw e; }
    if (!r.ok) throw new Error('drive ' + r.status);
    return r;
  }
  const gdJSON = (url, opt) => gdFetch(url, opt).then((r) => r.json());
  async function gdUpload(meta, text, id) {
    const b = 'harf' + Math.random().toString(36).slice(2);
    const body = new Blob(['--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + b + '\r\nContent-Type: application/json\r\n\r\n', text, '\r\n--' + b + '--']);
    return gdJSON(GD.UP + '/files' + (id ? '/' + id : '') + '?uploadType=multipart&fields=id', { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body });
  }
  async function gdFolder() {
    if (S.drive.folder) { try { const f = await gdJSON(GD.API + '/files/' + S.drive.folder + '?fields=id,trashed'); if (!f.trashed) return f.id; } catch (e) { if (e.auth) throw e; } }
    const q = "appProperties has { key='harf' and value='root' } and trashed=false";
    const r = await gdJSON(GD.API + '/files?spaces=drive&fields=files(id)&q=' + encodeURIComponent(q));
    let id = r.files && r.files[0] && r.files[0].id;
    if (!id) id = (await gdJSON(GD.API + '/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'حرف HARF', mimeType: 'application/vnd.google-apps.folder', appProperties: { harf: 'root' } }) })).id;
    S.drive.folder = id; save();
    return id;
  }
  // المزامنة: ننزّل النسخة اللي في درايف وندمجها، ثم نرفع اللي عندنا
  async function gdSync(manual, first) {
    if (gdSyncing || !gdOn()) return;
    if (!navigator.onLine) { if (manual) toast('ما فيه اتصال'); return; }
    if (!gdToken()) { if (manual) gdAuth(false); return; }
    gdSyncing = true; clearTimeout(gdTimer); renderDrive();
    const dirtyAt = gdDirty();
    let added = 0;
    try {
      if (manual) toast('يحفظ في Google Drive…', 60000);
      const folder = await gdFolder();
      const q = "'" + folder + "' in parents and trashed=false and appProperties has { key='harf' and value='data' }";
      const files = (await gdJSON(GD.API + '/files?fields=files(id)&q=' + encodeURIComponent(q))).files || [];
      const dataF = files[0];
      if (dataF) {
        const remote = await gdJSON(GD.API + '/files/' + dataF.id + '?alt=media');
        if (remote && remote.app === 'harf') added = await mergeBackup(remote, !!first);
      }
      await gdUpload(dataF ? { name: 'harf-backup.json' } : { name: 'harf-backup.json', parents: [folder], appProperties: { harf: 'data' } }, JSON.stringify(backupData()), dataF && dataF.id);
      S.drive.lastSync = Date.now(); save(); lastSig = bkSig();
      try { if (gdDirty() === dirtyAt) localStorage.removeItem(GD.DIRTY); } catch (e) {}
      gdNeedTap = false;
      if (added) { toast('رجعت ' + added + ' لعبة من درايف'); syncMe(); }
      else if (manual) toast('انحفظت في Google Drive ✓');
    } catch (e) {
      if (e.auth) { gdNeedTap = true; if (manual) gdAuth(false); }
      else toast('ما قدرنا نحفظ في درايف، نجرّب بعدين', 4000);
    } finally {
      gdSyncing = false; renderDrive();
    }
  }
  async function gdAccount() {
    try { const r = await gdJSON(GD.API + '/about?fields=user(emailAddress,displayName)'); if (r.user) { S.drive.email = r.user.emailAddress || ''; save(); renderDrive(); } } catch (e) {}
  }
  const DRIVE_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 3.5h7.6l5.7 9.9h-7.6z" fill="#FFBA00"/><path d="M8.2 3.5 2.5 13.4 6.3 20l5.7-9.9z" fill="#00AC47"/><path d="M6.3 20h11.4l3.8-6.6H10.1z" fill="#2684FC"/></svg>';
  function gdAgo(ts) { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'الحين' : m < 60 ? 'قبل ' + m + ' دقيقة' : m < 1440 ? 'قبل ' + Math.round(m / 60) + ' ساعة' : fmtDate(ts); }
  function renderDrive() {
    const set = $('#bakSet'); if (!set) return;
    $$('.gdrow', set).forEach((x) => x.remove());
    const note = $('#gdNote');
    if (!gdReady()) { note.hidden = true; return; }
    const on = gdOn(), tk = gdToken(), pend = (gdDirty() && !tk) || gdNeedTap;
    let h;
    if (!on) h = '<button class="gdrow" id="gdConnect"><span class="lbl">' + DRIVE_ICON + '<span>نسخة تلقائية في Google Drive</span></span><span class="val">' + IC.chev + '</span></button>';
    else h = '<div class="gdrow"><span class="lbl">' + DRIVE_ICON + '<span>' + esc(S.drive.email || 'Google Drive') + '<small class="' + (pend ? 'warn' : '') + '">' + (gdSyncing ? 'يحفظ الحين…' : pend ? 'فيه تغييرات تنتظر، اضغط «احفظ الحين»' : S.drive.lastSync ? 'آخر حفظ ' + gdAgo(S.drive.lastSync) : 'ما انحفظ للحين') + '</small></span></span></div>' +
      '<button class="gdrow" id="gdNow"' + (gdSyncing ? ' disabled' : '') + '><span class="lbl">احفظ الحين</span><span class="val">' + IC.chev + '</span></button>' +
      '<button class="gdrow" id="gdOff"><span class="lbl" style="color:var(--bad)">فك ربط درايف</span></button>';
    set.insertAdjacentHTML('afterbegin', h);
    note.hidden = false;
    note.textContent = on ? 'كل ما تخلص لعبة تنحفظ نسختك في مجلد «حرف HARF» في درايفك، وترجع لحالها لو ربطت نفس الحساب في جهاز ثاني.' : 'اربط حسابك في Google ويحفظ حرف نسختك لحاله، وترجع لك على أي جهاز (آيفون أو أندرويد).';
    if ($('#gdConnect')) $('#gdConnect').onclick = () => {
      if (!navigator.onLine) { toast('ما فيه اتصال'); return; }
      sheet('<div class="gd-hero">' + DRIVE_ICON.replace('width="22" height="22"', 'width="64" height="64"') + '<h2>نسخة تلقائية في Google Drive</h2><p>يفتح لك قوقل، تختار حسابك وتوافق، وترجع للتطبيق.</p></div>' +
        '<ul class="ghow"><li><b>📁</b><span>مجلد «حرف HARF» في درايفك فيه نسختك، ويتحدّث لحاله بعد كل لعبة.</span></li><li><b>🔒</b><span>حرف يشوف الملفات اللي ينشئها هو بس، وما يقدر يشوف باقي درايفك.</span></li><li><b>📱</b><span>في جهاز جديد: اربط نفس الحساب وترجع ألعابك ونجومك.</span></li></ul>' +
        '<button class="link-btn primary" id="gdGo">كمّل مع Google</button><button class="link-btn" id="gdNo">إلغاء</button>', () => {
        $('#gdGo').onclick = () => { S.drive = { on: false, pending: true }; save(); gdAuth(false); };
        $('#gdNo').onclick = closeSheet;
      });
    };
    if ($('#gdNow')) $('#gdNow').onclick = () => gdSync(true);
    if ($('#gdOff')) $('#gdOff').onclick = () => confirmSheet('تفك ربط درايف؟', 'النسخة اللي في درايفك تبقى، بس ما عاد تتحدّث.', 'فك الربط', () => {
      const tk = gdToken();
      if (tk) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(tk), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(() => {});
      try { localStorage.removeItem(GD.TK); localStorage.removeItem(GD.DIRTY); } catch (e) {}
      S.drive = { on: false }; save(); renderDrive(); toast('انفك ربط درايف');
    }, true);
  }
  function gdBoot() {
    if (gdReturn) {
      if (gdReturn.ok) {
        const first = !gdOn();
        S.drive = Object.assign({}, S.drive, { on: true }); delete S.drive.pending; save();
        if (first) { toast('انربط Google Drive ✓', 3000); show('settings'); }
        gdAccount(); gdSync(first, first);
      } else if (gdReturn.silent) gdNeedTap = true;
      else {
        if (S.drive && S.drive.pending) { S.drive = { on: false }; save(); }
        toast(gdReturn.error === 'access_denied' ? 'ما انربط درايف' : gdReturn.error === 'scope' ? 'لازم تأشّر على صلاحية «الملفات اللي ينشئها حرف» عشان يشتغل الربط' : 'ما قدرنا نربط درايف، جرّب ثاني', 5000);
        show('settings');
      }
      return;
    }
    if (!gdOn() || !gdReady()) return;
    if (gdToken()) { if (gdDirty() || !S.drive.lastSync || Date.now() - S.drive.lastSync > 6 * 3600e3) setTimeout(() => gdSync(false), 3000); return; }
    // التوكن انتهى وفيه تغييرات: نجدده بهدوء مرة كل ٦ ساعات بالأكثر (ما يسأل شي)
    let last = 0; try { last = +(localStorage.getItem('harf-gd-silent') || 0); } catch (e) {}
    if (gdDirty() && navigator.onLine && Date.now() - last > 6 * 3600e3 && $('#gate').hidden && !S.active) {
      try { localStorage.setItem('harf-gd-silent', String(Date.now())); } catch (e) {}
      gdAuth(true);
    }
  }
  window.addEventListener('online', () => { if (gdOn() && gdDirty() && gdToken()) gdSync(false); });

  /* ================= قروب اللعب ================= */
  function renderGroupBox() {
    const box = $('#groupBox'); if (!box) return;
    const g = S.grp;
    if (!g) {
      box.innerHTML = '<button class="big-btn" id="btnGroup"><span class="bi" style="background:linear-gradient(135deg,#9D7BEA,#6A45C9)">' + IC.group + '</span><span><b>قروب اللعب</b><small>قروب لعائلتك: سجل واحد وألعاب تطلع لهم بدون كود</small></span>' + IC.chev + '</button>';
    } else {
      const live = (S.live || []).filter((l) => !(hist(l.id) && hist(l.id).kicked));
      box.innerHTML = '<div class="gl grp"><button class="grp-h" id="btnGroup"><span class="bi" style="background:linear-gradient(135deg,#9D7BEA,#6A45C9)">' + IC.group + '</span><span class="gn"><b>' + esc(g.name) + '</b><small>' + g.members.length + ' أفراد' + (g.members.filter((m) => m.on && !m.me).length ? ' · ' + g.members.filter((m) => m.on && !m.me).length + ' متصل الحين' : '') + '</small></span><span class="avs">' + g.members.slice(0, 5).map((m) => av(m.name || '؟', m.color || 0, 'sm')).join('') + '</span></button>' +
        live.map((l) => '<div class="live"><span class="dotlive" aria-hidden="true"></span><span class="lv"><b>' + KIND[kindOf(l)].em + ' ' + esc(l.name) + '</b><small><bdi>#' + l.id + '</bdi> · ' + esc(KIND[kindOf(l)].name) + ' · ' + esc(l.host || '') + ' · ' + l.players + ' لاعب</small></span><button class="lvbtn" data-g="' + l.id + '">' + (l.mine ? 'ارجع' : 'ادخل') + '</button></div>').join('') + '</div>';
      $$('.lvbtn').forEach((b) => (b.onclick = () => joinLive((S.live || []).find((l) => l.id === +b.dataset.g))));
    }
    $('#btnGroup').onclick = () => openGroup();
  }
  async function joinLive(l) {
    if (!l) return;
    const h = hist(l.id);
    if (h && h.t) { enterGame(h.g, h.t, h.me, null, true); return; }
    if (!S.name) { openJoin(l.code); return; }
    const r = await api('/join', { code: l.code, player: { name: S.name, color: S.color }, ptok: ptok() });
    if (r.error) { toast(errText(r.error)); return; }
    SND.pop(); G.linked = true;
    enterGame(r.g, r.t, r.me, r.state);
  }
  function openGroup(code) {
    const g = S.grp;
    if (!g) {
      sheet('<h2>قروب اللعب</h2><p>قروب لعائلتك أو أصحابك: كل ألعابكم تنحفظ في سجل واحد، وأي لعبة يبدأها واحد منكم تطلع للباقين بدون كود.</p>' +
        '<div class="flabel">قروب جديد</div><input class="tin" id="grName" maxlength="30" placeholder="مثلاً: عائلة باسل"><button class="link-btn primary" id="grNew">أنشئ القروب</button>' +
        '<div class="or"><span>أو</span></div>' +
        '<div class="flabel">ادخل قروب</div><input class="tin codein" id="grCode" inputmode="numeric" maxlength="9" placeholder="--------" value="' + esc(code || '') + '">' +
        '<div id="grInfo" style="text-align:center;font-weight:700;margin-top:8px;min-height:24px"></div><div class="err" id="grErr"></div><button class="link-btn" id="grJoin">ادخل القروب</button>', () => {
        const inp = $('#grCode'); let last = '';
        const check = async () => {
          const c = inp.value.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').slice(0, 8);
          if (inp.value !== c) inp.value = c;
          $('#grErr').textContent = '';
          if (c.length < 8) { $('#grInfo').textContent = ''; last = ''; return; }
          if (c === last) return; last = c;
          await ensureProfile();
          const r = await api('/group', { tok: ptok(), a: 'join', code: c, check: 1 });
          if (inp.value !== c) return;
          $('#grInfo').innerHTML = r.error ? '<span style="color:var(--bad)">' + (r.error === 'isprofile' ? 'هذا رمز ملف، مو رمز قروب' : r.error === 'nogroup' ? 'ما لقينا قروب بهالرمز' : esc(errText(r.error))) + '</span>' : '<span style="color:var(--good)">✓ ' + esc(r.name) + ' · ' + r.members + ' أفراد</span>';
        };
        inp.addEventListener('input', check); if (code) check();
        $('#grNew').onclick = async (e) => {
          const n = $('#grName').value.trim(); if (!n) { $('#grName').focus(); return; }
          const btn = e.currentTarget; btn.disabled = true; await ensureProfile();
          const r = await api('/group', { tok: ptok(), a: 'create', name: n });
          btn.disabled = false;
          if (r.error) { $('#grErr').textContent = errText(r.error); return; }
          applyMe(r); SND.pop(); openGroup();
        };
        $('#grJoin').onclick = async (e) => {
          const c = inp.value.replace(/\D/g, ''); if (c.length !== 8) { $('#grErr').textContent = 'رمز القروب ٨ أرقام'; return; }
          const btn = e.currentTarget; btn.disabled = true; await ensureProfile();
          const r = await api('/group', { tok: ptok(), a: 'join', code: c });
          btn.disabled = false;
          if (r.error) { $('#grErr').textContent = r.error === 'isprofile' ? 'هذا رمز ملف، تدخله من «استرجاع ملفي»' : r.error === 'nogroup' ? 'ما لقينا قروب بهالرمز' : errText(r.error); return; }
          applyMe(r); closeSheet(); SND.win(); toast('صرت في قروب «' + r.group.name + '»');
        };
      });
      return;
    }
    const link = SITE + '#q=' + g.code;
    sheet('<div class="ab-hero"><span class="bi-big" style="background:linear-gradient(135deg,#9D7BEA,#6A45C9)">' + IC.group.replace('viewBox', 'width="34" height="34" viewBox') + '</span><h2>' + esc(g.name) + '</h2><div class="v">' + g.members.length + ' أفراد' + (g.owner ? ' · أنت صاحب القروب' : '') + '</div></div>' +
      '<div class="gl codebox" style="box-shadow:none"><div class="cl"><small>رمز الدعوة</small><div class="code" style="font-size:27px;letter-spacing:.04em;white-space:nowrap">' + fmtCode(g.code) + '</div><small>كل فرد يدخله مرة وحدة من جهازه</small><div class="cbtns"><button id="gqCopy">نسخ</button><button id="gqShare">شارك</button></div></div><div class="qr" role="img" aria-label="باركود القروب">' + qrSVG(link) + '</div></div>' +
      '<div class="flabel">الأفراد</div><div class="pls">' + g.members.map((m) => '<button class="pl" data-m="' + m.id + '">' + av(m.name || '؟', m.color || 0, '', m.on) + '<span class="pn"><b>' + esc(m.name || 'بدون اسم') + (m.me ? ' (أنت)' : '') + '</b><small>' + (m.on ? 'متصل الحين' : 'غير متصل') + '</small></span>' + (m.owner ? '<span class="pill host">صاحب القروب</span>' : '') + '</button>').join('') + '</div>' +
      (g.owner ? '<div class="row2"><button class="link-btn" id="gqRen">غيّر الاسم</button><button class="link-btn" id="gqNew">رمز دعوة جديد</button></div>' : '') +
      '<button class="link-btn danger" id="gqLeave">اطلع من القروب</button>', () => {
      $('#gqCopy').onclick = async () => { try { await navigator.clipboard.writeText(g.code); toast('انسخ رمز القروب'); } catch (e) { toast(g.code); } };
      $('#gqShare').onclick = async () => {
        const text = 'تعال قروب «' + g.name + '» في حرف 🔤\nرمز القروب: ' + fmtCode(g.code) + '\n' + link;
        if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
        try { await navigator.clipboard.writeText(text); toast('انسخ الرابط والرمز'); } catch (e) { toast(link); }
      };
      if (g.owner) {
        $$('.pl[data-m]').forEach((b) => { const m = g.members.find((x) => x.id === +b.dataset.m); if (m && !m.me) b.onclick = () => confirmSheet('تطلّع ' + (m.name || 'هالفرد') + ' من القروب؟', 'يقدر يرجع إذا عنده رمز الدعوة. غيّر الرمز إذا ما تبيه يرجع.', 'طلّعه', async () => { const r = await api('/group', { tok: ptok(), a: 'kick', prof: m.id }); if (!r.error) applyMe(r); openGroup(); }, true); });
        $('#gqRen').onclick = () => sheet('<h2>اسم القروب</h2><input class="tin" id="gqName" maxlength="30" value="' + esc(g.name) + '"><button class="link-btn primary" id="gqSave">حفظ</button>', () => {
          $('#gqSave').onclick = async () => { const n = $('#gqName').value.trim(); if (!n) return; const r = await api('/group', { tok: ptok(), a: 'rename', name: n }); if (!r.error) applyMe(r); openGroup(); };
        });
        $('#gqNew').onclick = () => confirmSheet('رمز دعوة جديد؟', 'الرمز القديم يوقف، والأفراد الحاليين يبقون في القروب.', 'غيّر الرمز', async () => { const r = await api('/group', { tok: ptok(), a: 'newcode' }); if (!r.error) applyMe(r); openGroup(); });
      }
      $('#gqLeave').onclick = () => confirmSheet('تطلع من «' + g.name + '»؟', 'ألعابك تبقى في سجلك، وتقدر ترجع برمز الدعوة.', 'اطلع', async () => { const r = await api('/group', { tok: ptok(), a: 'leave' }); if (!r.error) applyMe(r); else toast(errText(r.error)); histTab = 'mine'; }, true);
    });
  }
  /* ألعاب القروب الشغالة: الرئيسية تسأل كل ٨ ثواني */
  const liveSeen = new Set();
  setInterval(async () => {
    if (current !== 'home' || document.hidden || !S.grp || !ptok()) return;
    const r = await api('/live?tok=' + encodeURIComponent(ptok()));
    if (r.error || !r.live) return;
    const fresh = r.live.filter((l) => !l.mine && !liveSeen.has(l.id));
    r.live.forEach((l) => liveSeen.add(l.id));
    const changed = JSON.stringify(r.live) !== JSON.stringify(S.live || []);
    S.live = r.live;
    if (changed) { save(); renderGroupBox(); }
    if (fresh.length && liveSeen.size > fresh.length) { SND.ding(); vib([60, 40, 60]); toast('لعبة جديدة في القروب: ' + fresh[0].name); }
  }, 8000);

  /* ================= الإعدادات ================= */
  function renderSettings() {
    $('#setName').value = S.name || '';
    $('#setColor').innerHTML = COLORS.map((c, i) => '<button type="button" data-c="' + i + '" style="background:' + c + '" class="' + (i === S.color ? 'on' : '') + '" aria-label="لون ' + (i + 1) + '"></button>').join('');
    $$('#setColor button').forEach((b) => (b.onclick = () => { S.color = +b.dataset.c; save(); renderSettings(); if (ptok() && S.name) api('/me', { a: 'me', tok: ptok(), name: S.name, color: S.color }); }));
    $('#setSound').setAttribute('aria-checked', !!S.sound);
    $('#setVib').setAttribute('aria-checked', !!S.vib);
    $$('#setTheme button').forEach((b) => b.classList.toggle('on', b.dataset.v === (S.theme || 'auto')));
    $('#verVal').textContent = VERSION;
    $('#aboutVer').textContent = 'حرف | HARF — الإصدار ' + VERSION;
    $('#codeVal').innerHTML = S.prof && S.prof.code ? (S.prof.saved ? '<span class="ltr" style="font-family:var(--num)">' + fmtCode(S.prof.code) + '</span>' : '<span class="badge">احفظه</span>') : '';
    $('#grpVal').textContent = S.grp ? S.grp.name : 'ما دخلت قروب';
    $('#bakVal').textContent = S.backupAt ? 'آخر نسخة ' + fmtDate(S.backupAt) : '';
    $('#handleVal').textContent = handle() || '…';
    renderDrive();
  }
  let nameT = 0;
  $('#setName').addEventListener('input', (e) => {
    S.name = e.target.value.trim().slice(0, 20); save();
    clearTimeout(nameT); nameT = setTimeout(() => { if (ptok() && S.name) api('/me', { a: 'me', tok: ptok(), name: S.name, color: S.color }); }, 900);
  });
  $('#setCode').onclick = () => codeSheet();
  $('#setHandle').onclick = () => {
    if (!handle()) { toast('الرمز يطلع بعد ثواني'); loadBoard(); return; }
    sheet('<div class="ab-hero"><h2>رمز اللاعب</h2><div class="v" style="margin-top:6px"><span class="hid" style="font-size:30px">' + esc(handle()) + '</span></div></div>' +
      '<p>هذا رمزك العام مثل اسم المستخدم. أي أحد يكتبه في «نقاطي ← أضف أحد برمزه» تطلعون في صدارة بعض.</p><p style="font-size:13px">ما يرجّع ألعابك. الاسترجاع بس برمز ملفك السري.</p>' +
      '<button class="link-btn primary" id="hsShare">' + IC.share + 'شارك رمزي</button><button class="link-btn" id="hsCopy">نسخ</button>', () => {
      $('#hsShare').onclick = shareHandle; $('#hsCopy').onclick = copyHandle;
    });
  };
  $('#setRestore').onclick = () => restoreSheet();
  $('#setBackup').onclick = exportBackup;
  $('#setImport').onclick = importBackup;
  $('#setGroup').onclick = () => openGroup();
  $('#setSound').onclick = () => { S.sound = !S.sound; save(); renderSettings(); if (S.sound) SND.pop(); };
  $('#setVib').onclick = () => { S.vib = !S.vib; save(); renderSettings(); vib(30); };
  $$('#setTheme button').forEach((b) => (b.onclick = () => { S.theme = b.dataset.v; save(); applyTheme(); renderSettings(); }));
  const lightMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', S.theme || 'auto');
    const dark = S.theme === 'dark' || (S.theme !== 'light' && lightMQ && lightMQ.matches);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#0A433E' : '#12897C';
  }
  if (lightMQ && lightMQ.addEventListener) lightMQ.addEventListener('change', applyTheme);

  const appName = 'حرف | HARF';
  const ABOUT_F = [
    ['⚡', 'سباق الحروف', 'حرف وفئة كل جولة، وأسرع إجابة صحيحة تاخذ أكثر.'],
    ['🧩', 'كلمة السر', 'كلمة من ٤ حروف بـ٦ محاولات، وكل يوم كلمة جديدة للكل.'],
    ['🎭', 'خمّن بالإيموجي', 'إيموجيات تحكي أكلة أو مكان أو مثل، وأول واحد يحلها يفوز.'],
    ['📝', 'إنسان حيوان', 'الكلاسيكية مع «ستوب!» والتصحيح بالتصويت، وعلى ورقة بدون نت.'],
    ['🤖', 'لحالك أو مع جماعتك', 'تحدَّ «حرّوف» بثلاث مستويات، أو العبوا كل واحد من جهازه بكود سري.'],
    ['🏆', 'السجل وقروب اللعب', 'كل لعبة تنحفظ بنتيجتها، وقروب للعائلة فيه بطل القروب.']
  ];
  $('#setAbout').onclick = () => {
    const logo = $('.about .wamd').outerHTML;
    sheet('<div class="ab-hero"><img src="icons/icon-192.png" alt=""><h2>' + appName + '</h2><div class="v">v' + VERSION + '</div><div class="ab-tag">ألعاب حروف وكلمات للعائلة</div></div>' +
      '<div class="ab-text"><p>ألعاب سريعة بالحروف والكلمات العربية، تلعبها لحالك أو مع عائلتك وأصحابك، كل واحد من جواله. التطبيق يطلع التحدي ويشغّل الوقت ويحسب النقاط.</p><p>يناسب الكبير والصغير.</p></div>' +
      '<ul class="ab-list">' + ABOUT_F.map(([e, t, d]) => '<li><b>' + e + '</b><span><b>' + t + '</b><i>' + d + '</i></span></li>').join('') + '</ul>' +
      '<p class="ab-by">من تطوير</p>' + logo + '<button class="link-btn primary" id="abShare">مشاركة التطبيق</button><button class="link-btn" id="abClose">إغلاق</button>', () => {
      $('#abShare').onclick = shareApp; $('#abClose').onclick = closeSheet;
    });
  };
  async function shareApp() {
    const text = 'حرف 🔤 ألعاب حروف وكلمات للعائلة: سباق الحروف، كلمة السر، خمّن بالإيموجي وغيرها. العبوها مع بعض، كل واحد من جواله\n' + SITE;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('تم نسخ الرابط'); } catch (e) { toast(SITE); }
  }
  $('#setShare').onclick = shareApp;
  $('#setContact').onclick = () => { location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('حرف — تواصل v' + VERSION); };
  $('#setPrivacy').onclick = async () => {
    let body = '';
    try {
      const html = await (await fetch('privacy.html')).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const main = doc.getElementById('ar');
      if (main) { main.querySelectorAll('script,style').forEach((x) => x.remove()); body = main.innerHTML; }
    } catch (e) {}
    if (!body) { toast('تعذّر الفتح، حاول مرة ثانية'); return; }
    sheet('<div class="ab-hero"><img src="icons/icon-192.png" alt=""><h2>سياسة الخصوصية</h2><div class="v">' + appName + '</div></div><div class="pv">' + body + '</div><button class="link-btn primary" id="pvClose">تم</button>', () => {
      $$('.pv a[href^="http"]').forEach((x) => { x.target = '_blank'; x.rel = 'noopener'; });
      $('#pvClose').onclick = closeSheet;
    });
  };
  $('#setUpdate').onclick = () => {
    if (!('serviceWorker' in navigator)) { toast('أنت على آخر إصدار'); return; }
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) { toast('أنت على آخر إصدار'); return; }
      reg.update().then(() => { if (reg.installing || reg.waiting) toast('يُحمَّل الإصدار الجديد…'); else toast('أنت على آخر إصدار ' + VERSION); }).catch(() => toast('لا يوجد اتصال للتحقق من التحديث'));
    });
  };

  /* ================= الإضافة للشاشة الرئيسية (نفس فلق) ================= */
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; setTimeout(renderGate, 0); });
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ua = navigator.userAgent;
  const isIOS = () => /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMobile = () => isIOS() || /android|mobi/i.test(ua);
  const inAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|Snapchat|TikTok|musical_ly|Twitter|LinkedInApp|Line\//i.test(ua);
  const iosChrome = () => /CriOS|FxiOS|EdgiOS/i.test(ua);
  const deskChromium = () => !isMobile() && /Chrome|Chromium|Edg\//.test(ua) && !/OPR\/|Firefox/.test(ua);
  const deskSafari = () => !isMobile() && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg\/|Firefox/.test(ua);
  const gateSupported = () => isMobile() || deskChromium() || deskSafari();
  const SH = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5A9BD8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  const ADD = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5A9BD8" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  const DOTS = '<svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="none" stroke="#5A9BD8" stroke-width="1.6"/><circle cx="7.5" cy="12" r="1.5" fill="#5A9BD8"/><circle cx="12" cy="12" r="1.5" fill="#5A9BD8"/><circle cx="16.5" cy="12" r="1.5" fill="#5A9BD8"/></svg>';
  const INST = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5A9BD8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 7.5v6M9.5 11l2.5 2.5 2.5-2.5"/></svg>';
  function renderGate() {
    const g = $('#gate'); if (!g || g.hidden) return;
    const ol = (arr) => '<ol class="steps">' + arr.map((x) => '<li><span>' + x + '</span></li>').join('') + '</ol>';
    let steps = '', arrow = '';
    $('#gateInstall').hidden = true; $('#gateCopy').hidden = true;
    if (inAppBrowser()) { steps = ol(['هذا المتصفح داخل تطبيق آخر ولا يسمح بالإضافة', 'اضغط ⋯ أعلى الشاشة واختر «فتح في Safari» أو «فتح في المتصفح»', 'أو انسخ الرابط والصقه في Safari']); $('#gateCopy').hidden = false; arrow = 'top'; }
    else if (isIOS() && iosChrome()) { steps = ol(['اضغط زر المشاركة ' + SH + ' أعلى الشاشة بجانب العنوان', 'اختر «إضافة إلى الشاشة الرئيسية» ' + ADD, 'اضغط «إضافة»، ثم افتح حرف من أيقونته']); arrow = 'top'; }
    else if (isIOS()) { steps = ol(['اضغط ' + DOTS + ' أسفل Safari، أو زر المشاركة ' + SH + ' إن ظهر لك مباشرة', 'اختر «مشاركة» ثم «إضافة إلى الشاشة الرئيسية» ' + ADD, 'اضغط «إضافة»، ثم افتح حرف من أيقونته']); arrow = 'bottom'; }
    else if (deskChromium()) { if (deferredPrompt) $('#gateInstall').hidden = false; steps = ol(['اضغط أيقونة التثبيت ' + INST + ' في يمين شريط العنوان', 'أو من قائمة المتصفح ⋮ اختر «حفظ ومشاركة» ثم «تثبيت الصفحة كتطبيق»', 'اضغط «تثبيت»، ويفتح حرف في نافذة خاصة كأي برنامج']); arrow = 'top'; }
    else if (deskSafari()) steps = ol(['من شريط القوائم أعلى الشاشة اختر «ملف»', 'اختر «إضافة إلى Dock» ثم «إضافة»', 'افتح حرف من Dock كأي برنامج']);
    else if (deferredPrompt) $('#gateInstall').hidden = false;
    else { steps = ol(['اضغط ⋮ أعلى المتصفح', 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»']); arrow = 'top'; }
    $('#gateSteps').innerHTML = steps;
    $('#gateSub').textContent = isMobile() ? 'أضفه إلى شاشتك الرئيسية ليعمل كتطبيق كامل.' : 'ثبّته على جهازك ليعمل كبرنامج مستقل.';
    const a = $('#gateArrow'); a.className = 'gate-arrow ' + arrow; a.hidden = !arrow;
  }
  function openGate() {
    if (isStandalone()) { sheet('<h2>أضف حرف إلى شاشتك</h2><p>حرف مضاف إلى شاشتك الرئيسية ويعمل الآن كتطبيق.</p><button class="link-btn" id="instLater">إغلاق</button>', () => { $('#instLater').onclick = closeSheet; }); return; }
    closeSheet(); $('#gate').hidden = false; document.body.classList.add('gated'); renderGate();
  }
  function closeGate() { $('#gate').hidden = true; document.body.classList.remove('gated'); try { sessionStorage.setItem('harf-browse', '1'); } catch (e) {} }
  window.addEventListener('appinstalled', () => { $('#gate').hidden = true; document.body.classList.remove('gated'); });
  $('#gateSkip').onclick = closeGate;
  $('#gateInstall').onclick = () => { if (!deferredPrompt) return; deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => { deferredPrompt = null; renderGate(); }); };
  $('#gateCopy').onclick = () => { const url = location.href.split('#')[0]; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('نُسخ الرابط')).catch(() => toast(url)); };
  $('#setInstall').onclick = openGate;

  /* منع التكبير بالضغط المزدوج أو القرص */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  /* ================= البداية ================= */
  applyTheme();
  // 1.4: أيام «كلمة اليوم» تنحفظ عشان نجومها (ونرجع لليوم اللي انلعب قبل التحديث)
  if (S.wd && !S.wd.days) { S.wd.days = {}; const ds = S.wd.dstate; if (ds && ds.done) S.wd.days[ds.day] = ds.solved ? ds.rows.length : 0; S.wd.synced = false; save(); }
  renderHome();
  gdBoot();
  try { const prev = localStorage.getItem('harf-ver'); if (prev && prev !== VERSION) setTimeout(() => toast('تم تحديث حرف إلى الإصدار ' + VERSION), 600); localStorage.setItem('harf-ver', VERSION); } catch (e) {}
  // الدخول من الباركود أو الرابط: harf.wamdarc.com/#j=123456
  const hm = /[#&]j=(\d{6})/.exec(location.hash), qm = /[#&]q=(\d{8})/.exec(location.hash), um = /[#&]u=([A-Za-z0-9-]{6,14})/.exec(location.hash);
  if (hm) { history.replaceState(null, '', location.pathname); openJoin(hm[1]); }
  else if (qm) { history.replaceState(null, '', location.pathname); openGroup(qm[1]); }
  else if (um) { history.replaceState(null, '', location.pathname); show('points'); addFriendSheet(um[1].toUpperCase()); }
  else if (S.active && !gdReturn) enterGame(S.active.g, S.active.t, S.active.me);
  let browsing = false; try { browsing = sessionStorage.getItem('harf-browse') === '1'; } catch (e) {}
  if (!hm && !qm && !um && !gdReturn && !S.active && !isStandalone() && gateSupported() && !browsing) openGate();
  // ملفي: ينشأ لحاله ويرفع ألعاب الجهاز، ويتحدث مع الرجوع للتطبيق
  syncMe();
  window.addEventListener('online', () => syncMe());
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastSync > 60e3 && current !== 'game') syncMe(); });

  if ('serviceWorker' in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    // التحديث التلقائي: يتحقق عند الفتح وكل ١٥ دقيقة، وبدون إنترنت يكمل على النسخة المحفوظة
    navigator.serviceWorker.register('sw.js').then((reg) => {
      const check = () => { if (navigator.onLine !== false) reg.update().catch(() => {}); };
      setInterval(check, 15 * 6e4);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
      window.addEventListener('online', check);
    }).catch(() => {});
    let reloaded = false;
    // لا نعيد التحميل وسط جولة: التحديث ينتظر لين ما يكون فيه كتابة
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      const busy = () => current === 'paper' || (current === 'solo' && SO && SO.phase !== 'done' && !(SO.st && SO.st.done)) || (current === 'game' && G.s && (G.s.game.status === 'play' || G.s.game.status === 'reveal'));
      const go = () => { if (busy()) { setTimeout(go, 5000); return; } reloaded = true; location.reload(); };
      go();
    });
  }
})();
