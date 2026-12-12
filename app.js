/* حرف | HARF — منطق التطبيق
   الرئيسية (الألعاب)، السجل، الإعدادات، اللعب الجماعي (يتكلم مع harf-api)، اللعب لحالك ضد «حرّوف»،
   واللعب على ورقة، و«ملفي» (رمز ٨ أرقام + نسخة احتياطية) و«مجموعة اللعب».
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
  const ALL_CATS = ['اسم', 'حيوان', 'نبات', 'جماد', 'بلاد', 'أكلة', 'مهنة', 'لون', 'فاكهة', 'مدينة', 'شيء في البيت', 'شخصية كرتونية', 'ماركة', 'رياضة'];
  const DEF = { cats: ['اسم', 'حيوان', 'نبات', 'جماد', 'بلاد'], rounds: 5, time: 90, mode: 'stop', hard: false };
  const ROUNDS = [3, 5, 7, 10], TIMES = [45, 60, 90, 120, 180], EXTRAS = [0, 15, 30, 45, 60];
  const EASY = 'ابتجحخدرزسشصطعفقكلمنهوي', HARD = 'ثذضظغ';
  const LNAME = { 'ا': 'الألف', 'ب': 'الباء', 'ت': 'التاء', 'ث': 'الثاء', 'ج': 'الجيم', 'ح': 'الحاء', 'خ': 'الخاء', 'د': 'الدال', 'ذ': 'الذال', 'ر': 'الراء', 'ز': 'الزاي', 'س': 'السين', 'ش': 'الشين', 'ص': 'الصاد', 'ض': 'الضاد', 'ط': 'الطاء', 'ظ': 'الظاء', 'ع': 'العين', 'غ': 'الغين', 'ف': 'الفاء', 'ق': 'القاف', 'ك': 'الكاف', 'ل': 'اللام', 'م': 'الميم', 'ن': 'النون', 'ه': 'الهاء', 'و': 'الواو', 'ي': 'الياء' };
  const showL = (l) => (l === 'ا' ? 'أ' : l || '');
  /* الألعاب */
  const KIND = {
    race: { name: 'سباق الحروف', short: 'حرف وفئة… والأسرع يحصل على نقاط أكثر', modes: ['solo', 'multi'], rounds: [5, 10, 15], dr: 10, times: [15, 20, 30], dt: 20, reveal: 7000, em: '⚡',
      how: [['🔤', 'في كل جولة يظهر حرف وفئة، مثل «حيوان بحرف س».'], ['⚡', 'اكتب أول كلمة تخطر ببالك: الأول يحصل على ٣ نقاط، والثاني على ٢، والبقية على نقطة.'], ['🤖', 'العب منفرداً ضد «حرّوف»، أو مع الآخرين وكلٌّ من جهازه.']] },
    word: { name: 'كلمة السر', short: 'كلمة من ٤ حروف… ولديك ٦ محاولات', modes: ['solo', 'multi'], rounds: [1, 3, 5], dr: 3, times: [120, 180, 300], dt: 180, reveal: 10000, em: '🧩',
      how: [['🟩', 'الأخضر: الحرف صحيح وفي مكانه.'], ['🟧', 'البرتقالي: الحرف موجود لكن في مكان آخر.'], ['⬜', 'الرمادي: الحرف غير موجود. كل يوم كلمة جديدة للجميع، ويمكنك التدرّب أو تحدّي الآخرين على الكلمة نفسها.']] },
    emoji: { name: 'خمّن بالإيموجي', short: 'رموز تعبّر عن شيء… فما هو؟', modes: ['solo', 'multi'], rounds: [5, 10, 15], dr: 10, times: [20, 30, 45], dt: 30, reveal: 6000, em: '🎭',
      how: [['🦁', 'تظهر رموز إيموجي تعبّر عن شيء: أكلة أو مكان أو مهنة أو قصة أو مثل.'], ['✍️', 'اكتب الحل وحاول بقدر ما تشاء، وفي منتصف الوقت يظهر أول حرف.'], ['⚡', 'أول من يحلّها يحصل على ٣ نقاط، والثاني على ٢، والبقية على نقطة.']] },
    snake: { name: 'ثعبان الحروف', short: 'كوّن الكلمة بأكل حروفها بالترتيب', em: '🐍', modes: ['solo'],
      how: [['🐍', 'تظهر كلمة في الأعلى، وعلى الثعبان أن يأكل حروفها بالترتيب.'], ['✅', 'كل حرف صحيح يُطيل الثعبان، وكل كلمة مكتملة تمنحك نقاطاً إضافية وكلمة أطول.'], ['❤️', 'لديك ثلاثة قلوب: الحرف الخطأ يُنقص قلباً، والاصطدام بنفسك يُنهي اللعبة.'], ['👆', 'حرّك الثعبان بالسحب على الساحة أو بالأسهم.']] },
    rocket: { name: 'صاروخ الحروف', short: 'اجمع حروف الكلمة بالترتيب بين الكواكب', isNew: true, em: '🚀', modes: ['solo'], how: [
      ['🚀', 'قُد الصاروخ بين الكواكب، واجمع حروف الكلمة الظاهرة في الأعلى بالترتيب.'],
      ['⭐', 'كل حرف صحيح يُطيل ذيل الصاروخ، وكل كلمة مكتملة تمنحك نقاطاً إضافية وكلمة أطول.'],
      ['❤️', 'لديك ثلاثة قلوب: الحرف الخطأ يُنقص قلباً، والاصطدام بالذيل يُنهي الرحلة.'],
      ['👆', 'حرّك الصاروخ بالسحب على الساحة أو بالأسهم.']] },
    bubbles: { name: 'فقاعات الحروف', short: 'اسمع الحرف وافقع فقاعته', em: '🎈', modes: ['solo'], how: [], lv: { easy: '٣ فقاعات بطيئة، والحرف ظاهر', mid: '٤ فقاعات أسرع، والحرف ظاهر', hard: '٥ فقاعات، بالصوت فقط' } },
    first: { name: 'أول حرف', short: 'بأيّ حرف تبدأ الصورة؟', em: '🦁', modes: ['solo'], how: [], lv: { easy: 'الاختيار من حرفين', mid: 'الاختيار من ٣ حروف', hard: 'من ٤ حروف، بينها حروف متشابهة' } },
    build: { name: 'ركّب الكلمة', short: 'رتّب الحروف تحت الصورة', em: '🧩', modes: ['solo'], how: [], lv: { easy: 'كلمات قصيرة، والحروف ظاهرة خفيفة', mid: 'كلمات من ٣–٤ حروف وحرف زائد', hard: 'كلمات أطول وحرفان زائدان' } },
    badge: { name: 'وسام', short: '', em: '🏅', modes: [], how: [] },
    trace: { name: 'ارسم الحرف', short: 'امشِ بإصبعك على الحرف المنقّط', em: '✏️', modes: ['solo'], how: [], lv: { easy: 'رسم مرن', mid: 'دقة متوسطة', hard: 'دقة أعلى' } },
    harf: { name: 'إنسان حيوان', short: 'الكلاسيكية: «ستوب!» والتصحيح بالتصويت', em: '📝', modes: ['multi', 'paper'],
      how: [['🎡', 'تختار العجلة الحرف، ويكتب كل لاعب في الفئات: اسم وحيوان ونبات وجماد وبلاد.'], ['✋', 'أول من يُكمل يضغط «ستوب!»، ويبقى للبقية ٥ ثوانٍ.'], ['✅', 'التصحيح بالتصويت: الإجابة الفريدة ١٠ والمكررة ٥، ويمكنكم لعبها على الورق دون إنترنت.']] }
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
  const ink = (c) => ((+c || 0) % 12 === 2 ? '#3A2A00' : '#fff');
  function av(name, color, cls, online) {
    const P = petOf(color), c = COLORS[P.c] || COLORS[0];
    if (P.a && PETS[P.a]) return '<span class="av pet ' + (cls || '') + '" style="background:' + c + '" aria-hidden="true"><span class="pf">' + petSVG(P.a, P.h, 1) + '</span>' + (online ? '<i class="on"></i>' : '') + '</span>';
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
    if (v === 'kids') { renderKids(); voiceSync(); }
    if (v === 'home' || v === 'points' || v === 'kids') setTimeout(() => { if (current === v) rewardCheck(); }, 450);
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
    net: 'لا يوجد اتصال بالإنترنت', notfound: 'لا توجد لعبة بهذا الرمز، تحقّق منه', locked: 'أغلق المضيف باب الانضمام', full: 'اكتمل عدد اللاعبين (١٠ لاعبين)',
    name: 'اكتب اسمك', wait: 'محاولات كثيرة، انتظر قليلاً ثم حاول', closed: 'انتهى وقت الجولة', done: 'انتهت محاولاتك', busy2: 'لحظة…', host: 'هذا الإجراء للمضيف فقط', busy: 'الخادم مشغول، حاول بعد قليل', server: 'حدث خطأ، حاول مرة أخرى', http: 'حدث خطأ، حاول مرة أخرى'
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
    $('#resumeBox').innerHTML = a ? '<button class="big-btn resume" id="btnResume"><span class="bi" style="background:linear-gradient(135deg,#4FC79A,#21875F)">' + IC.play + '</span><span><b>العودة إلى اللعبة</b><small><bdi>#' + a.g + '</bdi> · ' + esc(KIND[kindOf(a)].name) + ' · ' + statusText(a.status) + '</small></span><svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg></button>' : '';
    if (a) $('#btnResume').onclick = () => enterGame(S.active.g, S.active.t, S.active.me);
    renderGames();
    renderGroupBox();
    const hp = $('#homePet');
    if (hp) { hp.innerHTML = myAv('md') + '<span class="hst">' + myStars() + ' ' + STAR + '</span>' + (S.pet && S.pet.a ? '' : '<span class="hnew">اختر شخصيتك</span>'); hp.onclick = () => petSheet(); }
    const kb = $('#kidsBox');
    if (kb) {
      kb.innerHTML = '<button class="kban" id="btnKids"><span class="kbi"><i class="b1">ب</i><i class="b2">🦁</i><i class="b3">✏️</i><i class="b4">🎨</i></span><span class="kbt"><b>ركن الصغار</b><small>فقاعات الحروف · أول حرف · ركّب الكلمة · الرسم</small></span><span class="new">جديد</span></button>';
      $('#btnKids').onclick = () => { SND.pop(); show('kids'); };
    }
    const lb = $('#linkBox');
    if (lb) {
      const show = !isStandalone() && isIOS() && S.games.length && !S.linkHint;
      lb.innerHTML = show ? '<div class="gl champ"><span class="crown">' + IC.copy + '</span><span style="flex:1"><small>أنت تلعب من المتصفح</small><b style="font-size:15px">اربط ألعابك هنا بالتطبيق</b></span><button class="lvbtn" id="lkGo">ربط</button><button class="icb" id="lkX" aria-label="إخفاء" style="width:34px;height:34px;color:var(--dim);background:var(--soft);border:0">' + IC.x + '</button></div>' : '';
      if (show) { $('#lkGo').onclick = () => restoreSheet('', true); $('#lkX').onclick = () => { S.linkHint = 1; save(); renderHome(); }; }
    }
    const gc = S.grp && (S.grp.champ || []).filter((c) => c.wins > 0)[0];
    if (gc) { $('#champBox').innerHTML = '<div class="gl champ"><span class="crown">' + IC.trophy + '</span><span><small>بطل المجموعة</small><b>' + esc(gc.name || '') + '</b> <small style="display:inline">· ' + plural(gc.wins, 'فوز واحد', 'فوزان', 'انتصارات', 'انتصار') + '</small></span></div>'; return; }
    // بطل الشهر: أكثر واحد فاز آخر ٣٠ يوم
    const since = Date.now() - 30 * 864e5, wins = {};
    S.games.forEach((x) => { if (x.status === 'done' && (x.finished || x.created) > since) (x.winners || []).forEach((n) => { wins[n] = (wins[n] || 0) + 1; }); });
    const top = Object.keys(wins).sort((p, q) => wins[q] - wins[p])[0];
    $('#champBox').innerHTML = top ? '<div class="gl champ"><span class="crown">' + IC.trophy + '</span><span><small>بطل الشهر</small><b>' + esc(top) + '</b> <small style="display:inline">· ' + plural(wins[top], 'فوز واحد', 'فوزان', 'انتصارات', 'انتصار') + '</small></span></div>' : '';
  }
  function statusText(st) { return { lobby: 'بانتظار اللاعبين', play: 'اللعب جارٍ', review: 'وقت التصحيح', score: 'بين الجولات', reveal: 'اللعب جارٍ', done: 'انتهت' }[st] || ''; }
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
      '<div class="flabel">متى تنتهي الجولة؟</div><div class="seg wide" id="cgMode"><button type="button" data-v="stop" class="' + (st.mode === 'stop' ? 'on' : '') + '">ستوب!</button><button type="button" data-v="time" class="' + (st.mode === 'time' ? 'on' : '') + '">عند انتهاء الوقت</button></div>' +
      '<p id="cgModeTxt" style="margin:8px 4px 0;font-size:13px"></p>' +
      '<div class="set" style="margin-top:12px"><div><span class="lbl">الحروف الصعبة<small>ث ذ ض ظ غ تظهر في العجلة</small></span><button type="button" class="switch" role="switch" id="cgHard" aria-checked="' + !!st.hard + '" aria-label="الحروف الصعبة"></button></div>' +
      (withHead && S.grp ? '<div><span class="lbl">لعبة المجموعة<small>تظهر لأعضاء «' + esc(S.grp.name) + '» دون رمز، وتُحفظ في سجل المجموعة</small></span><button type="button" class="switch" role="switch" id="cgGroup" aria-checked="true" aria-label="لعبة المجموعة"></button></div>' : '') + '</div>';
  }
  function bindSettingsForm(root) {
    const seg = (id) => $$('#' + id + ' button', root).forEach((b) => (b.onclick = () => { $$('#' + id + ' button', root).forEach((x) => x.classList.toggle('on', x === b)); if (id === 'cgMode') modeTxt(); }));
    ['cgRounds', 'cgTime', 'cgMode'].forEach(seg);
    const modeTxt = () => { const m = $('#cgMode .on', root).dataset.v; $('#cgModeTxt', root).textContent = m === 'stop' ? 'أول من يُكمل كل الخانات يضغط «ستوب!»، ويبقى للبقية ٥ ثوانٍ.' : 'يأخذ الجميع الوقت كاملاً، أو تنتهي الجولة عندما يُسلّم الجميع.'; };
    modeTxt();
    const bindCat = (b) => (b.onclick = () => { const on = $$('#cgCats button.on', root).length; if (!b.classList.contains('on') && on >= 8) { toast('الحد الأقصى ٨ فئات'); return; } b.classList.toggle('on'); });
    $$('#cgCats button[data-c]', root).forEach(bindCat);
    $('#cgAddCat', root).onclick = () => {
      const name = (prompt('اسم الفئة الجديدة (مثل: لاعب كرة قدم)') || '').trim().slice(0, 20);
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
      (withHead && S.grp ? '<div class="set" style="margin-top:12px"><div><span class="lbl">لعبة المجموعة<small>تظهر لأعضاء «' + esc(S.grp.name) + '» دون رمز، وتُحفظ في سجل المجموعة</small></span><button type="button" class="switch" role="switch" id="cgGroup" aria-checked="true" aria-label="لعبة المجموعة"></button></div></div>' : '');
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
      sheet('<h2>' + KIND[kind].name + ' · لعب جماعي</h2><p>تحصل على رقم ورمز سري من ٦ أرقام ترسله للاعبين، ويلعب كلٌّ من جهازه.</p>' + kindForm(kind, prefill || (S.lastK || {})[kind], true) +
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
          const r = await api('/create', { kind, name: $('#cgName').value.trim() || KIND[kind].name, player: { name: me, color: withPet(color) }, settings: st, ptok, group });
          btn.disabled = false; btn.textContent = 'أنشئ اللعبة';
          if (r.error) { $('#cgErr').textContent = errText(r.error); return; }
          closeSheet(); SND.pop();
          G.linked = !!ptok;
          enterGame(r.g, r.t, r.me, r.state);
        };
      });
      return;
    }
    sheet('<h2>إنسان حيوان · لعبة جديدة</h2><p>تحصل على رقم ورمز سري من ٦ أرقام ترسله للاعبين.</p>' + settingsForm(prefill || S.last, true) +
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
        const r = await api('/create', { name: $('#cgName').value.trim(), player: { name: me, color: withPet(color) }, settings: st, ptok, group });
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
    sheet('<h2>الانضمام إلى لعبة</h2><p>اطلب الرمز ممن أنشأ اللعبة، أو امسح رمز QR من جهازه.</p>' +
      '<label class="flabel" for="jnCode">رمز اللعبة</label><input class="tin codein" id="jnCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="------" value="' + esc(code || '') + '">' +
      '<div id="jnInfo" style="text-align:center;font-weight:700;margin-top:8px;min-height:24px"></div>' +
      '<label class="flabel" for="jnMe">اسمك</label><input class="tin" id="jnMe" maxlength="20" placeholder="اكتب اسمك" value="' + esc(S.name) + '">' +
      '<div class="flabel">لونك</div><div class="colors big" id="cgColor">' + COLORS.map((c, i) => '<button type="button" data-c="' + i + '" style="background:' + c + '" class="' + (i === S.color ? 'on' : '') + '" aria-label="لون ' + (i + 1) + '"></button>').join('') + '</div>' +
      '<div class="err" id="jnErr"></div><button class="link-btn primary" id="jnGo">انضمام</button>', (root) => {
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
        if (mine && mine.status !== 'done') { closeSheet(); toast('أعدناك إلى اللعبة نفسها'); enterGame(mine.g, mine.t, mine.me, null, true); }
      };
      inp.addEventListener('input', check);
      if (code) check(); else setTimeout(() => inp.focus(), 250);
      $('#jnGo').onclick = async (e) => {
        const btn = e.currentTarget, c = inp.value.replace(/\D/g, ''), me = $('#jnMe').value.trim();
        if (c.length !== 6) { $('#jnErr').textContent = 'الرمز من ٦ أرقام'; inp.focus(); return; }
        if (!me) { $('#jnErr').textContent = 'اكتب اسمك'; $('#jnMe').focus(); return; }
        const color = +(($('#cgColor .on') || {}).dataset || {}).c || 0;
        S.name = me; S.color = color; save();
        btn.disabled = true; btn.textContent = 'لحظة…';
        await ensureProfile();
        const ptok = S.prof && S.prof.tok;
        const r = await api('/join', { code: c, player: { name: me, color: withPet(color) }, ptok });
        btn.disabled = false; btn.textContent = 'انضمام';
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
    else $('#v-game').innerHTML = '<div class="wait dots" style="margin-top:40vh">جارٍ الانضمام</div>';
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
    $('#v-game').innerHTML = '<div class="panel" style="margin-top:30vh;text-align:center"><h2>أخرجك المضيف من اللعبة</h2><button class="link-btn primary" id="kOk">رجوع</button></div>';
    $('#kOk').onclick = () => { G.g = 0; show('home'); };
  }
  function lost() {
    clearTimeout(G.pollT); S.active = null; save(); G.g = 0;
    toast('تعذّر الوصول إلى هذه اللعبة'); show('home');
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
    sheet('<h2>' + esc(gm.name) + ' <span class="num">#' + gm.id + '</span></h2><p>' + (done ? 'انتهت اللعبة وحُفظت في السجل.' : 'رمز اللعبة: <b class="ltr">' + esc(gm.code || '') + '</b>') + '</p>' +
      (!done ? '<button class="link-btn" id="mShare">' + IC.share + 'مشاركة رابط الانضمام</button>' : '') +
      (host ? '<button class="link-btn" id="mRename">تغيير اسم اللعبة</button>' : '') +
      '<button class="link-btn" id="mMe">تغيير اسمي ولوني</button>' +
      (host && !done ? '<button class="link-btn danger" id="mEnd">إنهاء اللعبة للجميع</button>' : '') +
      (!done ? '<button class="link-btn danger" id="mLeave">الخروج من اللعبة</button>' : '') +
      '<button class="link-btn" id="mClose">إغلاق</button>', () => {
      const b = (id, f) => { const el = $('#' + id); if (el) el.onclick = f; };
      b('mShare', () => { closeSheet(); shareJoin(); });
      b('mRename', () => renameSheet());
      b('mMe', () => meSheet());
      b('mEnd', () => confirmSheet('إنهاء اللعبة؟', 'تنتهي اللعبة للجميع وتُحتسب النتيجة على الجولات المكتملة.', 'إنهاء اللعبة', () => act({ a: 'end' }), true));
      b('mLeave', () => confirmSheet('الخروج من اللعبة؟', host ? 'تنتقل الإدارة إلى لاعب آخر، ويمكنك العودة بالرمز نفسه.' : 'يمكنك العودة بالرمز نفسه.', 'خروج', async () => {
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
    sheet('<h2>اسمي ولوني</h2><input class="tin" id="meName" maxlength="20" value="' + esc(me.name) + '"><div class="colors big" id="cgColor" style="margin-top:14px">' + COLORS.map((c, i) => '<button type="button" data-c="' + i + '" style="background:' + c + '" class="' + (i === (me.color || 0) % 12 ? 'on' : '') + '"></button>').join('') + '</div><button class="link-btn primary" id="meGo">حفظ</button>', (root) => {
      $$('#cgColor button', root).forEach((b) => (b.onclick = () => $$('#cgColor button', root).forEach((x) => x.classList.toggle('on', x === b))));
      $('#meGo').onclick = async () => {
        const n = $('#meName').value.trim(); if (!n) return;
        const color = +$('#cgColor .on').dataset.c;
        S.name = n; S.color = color; save(); closeSheet();
        await act({ a: 'me', player: { name: n, color: withPet(color) } });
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
    const gm = G.s.game, text = 'انضم إلينا في «' + gm.name + '» على تطبيق حرف 🔤\nالرمز: ' + gm.code + '\n' + joinURL();
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('تم نسخ الرابط والرمز'); } catch (e) { toast(joinURL()); }
  }
  function qrSVG(text) {
    try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { return ''; }
  }

  /* ----- غرفة الانتظار ----- */
  function rLobby() {
    const s = G.s, gm = s.game, host = isHost(), st = gm.settings, ps = activePlayers();
    $('#v-game').innerHTML = gtop('الرمز ' + gm.code) +
      '<div class="gl codebox"><div class="cl"><small>رمز اللعبة</small><div class="code">' + esc(gm.code) + '</div><small>امسحوا رمز QR أو اكتبوا الرمز</small>' +
      '<div class="cbtns"><button id="lbCopy">' + 'نسخ الرمز' + '</button><button id="lbShare">مشاركة الرابط</button></div></div>' +
      '<div class="qr" aria-label="رمز QR للدخول" role="img">' + qrSVG(joinURL()) + '</div></div>' +
      '<div class="panel"><h2>اللاعبون <span style="color:var(--dim);font-weight:500;font-size:14px">(' + ps.length + ')</span></h2>' +
      '<p class="sub">' + (host ? (kindOf(gm) === 'harf' ? 'اضغط على أي لاعب لمنحه وقتاً إضافياً أو إخراجه.' : 'اضغط على أي لاعب لإخراجه.') : 'اضغط على اسمك لتغييره.') + '</p>' +
      '<div class="pls">' + ps.map((p) => '<button class="pl" data-p="' + p.id + '">' + av(p.name, p.color, '', p.on) +
        '<span class="pn"><b>' + esc(p.name) + (p.id === s.me ? ' (أنت)' : '') + '</b><small>' + (p.on ? 'متصل' : 'غير متصل') + '</small></span>' +
        (p.extra ? '<span class="pill extra">+' + p.extra + ' ث</span>' : '') + (p.id === gm.host ? '<span class="pill host">المضيف</span>' : '') + '</button>').join('') + '</div></div>' +
      (kindOf(gm) !== 'harf' ? '<div class="panel"><h2>' + esc(KIND[gm.kind].name) + '</h2><ul class="ghow" style="margin-top:8px">' + KIND[gm.kind].how.filter(([e]) => e !== '🤖').map(([e, t]) => '<li><b>' + e + '</b><span>' + t + '</span></li>').join('') + '</ul>' +
        '<div class="chips"><span class="chip">' + st.rounds + (gm.kind === 'word' ? ' كلمات' : ' جولات') + '</span><span class="chip">' + (st.time >= 120 ? st.time / 60 + ' دقائق' : st.time + ' ثانية') + (gm.kind === 'word' ? ' لكل كلمة' : ' لكل جولة') + '</span></div>'
      : '<div class="panel"><h2>الإعدادات</h2><div class="chips">' + st.cats.map((c) => '<span class="chip">' + esc(c) + '</span>').join('') + '</div>' +
      '<div class="chips"><span class="chip">' + st.rounds + ' جولات</span><span class="chip">' + st.time + ' ثانية</span><span class="chip">' + (st.mode === 'stop' ? 'ستوب!' : 'عند انتهاء الوقت') + '</span>' + (st.hard ? '<span class="chip">الحروف الصعبة</span>' : '') + '</div>') +
      (host ? '<div class="row2"><button class="link-btn" id="lbEdit">تعديل الإعدادات</button><button class="link-btn" id="lbLock">' + (gm.locked ? 'فتح باب الانضمام' : 'إغلاق باب الانضمام') + '</button></div>' : '') +
      (gm.locked ? '<p class="sub" style="margin-top:10px">باب الانضمام مغلق، فلا يمكن لأحد جديد الدخول.</p>' : '') + '</div>' +
      (host ? '<div class="stickb"><button class="link-btn primary" id="lbStart"' + (ps.length < 1 ? ' disabled' : '') + '>ابدأ اللعب</button></div>' + (ps.length < 2 ? '<p class="wait">يمكنك البدء وحدك، لكن المتعة أكبر مع الآخرين</p>' : '')
        : '<p class="wait"><span class="dots">بانتظار أن يبدأ المضيف</span></p>');
    bindTop();
    $('#lbCopy').onclick = async () => { try { await navigator.clipboard.writeText(gm.code); toast('تم نسخ الرمز'); } catch (e) { toast(gm.code); } };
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
      (kindOf(G.s.game) === 'harf' ? '<div class="flabel">وقت إضافي (للصغار)</div><div class="seg wide" id="exSeg">' + EXTRAS.map((n) => '<button data-v="' + n + '" class="' + (n === (p.extra || 0) ? 'on' : '') + '">' + (n ? '+' + n : 'لا شيء') + '</button>').join('') + '</div>' +
      '<p style="margin-top:8px;font-size:13px">ثوانٍ إضافية على وقت الجولة وبعد «ستوب!».</p>' : '') +
      (mine ? '<button class="link-btn" id="psMe">تغيير اسمي ولوني</button>' : '<button class="link-btn danger" id="psKick">إخراجه من اللعبة</button>') +
      '<button class="link-btn" id="psClose">تم</button>', () => {
      $$('#exSeg button').forEach((b) => (b.onclick = async () => { $$('#exSeg button').forEach((x) => x.classList.toggle('on', x === b)); await act({ a: 'extra', player: pid, v: +b.dataset.v }); }));
      if ($('#psKick')) $('#psKick').onclick = () => confirmSheet('إخراج ' + p.name + '؟', 'لن يتمكن من العودة إلى هذه اللعبة.', 'إخراج', () => act({ a: 'kick', player: pid }), true);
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
      '<div class="gl phead"><span class="ptile">' + showL(gm.letter) + '</span><span class="pm"><b>حرف ' + esc(LNAME[gm.letter] || '') + '</b><small>' + (st.mode === 'stop' ? 'أكمل كل الخانات واضغط «ستوب!»' : 'اكتب قبل انتهاء الوقت') + '</small></span>' +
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
    w.hidden = !bad; if (bad) w.textContent = '«' + v.trim() + '» لا تبدأ بحرف ' + showL(G.s.game.letter);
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
    if (r.error) { if (r.error === 'incomplete') toast('أكمل كل الخانات بكلمات تبدأ بالحرف'); else if (r.error !== 'closed' && a !== 'save') toast(errText(r.error)); return r; }
    if (a !== 'save') onState(r);
    return r;
  }
  function locked() { return meP().done || nowS() >= myDeadline() || G.s.game.status !== 'play'; }
  function actBtn() {
    const b = $('#pAct'); if (!b) return;
    const st = G.s.game.settings, done = meP().done, over = nowS() >= myDeadline();
    if (done) { b.disabled = true; b.textContent = 'سلّمت ✓ بانتظار البقية'; return; }
    if (over) { b.disabled = true; b.textContent = 'انتهى الوقت ⏰ جارٍ جمع الإجابات'; return; }
    if (st.mode === 'stop' && !G.s.game.stop_at) {
      const L = norm(G.s.game.letter), full = G.ans.every((x) => { const n = norm(x); return n && n[0] === L; });
      b.disabled = !full; b.textContent = full ? 'ستوب! انتهيت' : 'ستوب! (أكمل كل الخانات بشكل صحيح)';
    } else { b.disabled = false; b.textContent = 'انتهيت، سلّم إجاباتي'; }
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
        ban.innerHTML = '<div class="banner stop"><span class="grow">' + who + (gm.stop_by === s.me ? ' بقيت للآخرين ثوانٍ' : ' سلّم إجاباتك بسرعة') + '</span></div>';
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
      r.onerror = () => { btn.classList.remove('rec'); toast('لم أسمعك، حاول مرة أخرى أو اكتبها'); };
      r.start();
    } catch (e) { btn.classList.remove('rec'); }
  }

  /* ----- التصحيح والتصويت ----- */
  const ST_TXT = { uniq: 'فريدة +10', dup: 'مكررة +5', bad: 'حرف خاطئ', rej: 'مرفوضة', empty: '—' };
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
      '<div class="gl phead"><span class="ptile sm">' + showL(gm.letter) + '</span><span class="pm"><b>التصحيح</b><small>' + (host ? 'أنت تتنقل بين الفئات، والجميع يصوّت' : 'المضيف يتنقل بين الفئات، وصوّت أنت') + '</small></span><span class="pill">مجموعك ' + myTotal + '</span></div>' +
      '<div class="cats">' + st.cats.map((x, i) => '<button data-c="' + i + '" class="' + (i === c ? 'on' : i <= gm.rcat ? 'seen' : '') + '">' + esc(x) + '</button>').join('') + '</div>' +
      '<div class="rtitle">' + esc(st.cats[c]) + ' بحرف ' + showL(gm.letter) + '<small>' + (c === gm.rcat ? 'الإجابة التي يرفضها أغلب اللاعبين لا تُحتسب' : 'تشاهد فئة غير التي يعرضها المضيف') + '</small></div>' +
      order.map((p) => {
        const e = s.review[p.id][c], mine = p.id === s.me, mv = (s.myVotes || {})[p.id + '|' + c];
        const stCls = e.tie ? 'tie' : e.st, stTxt = e.tie ? 'تعادل، والقرار للمضيف' : ST_TXT[e.st];
        return '<div class="ans' + (mine ? ' me' : '') + '"><div class="a1">' + av(p.name, p.color) + '<span class="aw"><small>' + esc(p.name) + (mine ? ' (أنت)' : '') + '</small>' + (e.t ? '<b>' + esc(e.t) + '</b>' : '<b class="none">لم يكتب شيئاً</b>') + '</span>' +
          (host && e.t ? '<button class="st ' + stCls + '" data-p="' + p.id + '" data-c="' + c + '">' + stTxt + '</button>' : '<span class="st ' + stCls + '">' + stTxt + '</span>') + '</div>' +
          (e.t ? (mine ? '<div class="votes"><span class="q">رأيهم: ✓ ' + e.acc + ' · ✗ ' + e.rej + '</span></div>'
            : '<div class="votes"><span class="q">تُحتسب؟</span><button class="vb yes' + (mv === 1 ? ' on' : '') + '" data-p="' + p.id + '" data-v="1">' + IC.check + e.acc + '</button><button class="vb no' + (mv === 0 ? ' on' : '') + '" data-p="' + p.id + '" data-v="0">' + IC.x + e.rej + '</button></div>') : '') +
          (e.ovr !== null ? '<div class="ovr">قرار المضيف: ' + (e.ovr ? 'تُحتسب' : 'لا تُحتسب') + '</div>' : '') + '</div>';
      }).join('') +
      (host ? '<div class="stickb">' + (gm.rcat < st.cats.length - 1 ? '<button class="link-btn primary" id="rvNext">الفئة التالية: ' + esc(st.cats[gm.rcat + 1]) + '</button>' : '<button class="link-btn primary" id="rvNext">اعرض نتيجة الجولة</button>') + '</div>' +
        (gm.rcat < st.cats.length - 1 ? '<button class="txt-btn" id="rvFinish" style="display:block;margin:6px auto 0">إنهاء التصحيح وعرض النتيجة</button>' : '') : '<p class="wait"><span class="dots">المضيف يتنقل بين الفئات</span></p>');
    window.scrollTo(0, full ? 0 : sy);
    bindTop();
    $$('.cats button').forEach((b) => (b.onclick = () => { const i = +b.dataset.c; if (host) { G.viewCat = null; act({ a: 'cat', cat: i }); } else { G.viewCat = i; rReview(false); } }));
    $$('.vb').forEach((b) => (b.onclick = () => {
      const pid = b.dataset.p, v = +b.dataset.v, cur = (G.s.myVotes || {})[pid + '|' + c];
      SND.pop(); act({ a: 'vote', player: pid, cat: c, v: cur === v ? null : v });
    }));
    $$('button.st').forEach((b) => (b.onclick = () => decideSheet(b.dataset.p, +b.dataset.c)));
    if ($('#rvNext')) $('#rvNext').onclick = (e) => { e.currentTarget.disabled = true; act({ a: 'next' }); };
    if ($('#rvFinish')) $('#rvFinish').onclick = () => confirmSheet('إنهاء التصحيح؟', 'تُحتسب الفئات المتبقية كما هي.', 'اعرض النتيجة', () => act({ a: 'next', finish: 1 }));
    const on = $('.cats button.on'); if (on && on.scrollIntoView) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  function decideSheet(pid, c) {
    const e = G.s.review[pid][c], p = pById(pid);
    sheet('<h2>قرار المضيف</h2><p>«' + esc(e.t) + '» من ' + esc(p.name) + ' · ✓ ' + e.acc + ' · ✗ ' + e.rej + '</p>' +
      '<button class="link-btn primary" data-v="1">تُحتسب</button><button class="link-btn danger" data-v="0">لا تُحتسب</button><button class="link-btn" data-v="-1">اتركها للتصويت</button>', (root) => {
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
      (host ? '<div class="stickb"><button class="link-btn primary" id="scNext">' + (last ? 'النتيجة النهائية' : 'الجولة التالية') + '</button></div>' + (!last ? '<button class="txt-btn" id="scEnd" style="display:block;margin:6px auto 0">إنهاء اللعبة هنا</button>' : '')
        : '<p class="wait"><span class="dots">' + (last ? 'بانتظار أن يعرض المضيف النتيجة' : 'بانتظار أن يبدأ المضيف الجولة التالية') + '</span></p>');
    bindTop();
    if ($('#scNext')) $('#scNext').onclick = (e) => { e.currentTarget.disabled = true; act({ a: 'next' }); };
    if ($('#scEnd')) $('#scEnd').onclick = () => confirmSheet('إنهاء اللعبة؟', 'تُحتسب النتيجة على ' + gm.round + ' جولات.', 'إنهاء اللعبة', () => act({ a: 'end' }), true);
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
      (win.length ? (win.length > 1 ? 'تعادل! ' : 'الفائز: ') + esc(win.map((w) => w.name).join(' و ')) : 'لا نقاط! هل نعيد اللعبة؟') + '</div>') +
      podiumHTML(rows) +
      '<div class="gl tbl">' + rows.map((p) => '<div class="tr' + (p.rank === 1 && p.score ? ' lead' : '') + '"><span class="rk">' + p.rank + '</span><span class="who">' + av(p.name, p.color, 'sm') + '<b>' + esc(p.name) + '</b></span><span></span><span class="tot">' + p.score + '</span></div>').join('') + '</div>' +
      roundsGrid(s.rounds, rows, kindOf(gm)) +
      '<p class="wait">حُفظت في السجل: <bdi>#' + gm.id + '</bdi> · ' + esc(gm.name) + (() => { const me = rows.find((p) => p.id === s.me); if (!me || !(s.results && s.results.rounds)) return ''; const top = Math.max(0, ...rows.map((p) => p.score)); return '<br>حصلت على ' + earnedLine(HD.rankStars(1 + rows.filter((p) => p.score > me.score).length, rows.length, top)) + ' في «نقاطي»'; })() + '</p>' +
      '<button class="link-btn primary" id="dnShare">' + IC.share + 'مشاركة النتيجة</button>' +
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
    try { await navigator.clipboard.writeText(text); toast('تم نسخ النتيجة'); } catch (e) { toast('تعذّر النسخ'); }
  }
  function rLeft() {
    $('#v-game').innerHTML = gtop() + '<div class="panel" style="text-align:center;margin-top:20vh"><h2>خرجت من اللعبة</h2><p class="sub">يمكنك العودة إليها ما دامت جارية.</p><button class="link-btn primary" id="lfBack">العودة إلى اللعبة</button><button class="link-btn" id="lfHome">الرئيسية</button></div>';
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
    easy: { n: 'سهل', d: 'يفكّر بهدوء', p: { race: 0.5, emoji: 0.4 }, w: [0.5, 0.9] },
    mid: { n: 'متوسط', d: 'سريع نوعاً ما', p: { race: 0.72, emoji: 0.62 }, w: [0.3, 0.7] },
    hard: { n: 'صعب', d: 'سريع جداً', p: { race: 0.9, emoji: 0.85 }, w: [0.14, 0.45] }
  };
  const MEDAL = ['🥇', '🥈', '🥉'];
  const EMO_CAT = { 'شيء': 'شيء', 'أكلة': 'أكلة', 'مكان': 'مكان', 'مهنة': 'مهنة', 'مناسبة': 'مناسبة', 'قصة': 'قصة', 'مثل': 'مثل شعبي' };
  const secs = (ms) => (Math.max(0, ms) / 1000).toFixed(1);

  function kindIcon(k) {
    if (k === 'race') return '<span class="gi"><span class="t">س</span><span class="bolt"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.5z"/></svg></span></span>';
    if (k === 'emoji') return '<span class="gi"><span class="e">🦁👑</span></span>';
    if (k === 'word') return '<span class="gi"><span class="wq"><i class="g">ك</i><i class="o">ت</i><i class="x">ا</i><i class="g">ب</i></span></span>';
    if (k === 'snake') return '<span class="gi"><span class="e">🐍</span><span class="t sm">ح</span></span>';
    if (k === 'rocket') return '<span class="gi"><span class="e">🚀</span><span class="plt">🪐</span></span>';
    return '<span class="gi"><span class="pp"><svg viewBox="0 0 24 24" fill="none" stroke="#3C6189" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 12h6M9 16h4"/></svg></span></span>';
  }
  function renderGames() {
    const box = $('#gamesBox'); if (!box) return;
    const MODE = { solo: ['فردي', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/></svg>'], multi: ['جماعي', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.2 2.9-5 6-5s5.4 1.8 6 5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.3c2.6-.4 4.6 1.3 5 4.4"/></svg>'], paper: ['على ورقة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>'] };
    const modes = (k) => '<span class="modes">' + KIND[k].modes.map((m) => '<span>' + MODE[m][1] + MODE[m][0] + '</span>').join('') + '</span>';
    box.innerHTML = ['race', 'word', 'emoji', 'snake', 'rocket', 'harf'].map((k) => '<button class="gcard ' + k + '" data-k="' + k + '">' + (KIND[k].isNew ? '<span class="new">جديدة</span>' : '') + kindIcon(k) +
      '<b>' + KIND[k].name + '</b>' + modes(k) + '</button>').join('');
    $$('.gcard', box).forEach((b) => (b.onclick = () => { SND.pop(); openKind(b.dataset.k); }));
  }
  function openKind(k) {
    if (k === 'snake' || k === 'rocket') return snakeSheet(k);
    const K = KIND[k];
    const head = '<div class="kh"><span class="gcard ' + k + '" style="min-height:0;padding:8px;border-radius:18px;box-shadow:none">' + kindIcon(k) + '</span><span><h2>' + K.name + '</h2><small>' + K.short + '</small></span></div>';
    const how = '<ul class="ghow">' + K.how.map(([e, t]) => '<li><b>' + e + '</b><span>' + t + '</span></li>').join('') + '</ul>';
    if (k === 'harf') {
      sheet(head + how + '<button class="link-btn primary" id="okMulti">' + IC.group + 'لعب جماعي</button><button class="link-btn" id="okPaper">اللعب على الورق<small style="font-weight:500;color:var(--dim)">&nbsp;· دون إنترنت</small></button>', () => {
        $('#okMulti').onclick = () => openCreate();
        $('#okPaper').onclick = () => openPaperSetup();
      });
      return;
    }
    if (k === 'word') {
      const W = wdStats(), today = HD.dayNo(), ds = W.dstate && W.dstate.day === today ? W.dstate : null;
      sheet(head + how +
        '<button class="link-btn primary" id="okDaily">' + (ds && ds.done ? (ds.solved ? '✓ حللت كلمة اليوم بـ' + ds.rows.length + ' · عرض النتيجة' : 'كلمة اليوم · عرض النتيجة') : ds ? 'أكمل كلمة اليوم' : 'كلمة اليوم') + '</button>' +
        '<div class="row2"><button class="link-btn" id="okPractice">تدريب فردي</button><button class="link-btn" id="okMulti">' + IC.group + 'لعب جماعي</button></div>' +
        (W.played ? '<div class="flabel">إحصائياتك</div>' + wdStatsHTML(W) : ''), () => {
        $('#okDaily').onclick = () => { closeSheet(); wordSolo('daily'); };
        $('#okPractice').onclick = () => { closeSheet(); wordSolo('practice'); };
        $('#okMulti').onclick = () => openCreate(null, 'word');
      });
      return;
    }
    sheet(head + how + '<button class="link-btn primary" id="okSolo">' + IC.play + 'لعب فردي ضد «حرّوف»</button><button class="link-btn" id="okMulti">' + IC.group + 'لعب جماعي</button>', () => {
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
      const ph1 = em ? '<div class="kp-cat sm"><span class="kp-pill">' + esc(EMO_CAT[P.c] || P.c || '') + '</span><small>' + (ph === 'count' ? 'استعد…' : 'ما المقصود؟') + '</small></div>' +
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
        if (!em) { const n = norm(v); if (n[0] !== norm(P.l)) { kMsg('«' + v + '» لا تبدأ بحرف ' + showL(P.l), 'bad'); SND.no(); shakeIt(inp); return; } }
        const go = $('#kGo', el); go.disabled = true;
        const r = await H.submit(v);
        if (go.isConnected) go.disabled = false;
        if (r && r.error) {
          if (r.error === 'wrong') { SND.no(); vib(80); shakeIt(inp); inp.select(); kMsg('إجابة غير صحيحة، حاول مرة أخرى', 'bad'); return; }
          if (r.error === 'letter') { SND.no(); kMsg('يجب أن تبدأ بحرف ' + showL(P.l), 'bad'); return; }
          if (r.error !== 'closed') toast(errText(r.error));
          return;
        }
        SND.ok(); vib(40);
      };
      inp.addEventListener('input', () => { const n = norm(inp.value); if (!em && n && n[0] !== norm(P.l)) kMsg('يجب أن تبدأ بحرف ' + showL(P.l), 'warn'); else if (!m.mine) kMsg('', ''); });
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
    if (m.mine) kMsg(m.kind === 'emoji' ? 'صحيح! 🎉 حللتها في ' + secs(m.mine.t) + ' ث' : 'أجبت «' + m.mine.txt + '» ✓' + (m.mine.ok ? '' : ' (تُعرض على البقية)'), 'ok');
    else if (over) kMsg('انتهى الوقت ⏰', 'bad');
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
        '<span class="w"><b>' + esc(a.txt) + (em ? '' : !a.valid ? '<span class="no">مرفوضة</span>' : !a.ok ? '<span class="q">غير موجودة في القاموس</span>' : '') + '</b><small>' + esc(mine ? 'أنت' : p.name) + ' · ' + secs(a.t) + ' ث</small></span>' +
        (!em && !a.ok && !mine && H.reject ? '<button class="rjb' + (a.mine ? ' on' : '') + '" data-p="' + a.pid + '">' + IC.x + 'غير صحيحة' + (a.rej ? ' ' + a.rej : '') + '</button>' : '') +
        '<span class="pts">' + (a.pts ? '+' + a.pts : '0') + '</span></div>';
    }).join('') + m.players.filter((p) => !answered.has(p.id)).map((p) => '<div class="rva x"><span class="md">—</span>' + av(p.name, p.color, 'sm') + '<span class="w"><b style="font-size:15px;font-weight:600">' + (em ? 'لم يحلّها' : 'لم يُجب') + '</b><small>' + esc(p.me ? 'أنت' : p.name) + '</small></span><span class="pts">0</span></div>').join('');
    const headCard = em
      ? '<div class="gl rvh"><span class="re">' + esc(P.e || '') + '</span><span class="pm"><b>' + esc(P.a || '') + '</b><small>' + esc(EMO_CAT[P.c] || P.c || '') + '</small></span></div>'
      : '<div class="gl rvh"><span class="ptile sm">' + showL(P.l) + '</span><span class="pm"><b>' + esc(P.c || '') + ' بحرف ' + showL(P.l) + '</b><small>' + (R.answers.length ? 'أسرع إجابة صحيحة تحصل على ٣' : 'لم يُجب أحد!') + '</small></span></div>';
    const tot = (p) => p.score + (m.pending ? ((R.answers.find((a) => a.pid === p.id) || {}).pts || 0) : 0);
    const tots = m.players.slice().sort((a, b) => tot(b) - tot(a)).map((p) => '<span class="chip">' + esc(p.me ? 'أنت' : p.name) + ' · <b class="ltr">' + tot(p) + '</b></span>').join('');
    el.innerHTML = head + headCard + rows +
      (R.examples && R.examples.length ? '<div class="rex">كلمات أخرى: ' + R.examples.map((w) => '<b>' + esc(w) + '</b>').join('') + '</div>' : '') +
      '<div class="tots">' + tots + '</div>' +
      '<div class="nxt"><div class="kbar"><i id="kNx"></i></div><small>' + (m.last ? 'النتيجة النهائية بعد ثوانٍ' : 'الجولة التالية بعد ثوانٍ') + '</small>' +
      (H.next ? '<button class="link-btn primary" id="kNext">' + (m.last ? 'النتيجة النهائية' : 'الجولة التالية') + '</button>' : '') + '</div>';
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
      else if (solved) { msg.className = 'wmsg ok'; msg.textContent = 'حللتها بـ' + plural(rows.length, 'محاولة واحدة', 'محاولتين', 'محاولات', 'محاولة') + ' 🎉' + (m.solo ? '' : ' بانتظار البقية'); }
      else if (done) { msg.className = 'wmsg bad'; msg.textContent = m.solo ? 'لم تتمكن من حلّها' : 'انتهت محاولاتك · بانتظار البقية'; }
      else if (!WB.err) { msg.className = 'wmsg'; msg.textContent = 'تبقّت لك ' + (6 - rows.length) + ' من 6 محاولات'; }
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
      if (WB.cur.length < 4) { wErr(el, 'الكلمة من ٤ حروف'); return; }
      WB.busy = true;
      const w = WB.cur; WB.cur = '';
      const r = await H.guess(w);
      WB.busy = false;
      if (r && r.error) { WB.cur = w; if (r.error !== 'closed') wErr(el, r.error === 'len' ? 'الكلمة من ٤ حروف' : errText(r.error)); return; }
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
      list.map((p) => { const r = by[p.id], pr = (m.prog || {})[p.id] || []; return '<div class="rva' + (r && r.solved ? '' : ' x') + (p.me ? ' me' : '') + '">' + av(p.name, p.color, 'sm') + '<span class="w"><b style="font-size:16px">' + esc(p.me ? 'أنت' : p.name) + (r && r.fast ? ' ⚡' : '') + '</b><small>' + (r && r.solved ? 'حلّها بـ' + plural(r.tries, 'محاولة واحدة', 'محاولتين', 'محاولات', 'محاولة') : r ? 'لم يحلّها' : 'لم يلعب') + '</small></span>' + miniHTML(pr) + '<span class="pts">' + (r && r.pts ? '+' + r.pts : '0') + '</span></div>'; }).join('') +
      '<div class="tots">' + m.players.map((p) => Object.assign({}, p, { t: p.score + ((by[p.id] || {}).pts || 0) })).sort((a, b) => b.t - a.t).map((p) => '<span class="chip">' + esc(p.me ? 'أنت' : p.name) + ' · <b class="ltr">' + p.t + '</b></span>').join('') + '</div>' +
      '<div class="nxt"><div class="kbar"><i id="kNx"></i></div><small>' + (m.last ? 'النتيجة النهائية بعد ثوانٍ' : 'الكلمة التالية بعد ثوانٍ') + '</small>' + (H.next ? '<button class="link-btn primary" id="kNext">' + (m.last ? 'النتيجة النهائية' : 'الكلمة التالية') + '</button>' : '') + '</div>';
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
    sheet('<h2>' + KIND[k].name + ' · فردي</h2><p>تلعب ضد «حرّوف» 🤖، ومن يُجب أولاً يحصل على ٣ نقاط والثاني على ٢.</p>' +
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
    const me = { id: 'me', name: S.name || 'أنت', color: myColor(), score: SO.me.score, done: !!SO.me.ans, me: true };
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
    return '<header class="gtop"><div class="gr"><button class="icb" id="sBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>' + KIND[SO.kind].name + '</b><small>فردي ضد حرّوف · ' + LV[SO.lv].n + '</small></div><span class="rchip">' + chip + '</span></div></header>';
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
    if (!SO || SO.phase === 'done' || SO.kind === 'word' || SO.kind === 'snake' || SO.kind === 'kid') return;
    const now = Date.now();
    if (SO.phase === 'play') {
      if (soloKey() !== SO.key) { if (now >= SO.starts) { SND.go(); vib(40); } return soloRender(); }
      if (now >= SO.starts && SO.bot.will && !SO.bot.ans && now - SO.starts >= SO.bot.at && now < SO.ends) {
        SO.bot.ans = { txt: SO.bot.txt, ok: true, t: now - SO.starts }; SND.pop();
        if (!SO.me.ans) kMsg('أجاب حرّوف! أسرِع ⚡', 'warn');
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
    const r = [{ name: S.name || 'أنت', color: myColor(), score: SO.me.score }, { name: BOT.name, color: BOT.color, score: SO.bot.score, bot: true }].sort((a, b) => b.score - a.score);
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
    $('#v-solo').innerHTML = '<header class="gtop"><div class="gr"><button class="icb" id="sBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>' + KIND[SO.kind].name + '</b><small>فردي ضد حرّوف · ' + LV[SO.lv].n + '</small></div><span class="rchip">انتهت</span></div>' +
      '<div class="gx"><div class="win-t">انتهت اللعبة</div><div class="win-n">' + (tie ? 'تعادل! 🤝' : meWin ? 'فزت على حرّوف! 🎉' : 'فاز حرّوف هذه المرة 🤖') + '</div></div></header>' +
      podiumHTML(rows) + '<div class="gl tbl">' + rows.map((p) => '<div class="tr' + (p.rank === 1 && p.score ? ' lead' : '') + '"><span class="rk">' + p.rank + '</span><span class="who">' + av(p.name, p.color, 'sm') + '<b>' + esc(p.name) + '</b></span><span></span><span class="tot">' + p.score + '</span></div>').join('') + '</div>' +
      '<p class="wait">حصلت على ' + earnedLine(HD.soloStars(SO.lv, SO.me.score, SO.bot.score)) + ' في «نقاطي» · ' + (meWin ? (SO.lv !== 'hard' ? 'جرّب المستوى الأصعب؟' : 'بطل! حتى المستوى الصعب لم يهزمك') : 'أعد المحاولة وانتزع الفوز!') + '</p>' +
      '<button class="link-btn primary" id="sAgain">' + IC.play + 'العب مرة أخرى</button><div class="row2"><button class="link-btn" id="sShare">' + IC.share + 'مشاركة</button><button class="link-btn" id="sHome">الرئيسية</button></div>';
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
    confirmSheet('الخروج من اللعبة؟', 'لن تُحفظ اللعبة إذا خرجت قبل نهايتها.', 'خروج', () => { SO = null; show('home'); });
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
    const head = '<header class="gtop"><div class="gr"><button class="icb" id="sBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>كلمة السر</b><small>' + (SO.mode === 'daily' ? 'كلمة اليوم · ' + fmtDate(Date.now()) : 'تدريب فردي') + '</small></div><span class="rchip">' + (st.done ? (st.solved ? 'حللتها ✓' : 'انتهت') : 'المحاولة ' + (st.rows.length + 1) + ' من 6') + '</span></div></header>';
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
      (SO.mode === 'daily' ? '<div class="gl" style="padding:14px;margin-top:10px">' + (st.solved ? '<p class="wait" style="margin:0 0 8px">حصلت على ' + earnedLine(HD.wordStars(st.rows.length)) + ' في «نقاطي»</p>' : '') + wdStatsHTML(W) + '<p class="wait" style="margin:0">الكلمة التالية بعد ' + hh + ' ساعة و' + mm + ' دقيقة</p></div>' : '') +
      '<button class="link-btn primary" id="wShare">' + IC.share + 'مشاركة نتيجتك</button>' +
      '<div class="row2"><button class="link-btn" id="wNew">' + (SO.mode === 'daily' ? 'تدريب' : 'كلمة أخرى') + '</button><button class="link-btn" id="wHome">الرئيسية</button></div>';
    $('#wShare').onclick = async () => {
      const grid = st.rows.map((r) => r.p.split('').map((c) => (c === '2' ? '🟩' : c === '1' ? '🟧' : '⬜')).reverse().join('')).join('\n');
      const text = 'كلمة السر في حرف 🧩 ' + (SO.mode === 'daily' ? fmtDate(Date.now()) + ' ' : '') + (st.solved ? st.rows.length : 'X') + '/6\n' + grid + '\n' + SITE;
      if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(text); toast('تم نسخ النتيجة'); } catch (e) { toast('تعذّر النسخ'); }
    };
    $('#wNew').onclick = () => wordSolo('practice');
    $('#wHome').onclick = () => { SO = null; show('home'); };
  }

  /* ================= ثعبان الحروف (فردي) =================
     تظهر كلمة في الأعلى، والثعبان يأكل حروفها بالترتيب. الحرف الصحيح يطيله، والحرف الخطأ يُنقص قلباً.
     المستويات: سهل (بطيء ويعبر الحواف)، متوسط (الحواف تُنهي اللعبة)، صعب (أسرع ويتسارع مع كل كلمة). */
  const SN_LV = {
    easy: { n: 'سهل', d: 'بطيء ويعبر الحواف', ms: 240, wrap: true, hint: true },
    mid: { n: 'متوسط', d: 'الحواف تُنهي اللعبة', ms: 175, wrap: false, hint: false },
    hard: { n: 'صعب', d: 'أسرع مع كل كلمة', ms: 135, wrap: false, hint: false, speedup: 4 }
  };
  const SN_COLS = 12, SN_ROWS = 15, SN_HEARTS = 3;
  const SN_DECOY = 'ابتجحخدرزسشصطعفقكلمنهوي';
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  let SN = null, snRunning = false;
  function snKick() { if (!snRunning) { snRunning = true; requestAnimationFrame(snakeLoop); } }
  function snakeSheet(k) {
    k = k === 'rocket' ? 'rocket' : 'snake';
    const K = KIND[k], last = (S.soloLast && S.soloLast[k]) || {}, lv = last.lv || 'easy', best = S[k + 'Best'] || {};
    const head = '<div class="kh"><span class="gcard ' + k + '" style="min-height:0;padding:8px;border-radius:18px;box-shadow:none">' + kindIcon(k) + '</span><span><h2>' + K.name + '</h2><small>' + K.short + '</small></span></div>';
    sheet(head + '<ul class="ghow">' + K.how.map(([e, t]) => '<li><b>' + e + '</b><span>' + t + '</span></li>').join('') + '</ul>' +
      '<div class="flabel">المستوى</div><div class="lvl" id="snLv">' + Object.keys(SN_LV).map((x) => '<button type="button" data-v="' + x + '" class="' + (x === lv ? 'on' : '') + '">' + SN_LV[x].n + '<small>' + SN_LV[x].d + '</small>' + (best[x] ? '<small style="color:var(--accent);font-weight:700">الأفضل ' + best[x] + '</small>' : '') + '</button>').join('') + '</div>' +
      '<button class="link-btn primary" id="snGo">' + IC.play + 'ابدأ</button>', (root) => {
      $$('#snLv button', root).forEach((b) => (b.onclick = () => $$('#snLv button', root).forEach((x) => x.classList.toggle('on', x === b))));
      $('#snGo').onclick = () => { const v = $('#snLv .on').dataset.v; S.soloLast = Object.assign({}, S.soloLast, { [k]: { lv: v } }); save(); closeSheet(); snakeStart(v, k); };
    });
  }
  function snakeStart(lv, k) {
    S.soloN = (S.soloN || 0) + 1; save();
    k = k === 'rocket' ? 'rocket' : 'snake';
    const L = SN_LV[lv], cx = Math.floor(SN_COLS / 2), cy = Math.floor(SN_ROWS / 2);
    SN = { lv, L, body: [[cx, cy], [cx + 1, cy], [cx + 2, cy]], dir: 'left', queue: [], grow: 0, hearts: SN_HEARTS, score: 0, words: [], word: null, idx: 0, items: [], ms: L.ms,
      k, sky: k === 'rocket' ? Array.from({ length: 46 }, () => [Math.random(), Math.random(), 0.5 + Math.random() * 1.3, Math.random() * 6]) : null,
      phase: 'count', starts: Date.now() + 3000, last: 0, fx: [], flash: 0, pid: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: S.soloN, created: Date.now() };
    SO = { kind: 'snake', phase: 'play', lv };
    snakeWord();
    show('solo'); snakeUI();
    if (document.fonts && document.fonts.load) document.fonts.load('800 20px "Baloo Bhaijaan 2"').then(() => snakeDraw()).catch(() => {});
    snKick();
  }
  function snFree() {
    const used = new Set(SN.body.map((c) => c[0] + ',' + c[1]).concat(SN.items.map((it) => it.x + ',' + it.y)));
    const h = SN.body[0], out = [];
    for (let y = 0; y < SN_ROWS; y++) for (let x = 0; x < SN_COLS; x++) if (!used.has(x + ',' + y) && Math.abs(x - h[0]) + Math.abs(y - h[1]) > 2) out.push([x, y]);
    return out;
  }
  function snPlace(ch, word) {
    const f = snFree(); if (!f.length) return;
    const [x, y] = f[Math.floor(Math.random() * f.length)];
    SN.items.push({ x, y, ch, word, born: Date.now() });
  }
  function snakeWord() {
    const len = Math.min(6, 3 + Math.floor(SN.words.length / 3));
    let list = HD.snakeWords(len).filter((w) => !SN.words.some((d) => d.w === w[0]));
    if (!list.length) list = HD.snakeWords(3);
    const [w, c] = list[Math.floor(Math.random() * list.length)];
    SN.word = { w, c, ch: Array.from(w.replace(/[ً-ٰٟـ]/g, '')) }; SN.idx = 0; SN.items = [];
    SN.word.ch.forEach((ch) => snPlace(ch, true));
    const pool = Array.from(SN_DECOY).filter((ch) => !SN.word.ch.includes(ch));
    for (let i = 0; i < 3; i++) snPlace(pool[Math.floor(Math.random() * pool.length)], false);
  }
  function snakeUI() {
    const el = $('#v-solo');
    el.innerHTML = '<header class="gtop"><div class="gr"><button class="icb" id="sBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>' + KIND[SN.k].name + '</b><small>فردي · ' + SN.L.n + '</small></div><span class="rchip" id="snScore">0</span></div></header>' +
      '<div class="snw"><div class="snc" id="snCat"></div><div class="snt" id="snTiles"></div><div class="snh" id="snHearts"></div></div>' +
      '<div class="snb' + (SN.k === 'rocket' ? ' space' : '') + '" id="snBoard"><canvas id="snCv"></canvas><div class="snov" id="snOv"></div></div>' +
      '<div class="dpad" id="snPad"><button data-d="up" aria-label="أعلى">' + snArrow(0) + '</button><button data-d="left" aria-label="يسار">' + snArrow(270) + '</button><button data-d="down" aria-label="أسفل">' + snArrow(180) + '</button><button data-d="right" aria-label="يمين">' + snArrow(90) + '</button></div>';
    $('#sBack').onclick = snakeQuit;
    $$('#snPad button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); snTurn(b.dataset.d); }));
    const bd = $('#snBoard');
    let sx = 0, sy = 0, st = false;
    bd.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = true; }, { passive: true });
    bd.addEventListener('touchmove', (e) => {
      if (!st) return; const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      snTurn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); sx = t.clientX; sy = t.clientY;
    }, { passive: true });
    bd.addEventListener('touchend', () => { st = false; }, { passive: true });
    snakeSize(); snakeTop(); snakeDraw();
  }
  const snArrow = (deg) => '<svg viewBox="0 0 24 24" style="transform:rotate(' + deg + 'deg)" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>';
  function snakeSize() {
    const cv = $('#snCv'), bd = $('#snBoard'); if (!cv) return;
    const top = bd.getBoundingClientRect().top + window.scrollY, pad = $('#snPad').offsetHeight + 24 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-b')) || 0);
    const availH = Math.max(260, window.innerHeight - top - pad), availW = bd.clientWidth;
    const cell = Math.floor(Math.min(availW / SN_COLS, availH / SN_ROWS));
    const dpr = window.devicePixelRatio || 1;
    SN.cell = cell; cv.style.width = cell * SN_COLS + 'px'; cv.style.height = cell * SN_ROWS + 'px';
    cv.width = cell * SN_COLS * dpr; cv.height = cell * SN_ROWS * dpr;
    SN.ctx = cv.getContext('2d'); SN.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', () => { if (SN && current === 'solo' && SO && SO.kind === 'snake' && $('#snCv')) { snakeSize(); snakeDraw(); } });
  function snTurn(d) {
    if (!SN || SN.phase === 'over') return;
    const last = SN.queue.length ? SN.queue[SN.queue.length - 1] : SN.dir;
    const a = DIRS[d], b = DIRS[last];
    if (d === last || (a[0] === -b[0] && a[1] === -b[1])) return;
    if (SN.queue.length < 2) SN.queue.push(d);
    if (SN.phase === 'paused') snResume();
  }
  document.addEventListener('keydown', (e) => {
    if (current !== 'solo' || !SN || !SO || SO.kind !== 'snake' || $('#sheetBg').classList.contains('on')) return;
    const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }[e.key];
    if (k) { e.preventDefault(); snTurn(k); }
    if (e.key === ' ' || e.key === 'Escape') { e.preventDefault(); if (SN.phase === 'play') snPause(); else if (SN.phase === 'paused') snResume(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && SN && SN.phase === 'play') snPause(); });
  function snPause() {
    SN.phase = 'paused';
    const ov = $('#snOv'); if (ov) { ov.innerHTML = '<div class="snbox"><b>متوقفة مؤقتاً</b><button class="link-btn primary" id="snCont">' + IC.play + 'متابعة</button></div>'; ov.classList.add('on'); $('#snCont').onclick = snResume; }
  }
  function snResume() {
    if (!SN || SN.phase !== 'paused') return;
    SN.phase = 'count'; SN.starts = Date.now() + 2000; const ov = $('#snOv'); if (ov) { ov.classList.remove('on'); ov.innerHTML = ''; }
    snKick();
  }
  function snakeLoop() {
    if (!SN || current !== 'solo' || !SO || SO.kind !== 'snake') { snRunning = false; return; }
    const now = Date.now();
    if (SN.phase === 'count') {
      const n = Math.ceil((SN.starts - now) / 1000);
      if (n !== SN.cd) { SN.cd = n; if (n > 0) SND.tick(); }
      if (now >= SN.starts) { SN.phase = 'play'; SN.last = now; SND.go(); }
    } else if (SN.phase === 'play' && now - SN.last >= SN.ms) {
      SN.last = now; snStep();
    }
    if (SN.phase === 'over' || SN.phase === 'paused') { snakeDraw(); snRunning = false; return; }
    snakeDraw();
    requestAnimationFrame(snakeLoop);
  }
  function snStep() {
    if (SN.queue.length) SN.dir = SN.queue.shift();
    const d = DIRS[SN.dir], h = SN.body[0];
    let nx = h[0] + d[0], ny = h[1] + d[1];
    if (SN.L.wrap) { nx = (nx + SN_COLS) % SN_COLS; ny = (ny + SN_ROWS) % SN_ROWS; }
    else if (nx < 0 || ny < 0 || nx >= SN_COLS || ny >= SN_ROWS) return snOver('اصطدمت بالحافة');
    const willGrow = SN.grow > 0;
    const bodyCheck = willGrow ? SN.body : SN.body.slice(0, -1);
    if (bodyCheck.some((c) => c[0] === nx && c[1] === ny)) return snOver('اصطدمت بنفسك');
    SN.body.unshift([nx, ny]);
    if (SN.grow > 0) SN.grow--; else SN.body.pop();
    const i = SN.items.findIndex((it) => it.x === nx && it.y === ny);
    if (i < 0) return;
    const it = SN.items[i];
    SN.items.splice(i, 1);
    if (it.ch === SN.word.ch[SN.idx]) {
      SN.idx++; SN.grow++; SN.score++; SND.ok(); vib(25);
      SN.fx.push({ x: nx, y: ny, t: Date.now(), txt: '+1', ok: true });
      if (SN.idx >= SN.word.ch.length) {
        const bonus = SN.word.ch.length;
        SN.score += bonus; SN.words.push({ w: SN.word.w, c: SN.word.c }); SND.win(); vib([40, 30, 40]);
        SN.fx.push({ x: nx, y: ny, t: Date.now(), txt: '+' + bonus + ' «' + SN.word.w + '»', ok: true, big: true });
        if (SN.L.speedup) SN.ms = Math.max(85, SN.ms - SN.L.speedup);
        snakeWord();
      }
    } else {
      SN.hearts--; SN.flash = Date.now(); SND.no(); vib(120);
      SN.fx.push({ x: nx, y: ny, t: Date.now(), txt: '✗', ok: false });
      snPlace(it.ch, it.word);
      if (SN.hearts <= 0) { snakeTop(); return snOver('انتهت القلوب'); }
    }
    snakeTop();
  }
  function snakeTop() {
    const w = SN.word; if (!w || !$('#snTiles')) return;
    $('#snCat').textContent = w.c;
    $('#snTiles').innerHTML = w.ch.map((ch, i) => '<i class="' + (i < SN.idx ? 'ok' : i === SN.idx ? 'nx' : '') + '">' + esc(ch) + '</i>').join('');
    $('#snHearts').innerHTML = Array.from({ length: SN_HEARTS }, (_, i) => '<span class="' + (i < SN.hearts ? '' : 'off') + '">♥</span>').join('');
    $('#snScore').textContent = SN.score + ' نقطة';
  }
  function snColors() {
    const cs = getComputedStyle(document.documentElement), dark = document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    return { a: dark ? '#13302C' : '#F3EBDC', b: dark ? '#10292600' : '#FAF5EA00', bg: dark ? '#102624' : '#FBF6EC', tile: dark ? '#FFF1DB' : '#FFF6E6', ink: '#0A4F49', edge: dark ? '#0A1A18' : '#E6D8BE', dark, fg: cs.getPropertyValue('--fg') };
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function snakeDraw() {
    const c = SN && SN.ctx; if (!c) return;
    const z = SN.cell, W = z * SN_COLS, Hh = z * SN_ROWS, C = snColors(), now = Date.now();
    const RK = SN.k === 'rocket';
    c.clearRect(0, 0, W, Hh);
    if (RK) rkBg(c, W, Hh, z, now);
    else {
      c.fillStyle = C.bg; c.fillRect(0, 0, W, Hh);
      c.fillStyle = C.a;
      for (let y = 0; y < SN_ROWS; y++) for (let x = 0; x < SN_COLS; x++) if ((x + y) % 2) c.fillRect(x * z, y * z, z, z);
    }
    if (SN.flash && now - SN.flash < 260) { c.fillStyle = 'rgba(226,75,60,' + (0.28 * (1 - (now - SN.flash) / 260)) + ')'; c.fillRect(0, 0, W, Hh); }
    // الحروف
    const next = SN.word && SN.word.ch[SN.idx];
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const it of SN.items) {
      const age = Math.min(1, (now - it.born) / 220), s = z * (0.72 + 0.14 * age), ox = it.x * z + (z - s) / 2, oy = it.y * z + (z - s) / 2;
      const hint = SN.L.hint && it.ch === next;
      if (RK) { rkItem(c, it.ch, ox + s / 2, oy + s / 2, s / 2, hint); continue; }
      c.fillStyle = C.edge; rr(c, ox, oy + 2.5, s, s, s * 0.28); c.fill();
      c.fillStyle = hint ? '#FFD08A' : C.tile; rr(c, ox, oy, s, s, s * 0.28); c.fill();
      if (hint) { c.strokeStyle = '#F5841F'; c.lineWidth = 2; rr(c, ox + 1, oy + 1, s - 2, s - 2, s * 0.26); c.stroke(); }
      c.fillStyle = C.ink; c.font = '800 ' + Math.round(s * 0.62) + 'px "Baloo Bhaijaan 2","IBM Plex Sans Arabic",sans-serif';
      c.fillText(it.ch, ox + s / 2, oy + s / 2 + s * 0.1);
    }
    // الثعبان (أو الصاروخ وذيله)
    const n = SN.body.length;
    if (RK) rkBody(c, z, now);
    else for (let i = n - 1; i >= 0; i--) {
      const [x, y] = SN.body[i], k = n > 1 ? i / (n - 1) : 0;
      const pad = i === 0 ? z * 0.04 : z * (0.1 + 0.06 * k);
      const r = Math.round(245 + (22 - 245) * k), g = Math.round(132 + (160 - 132) * k), bl = Math.round(31 + (143 - 31) * k);
      c.fillStyle = 'rgb(' + r + ',' + g + ',' + bl + ')';
      rr(c, x * z + pad, y * z + pad, z - pad * 2, z - pad * 2, (z - pad * 2) * 0.38); c.fill();
    }
    // العيون
    if (n && !RK) {
      const [hx, hy] = SN.body[0], d = DIRS[SN.dir], cx = hx * z + z / 2, cy = hy * z + z / 2, px = -d[1], py = d[0];
      for (const sgn of [-1, 1]) {
        const ex = cx + d[0] * z * 0.14 + px * sgn * z * 0.2, ey = cy + d[1] * z * 0.14 + py * sgn * z * 0.2;
        c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, z * 0.13, 0, 7); c.fill();
        c.fillStyle = '#1B2A28'; c.beginPath(); c.arc(ex + d[0] * z * 0.04, ey + d[1] * z * 0.04, z * 0.065, 0, 7); c.fill();
      }
    }
    // النقاط الطائرة
    SN.fx = SN.fx.filter((f) => now - f.t < 900);
    for (const f of SN.fx) {
      const p = (now - f.t) / 900;
      c.globalAlpha = 1 - p; c.fillStyle = f.ok ? (RK ? '#7CF2B4' : '#17865A') : (RK ? '#FF7A7A' : '#D9412F');
      c.font = '800 ' + Math.round(z * (f.big ? 0.6 : 0.55)) + 'px "Baloo Bhaijaan 2","IBM Plex Sans Arabic",sans-serif';
      const fx = Math.min(W - z * 2, Math.max(z * 2, f.x * z + z / 2));
      c.fillText(f.txt, fx, f.y * z + z / 2 - p * z * 1.2);
      c.globalAlpha = 1;
    }
    // العد التنازلي
    if (SN.phase === 'count') {
      c.fillStyle = RK ? 'rgba(5,8,30,.45)' : 'rgba(10,60,55,.35)'; c.fillRect(0, 0, W, Hh);
      c.fillStyle = '#fff'; c.font = '800 ' + Math.round(z * 2.6) + 'px -apple-system,"SF Pro Rounded",system-ui,sans-serif';
      c.fillText(String(Math.max(1, Math.ceil((SN.starts - now) / 1000))), W / 2, Hh / 2);
    }
  }
  function snOver(why) {
    SN.phase = 'over'; SO.phase = 'done'; SND.stop(); vib([80, 40, 120]);
    const bk = SN.k + 'Best', best = S[bk] = Object.assign({}, S[bk]), rec = SN.score > (best[SN.lv] || 0);
    if (rec) best[SN.lv] = SN.score;
    // تُحفظ في السجل ونقاطي
    const name = S.name || 'أنت';
    S.games.unshift({ solo: true, pid: SN.pid, n: SN.n, kind: SN.k, name: KIND[SN.k].name, status: 'done', lv: SN.lv, players: [{ name, color: myColor(), score: SN.score }], winners: [], words: SN.words.map((x) => x.w), wordsN: SN.words.length, rounds: SN.words.length, created: SN.created, finished: Date.now(), synced: false });
    save(); clearTimeout(paperSyncT); paperSyncT = setTimeout(() => syncMe(), 2000);
    const stars = HD.snakeStars(SN.words.length);
    setTimeout(() => {
      if (!SN || current !== 'solo' || SO.kind !== 'snake') return;
      const ov = $('#snOv');
      ov.innerHTML = '<div class="snbox"><small>' + esc(why) + '</small><b>' + SN.score + ' نقطة</b>' + (rec && SN.score ? '<span class="rec">رقم قياسي جديد 🏆</span>' : '<small>الأفضل في ' + SN.L.n + ': ' + (best[SN.lv] || 0) + '</small>') +
        '<div class="snws">' + (SN.words.length ? SN.words.map((x) => '<i>' + esc(x.w) + '</i>').join('') : '<small>لم تكتمل أي كلمة</small>') + '</div>' +
        (stars ? '<small>حصلت على ' + earnedLine(stars) + ' في «نقاطي»</small>' : '') +
        '<button class="link-btn primary" id="snAgain">' + IC.play + 'العب مرة أخرى</button><div class="row2"><button class="link-btn" id="snShare">' + IC.share + 'مشاركة</button><button class="link-btn" id="snHome">الرئيسية</button></div></div>';
      ov.classList.add('on');
      if (rec && SN.score) confetti();
      $('#snAgain').onclick = () => snakeStart(SN.lv, SN.k);
      $('#snHome').onclick = () => { SN = null; SO = null; show('home'); };
      $('#snShare').onclick = async () => {
        const text = KIND[SN.k].name + ' في حرف ' + KIND[SN.k].em + ' حصلت على ' + SN.score + ' نقطة وأكملت ' + SN.words.length + ' كلمات (' + SN.L.n + ')\n' + SITE;
        if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
        try { await navigator.clipboard.writeText(text); toast('تم نسخ النتيجة'); } catch (e) {}
      };
      askSaveCode(4000);
    }, 650);
  }
  if (window.HARF_TEST) window.HARF_TEST.sn = () => SN;   // للاختبارات الآلية فقط
  function snakeQuit() {
    if (!SN || SN.phase === 'over') { SN = null; SO = null; show('home'); return; }
    const was = SN.phase; if (was === 'play' || was === 'count') snPause();
    confirmSheet('الخروج من اللعبة؟', 'لن تُحفظ اللعبة إذا خرجت قبل نهايتها.', 'خروج', () => { SN = null; SO = null; show('home'); });
  }

  /* ----- صاروخ الحروف: رسم الفضاء على محرك الثعبان نفسه ----- */
  function rkPlanet(c, x, y, r, a, b, ring) {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r); g.addColorStop(0, b); g.addColorStop(1, a);
    c.globalAlpha = 0.85; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    if (ring) { c.strokeStyle = 'rgba(255,214,150,.55)'; c.lineWidth = r * 0.16; c.beginPath(); c.ellipse(x, y, r * 1.6, r * 0.42, -0.35, 0, 7); c.stroke(); }
    c.globalAlpha = 1;
  }
  function rkBg(c, W, Hh, z, now) {
    const g = c.createLinearGradient(0, 0, W * 0.3, Hh); g.addColorStop(0, '#0A0F33'); g.addColorStop(0.6, '#1A1450'); g.addColorStop(1, '#2C1660');
    c.fillStyle = g; c.fillRect(0, 0, W, Hh);
    rkPlanet(c, W * 0.84, Hh * 0.11, z * 1.15, '#E0782F', '#FFC27A', true);
    rkPlanet(c, W * 0.1, Hh * 0.9, z * 1.7, '#3E6FD8', '#9CC0FF', false);
    rkPlanet(c, W * 0.12, Hh * 0.2, z * 0.45, '#8E5BD8', '#D6B8FF', false);
    for (const st of SN.sky || []) { c.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(now / 900 + st[3])); c.fillStyle = '#fff'; c.beginPath(); c.arc(st[0] * W, st[1] * Hh, st[2], 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  function rkItem(c, ch, x, y, r, hint) {
    c.save();
    c.shadowColor = hint ? 'rgba(255,196,90,.95)' : 'rgba(150,190,255,.75)'; c.shadowBlur = r * 0.9;
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, hint ? '#FFF6C8' : '#FFFFFF'); g.addColorStop(1, hint ? '#FFB23F' : '#AFC6FF');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore();
    c.fillStyle = '#1B1F4B'; c.font = '800 ' + Math.round(r * 1.22) + 'px "Baloo Bhaijaan 2","IBM Plex Sans Arabic",sans-serif';
    c.fillText(ch, x, y + r * 0.2);
  }
  function rkBody(c, z, now) {
    const n = SN.body.length;
    for (let i = n - 1; i >= 1; i--) {
      const [x, y] = SN.body[i], k = n > 2 ? (i - 1) / (n - 2) : 0, r = z * (0.34 - 0.12 * k);
      const col = [Math.round(255 + (185 - 255) * k), Math.round(209 + (131 - 209) * k), Math.round(102 + (255 - 102) * k)];
      c.save(); c.shadowColor = 'rgb(' + col + ')'; c.shadowBlur = z * 0.5; c.globalAlpha = 1 - 0.35 * k;
      c.fillStyle = 'rgb(' + col + ')'; c.beginPath(); c.arc(x * z + z / 2, y * z + z / 2, r, 0, 7); c.fill(); c.restore();
    }
    if (!n) return;
    const [hx, hy] = SN.body[0], d = DIRS[SN.dir], cx = hx * z + z / 2, cy = hy * z + z / 2;
    // لهب خلف الصاروخ
    const fl = 0.22 + 0.08 * Math.sin(now / 60);
    c.save(); c.shadowColor = '#FF9A3D'; c.shadowBlur = z * 0.6; c.fillStyle = '#FFB547';
    c.beginPath(); c.arc(cx - d[0] * z * 0.42, cy - d[1] * z * 0.42, z * fl, 0, 7); c.fill(); c.restore();
    c.save(); c.translate(cx, cy); c.rotate(Math.atan2(d[1], d[0]) + Math.PI / 4);
    c.font = Math.round(z * 0.98) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('🚀', 0, z * 0.04); c.restore();
    c.textAlign = 'center'; c.textBaseline = 'middle';
  }

  /* ================= 1.6: الشخصيات — حيوان لكل لاعب يكبر مع النجوم =================
     تُرسل للسيرفر داخل رقم اللون نفسه: لون + 12×(حيوان + 16×إكسسوار)، فالنسخ القديمة تقرأ اللون بباقي القسمة على 12 */
  const PET_N = 16;
  const petOf = (color) => { const c = Math.max(0, +color || 0); return { c: c % 12, a: Math.floor(c / 12) % PET_N, h: Math.floor(c / 192) % PET_N }; };
  const myColor = () => ((S.color || 0) % 12) + 12 * (((S.pet && S.pet.a) || 0) + PET_N * ((S.pet && S.pet.h) || 0));
  const withPet = (c) => ((+c || 0) % 12) + (myColor() - ((S.color || 0) % 12));
  const PK = '#2A1E17';
  const pEyes = (y, dx, s) => [50 - dx, 50 + dx].map((x) => `<ellipse cx="${x}" cy="${y}" rx="${(4.3 * s).toFixed(2)}" ry="${(5 * s).toFixed(2)}" fill="${PK}"/><circle cx="${(x + 1.4 * s).toFixed(2)}" cy="${(y - 1.9 * s).toFixed(2)}" r="${(1.6 * s).toFixed(2)}" fill="#fff"/>`).join('');
  const pBlush = (y, dx) => `<circle cx="${50 - dx}" cy="${y}" r="5" fill="#FF6F80" opacity=".35"/><circle cx="${50 + dx}" cy="${y}" r="5" fill="#FF6F80" opacity=".35"/>`;
  const pCatM = (y, col) => `<path d="M50 ${y - 3}V${y}M45.5 ${y + 0.5}Q47.8 ${y + 3.5} 50 ${y}Q52.2 ${y + 3.5} 54.5 ${y + 0.5}" fill="none" stroke="${col || PK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const pSmile = (y, w, col) => `<path d="M${50 - w} ${y}Q50 ${y + w * 0.9} ${50 + w} ${y}" fill="none" stroke="${col || PK}" stroke-width="2.3" stroke-linecap="round"/>`;
  const PETS = [null,
    { n: 'أسد', ey: 54, ex: 9.5, d: (s, b) => Array.from({ length: 12 }, (_, i) => { const t = i * Math.PI / 6; return `<circle cx="${(50 + 30 * Math.cos(t)).toFixed(1)}" cy="${(57 + 30 * Math.sin(t)).toFixed(1)}" r="10" fill="#E0892E"/>`; }).join('') +
      `<circle cx="50" cy="57" r="31" fill="#E0892E"/><circle cx="31" cy="38" r="7" fill="#F5C463"/><circle cx="69" cy="38" r="7" fill="#F5C463"/><circle cx="31" cy="38" r="3.5" fill="#DF9F48"/><circle cx="69" cy="38" r="3.5" fill="#DF9F48"/><circle cx="50" cy="59" r="24" fill="#F5C463"/><ellipse cx="50" cy="68.5" rx="10.5" ry="7.5" fill="#FFE6B0"/>` +
      pEyes(54, 9.5, s) + (b ? pBlush(64, 15) : '') + `<path d="M46.4 63.2h7.2l-3.6 4.2z" fill="#6B3E1E"/>` + pCatM(71.5, '#6B3E1E') },
    { n: 'قطة', ey: 56, ex: 10, d: (s, b) => `<path d="M26 50 30 21 47 37z" fill="#B9C0CB"/><path d="M74 50 70 21 53 37z" fill="#B9C0CB"/><path d="M31 42 32.5 28 41 36z" fill="#F4A3B4"/><path d="M69 42 67.5 28 59 36z" fill="#F4A3B4"/><ellipse cx="50" cy="58" rx="26" ry="23" fill="#B9C0CB"/>` +
      `<path d="M50 36.5v6M44 37.5l1.5 5M56 37.5l-1.5 5" stroke="#8E97A5" stroke-width="2.4" stroke-linecap="round"/>` + pEyes(56, 10, s) + (b ? pBlush(65, 16) : '') + `<path d="M47.5 63.3h5l-2.5 3z" fill="#F27C93"/>` + pCatM(69.5) +
      `<path d="M23 63h10M23.5 68.5l9.5-2.2M77 63H67M76.5 68.5 67 66.3" stroke="#6F7885" stroke-width="1.4" stroke-linecap="round"/>` },
    { n: 'أرنب', ey: 58, ex: 9, d: (s, b) => `<ellipse cx="39" cy="22" rx="7.5" ry="19" fill="#F3EFE8"/><ellipse cx="61" cy="22" rx="7.5" ry="19" fill="#F3EFE8"/><ellipse cx="39" cy="23" rx="3.6" ry="14" fill="#F6B3C2"/><ellipse cx="61" cy="23" rx="3.6" ry="14" fill="#F6B3C2"/><ellipse cx="50" cy="60" rx="25" ry="22" fill="#F3EFE8"/>` +
      pEyes(57, 9, s) + (b ? pBlush(66, 15) : '') + `<ellipse cx="50" cy="65" rx="3.2" ry="2.4" fill="#F27C93"/>` + pCatM(70) + `<rect x="47.6" y="70.3" width="4.8" height="4.6" rx="1" fill="#fff" stroke="#D9D2C7" stroke-width=".8"/>` },
    { n: 'دب', ey: 55, ex: 10, d: (s, b) => `<circle cx="29" cy="37" r="10" fill="#9C6638"/><circle cx="71" cy="37" r="10" fill="#9C6638"/><circle cx="29" cy="37" r="5.5" fill="#D29C6A"/><circle cx="71" cy="37" r="5.5" fill="#D29C6A"/><circle cx="50" cy="59" r="26" fill="#9C6638"/><ellipse cx="50" cy="68" rx="11" ry="8.5" fill="#E2BE90"/>` +
      pEyes(55, 10, s) + (b ? pBlush(64, 17) : '') + `<ellipse cx="50" cy="64" rx="4.6" ry="3.3" fill="${PK}"/>` + `<path d="M50 67.3v2.6M46 70.5Q50 74 54 70.5" fill="none" stroke="${PK}" stroke-width="2" stroke-linecap="round"/>` },
    { n: 'باندا', ey: 56, ex: 9.5, d: (s, b) => `<circle cx="29" cy="36" r="9.5" fill="#2B2B30"/><circle cx="71" cy="36" r="9.5" fill="#2B2B30"/><ellipse cx="50" cy="59" rx="26" ry="24" fill="#FAFAF7"/>` +
      `<ellipse cx="40.5" cy="56" rx="7.5" ry="9" fill="#2B2B30" transform="rotate(25 40.5 56)"/><ellipse cx="59.5" cy="56" rx="7.5" ry="9" fill="#2B2B30" transform="rotate(-25 59.5 56)"/>` +
      `<circle cx="40.5" cy="55.5" r="${3.4 * s}" fill="#fff"/><circle cx="41.2" cy="56" r="${2 * s}" fill="${PK}"/><circle cx="59.5" cy="55.5" r="${3.4 * s}" fill="#fff"/><circle cx="60.2" cy="56" r="${2 * s}" fill="${PK}"/>` +
      (b ? pBlush(66, 17) : '') + `<ellipse cx="50" cy="65" rx="4" ry="2.8" fill="${PK}"/><path d="M50 67.5v2M46.5 70Q50 73 53.5 70" fill="none" stroke="${PK}" stroke-width="2" stroke-linecap="round"/>` },
    { n: 'ثعلب', ey: 55, ex: 10, d: (s, b) => `<path d="M24 47 27 19 45 34z" fill="#EE7A2D"/><path d="M76 47 73 19 55 34z" fill="#EE7A2D"/><path d="M29.5 39 30.5 26 39 33.5z" fill="#3A2418"/><path d="M70.5 39 69.5 26 61 33.5z" fill="#3A2418"/><ellipse cx="50" cy="57" rx="26" ry="22" fill="#EE7A2D"/>` +
      `<path d="M24.5 58Q37 60 50 73Q63 60 75.5 58Q73 79 50 81Q27 79 24.5 58z" fill="#FFF4EA"/>` + pEyes(54, 10, s) + (b ? pBlush(64, 17) : '') + `<ellipse cx="50" cy="70.5" rx="3.6" ry="2.8" fill="${PK}"/><path d="M46.5 74.5Q50 77 53.5 74.5" fill="none" stroke="${PK}" stroke-width="1.8" stroke-linecap="round"/>` },
    { n: 'بومة', ey: 55, ex: 11, d: (s, b) => `<path d="M27 42 29 23 42 34z" fill="#8A6448"/><path d="M73 42 71 23 58 34z" fill="#8A6448"/><ellipse cx="50" cy="60" rx="27" ry="25" fill="#8A6448"/><circle cx="39" cy="55" r="11" fill="#F3E3C6"/><circle cx="61" cy="55" r="11" fill="#F3E3C6"/>` +
      `<circle cx="39" cy="55" r="${6 * s}" fill="${PK}"/><circle cx="${41 + 0.5 * s}" cy="${52.6}" r="${2 * s}" fill="#fff"/><circle cx="61" cy="55" r="${6 * s}" fill="${PK}"/><circle cx="${63 + 0.5 * s}" cy="52.6" r="${2 * s}" fill="#fff"/>` +
      (b ? pBlush(67, 19) : '') + `<path d="M46.5 62.5h7L50 69z" fill="#F2A33A"/><path d="M40 76q3 3 6 0M47 78q3 3 6 0M54 76q3 3 6 0" fill="none" stroke="#6E4E36" stroke-width="1.8" stroke-linecap="round"/>` },
    { n: 'بطريق', ey: 57, ex: 8.5, d: (s, b) => `<ellipse cx="50" cy="58" rx="27" ry="25" fill="#2F3640"/><circle cx="41" cy="60" r="12" fill="#fff"/><circle cx="59" cy="60" r="12" fill="#fff"/><ellipse cx="50" cy="68" rx="15" ry="10" fill="#fff"/>` +
      pEyes(57, 8.5, s) + (b ? pBlush(66, 14) : '') + `<ellipse cx="50" cy="66" rx="5.5" ry="3.4" fill="#F6A33C"/>` },
    { n: 'ضفدع', ey: 35, ex: 15, d: (s, b) => `<circle cx="35" cy="37" r="10.5" fill="#69BF57"/><circle cx="65" cy="37" r="10.5" fill="#69BF57"/><ellipse cx="50" cy="61" rx="28" ry="21" fill="#69BF57"/>` +
      `<circle cx="35" cy="36" r="6.8" fill="#fff"/><circle cx="65" cy="36" r="6.8" fill="#fff"/><circle cx="35.5" cy="37" r="${3.8 * s}" fill="${PK}"/><circle cx="65.5" cy="37" r="${3.8 * s}" fill="${PK}"/><circle cx="36.6" cy="35.2" r="1.3" fill="#fff"/><circle cx="66.6" cy="35.2" r="1.3" fill="#fff"/>` +
      (b ? pBlush(62, 18) : '') + `<circle cx="46" cy="56" r="1.3" fill="#2F6B26"/><circle cx="54" cy="56" r="1.3" fill="#2F6B26"/>` + `<path d="M35 63Q50 75 65 63" fill="none" stroke="#2F6B26" stroke-width="2.6" stroke-linecap="round"/>` },
    { n: 'فيل', ey: 51, ex: 9, d: (s, b) => `<ellipse cx="24" cy="55" rx="15" ry="18" fill="#98A6B8"/><ellipse cx="76" cy="55" rx="15" ry="18" fill="#98A6B8"/><ellipse cx="24" cy="56" rx="9" ry="12" fill="#F2B8C6"/><ellipse cx="76" cy="56" rx="9" ry="12" fill="#F2B8C6"/><ellipse cx="50" cy="54" rx="22" ry="22" fill="#AAB7C7"/>` +
      `<path d="M44.5 62Q43.5 78 52 82.5Q58.5 84.5 59.5 78Q55 79.5 53.2 75Q52 70 55.5 62z" fill="#AAB7C7"/>` + pEyes(51, 9, s) + (b ? pBlush(60, 15) : '') },
    { n: 'جمل', ey: 52, ex: 9, d: (s, b) => `<ellipse cx="29" cy="41" rx="5" ry="8" fill="#C8955A" transform="rotate(-35 29 41)"/><ellipse cx="71" cy="41" rx="5" ry="8" fill="#C8955A" transform="rotate(35 71 41)"/><ellipse cx="50" cy="58" rx="22" ry="25" fill="#D9AA6C"/>` +
      `<path d="M41 36q3-9 9-4q4-7 9 1q-9 2.5-18 3z" fill="#A8743E"/><ellipse cx="50" cy="72" rx="15" ry="10" fill="#E9C894"/>` + pEyes(52, 9, s) +
      `<path d="M38 47.5l-2.5-2M42 46.3l-1-2.6M62 47.5l2.5-2M58 46.3l1-2.6" stroke="${PK}" stroke-width="1.4" stroke-linecap="round"/>` + (b ? pBlush(61, 15) : '') +
      `<ellipse cx="45" cy="70" rx="2" ry="1.4" fill="${PK}"/><ellipse cx="55" cy="70" rx="2" ry="1.4" fill="${PK}"/><path d="M45 76Q50 79 55 76" fill="none" stroke="${PK}" stroke-width="1.8" stroke-linecap="round"/>` },
    { n: 'ديناصور', ey: 52, ex: 10, d: (s, b) => `<path d="M33 37 37.5 24 44 34.5zM43.5 33 50 18 56.5 33zM56 34.5 62.5 24 67 37z" fill="#F5C342"/><ellipse cx="50" cy="58" rx="27" ry="24" fill="#57B38C"/><ellipse cx="50" cy="68" rx="16" ry="10" fill="#7DCBA8"/>` +
      `<circle cx="29.5" cy="58" r="3" fill="#46A07B"/><circle cx="70" cy="60" r="2.5" fill="#46A07B"/><circle cx="66" cy="45" r="2" fill="#46A07B"/>` + pEyes(52, 10, s) + (b ? pBlush(61, 18) : '') +
      `<circle cx="45" cy="65.5" r="1.5" fill="#2F7255"/><circle cx="55" cy="65.5" r="1.5" fill="#2F7255"/><path d="M42 71Q50 77 58 71" fill="none" stroke="#2F7255" stroke-width="2.2" stroke-linecap="round"/>` },
    { n: 'صقر', need: 50, ey: 52, ex: 9.5, d: (s, b) => `<path d="M44 28 47 17 50 26 53 16 56 28z" fill="#6E513A"/><path d="M24 54Q22 29 50 27Q78 29 76 54Q75 79 50 83Q25 79 24 54z" fill="#8B6A4E"/><path d="M30 57Q33 41 50 41Q67 41 70 57Q68 75 50 79Q32 75 30 57z" fill="#F4EBDD"/>` +
      `<circle cx="40.5" cy="52" r="7" fill="#FFD34D"/><circle cx="59.5" cy="52" r="7" fill="#FFD34D"/>` + pEyes(52, 9.5, s) + `<path d="M38.5 58q-2 8 1 14M61.5 58q2 8-1 14" stroke="#5A4231" stroke-width="3" stroke-linecap="round" fill="none"/>` + (b ? pBlush(65, 16) : '') +
      `<path d="M44 60h12q0 9-6 14q-1-5-6-8z" fill="#F5B83D"/><path d="M50.5 72.5q1.6-2.5 1.6-5.5" stroke="#C98A1A" stroke-width="1.6" fill="none" stroke-linecap="round"/>` },
    { n: 'يونيكورن', need: 120, ey: 56, ex: 9.5, d: (s, b) => `<path d="M27 64Q19 36 41 26Q31 42 35 58z" fill="#FF9AC1"/><path d="M73 64Q81 36 59 26Q69 42 65 58z" fill="#A99CFF"/><path d="M31 41 29 24 42 33z" fill="#fff"/><path d="M69 41 71 24 58 33z" fill="#fff"/><path d="M33 37 32 28 38.5 33z" fill="#FFC3D8"/><path d="M67 37 68 28 61.5 33z" fill="#FFC3D8"/>` +
      `<ellipse cx="50" cy="59" rx="25" ry="23" fill="#fff" stroke="#EDE4F7" stroke-width="1.2"/><path d="M46 35 50 8 54 35z" fill="#FFD34D"/><path d="M47.3 29h5.4M48.3 22.5h3.4M49.1 16h1.8" stroke="#E0A419" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M38 37q5-9 12-4q6-6 13 2q-7 0-12 4q-6-4-13-2z" fill="#7FD3F7"/><path d="M41 36q4-4 9-2" stroke="#FFD34D" stroke-width="2.4" fill="none" stroke-linecap="round"/>` + pEyes(56, 9.5, s) +
      `<path d="M37 51.5l-2.5-2.2M40.5 50.2l-1-2.8M63 51.5l2.5-2.2M59.5 50.2l1-2.8" stroke="${PK}" stroke-width="1.4" stroke-linecap="round"/>` + (b ? pBlush(65, 16) : '') +
      `<ellipse cx="50" cy="70" rx="12" ry="8" fill="#FCE3EE"/><ellipse cx="46" cy="69" rx="1.6" ry="1.2" fill="#D9789E"/><ellipse cx="54" cy="69" rx="1.6" ry="1.2" fill="#D9789E"/><path d="M46 73.5Q50 76 54 73.5" fill="none" stroke="${PK}" stroke-width="1.8" stroke-linecap="round"/>` },
    { n: 'تنين', need: 200, ey: 53, ex: 10, d: (s, b) => `<path d="M33 40 23 21 41 33z" fill="#FFD34D"/><path d="M67 40 77 21 59 33z" fill="#FFD34D"/><path d="M42 33 46 25 50 32 54 25 58 33z" fill="#F25D96"/><ellipse cx="50" cy="58" rx="27" ry="24" fill="#7D57DC"/>` +
      `<circle cx="31" cy="60" r="2.6" fill="#6A45C9"/><circle cx="35" cy="66" r="2" fill="#6A45C9"/><circle cx="69" cy="60" r="2.6" fill="#6A45C9"/><circle cx="65" cy="66" r="2" fill="#6A45C9"/><ellipse cx="50" cy="69" rx="16" ry="10" fill="#B9A0F4"/>` +
      pEyes(53, 10, s) + (b ? pBlush(62, 18) : '') + `<ellipse cx="45" cy="66" rx="1.8" ry="1.3" fill="#4A2C9C"/><ellipse cx="55" cy="66" rx="1.8" ry="1.3" fill="#4A2C9C"/><path d="M42 71.5Q50 77.5 58 71.5" fill="none" stroke="#4A2C9C" stroke-width="2.2" stroke-linecap="round"/><path d="M47 73.5l1.5 2.6 1.5-2.6M51 73.6l1.5 2.5 1.5-2.6" fill="#fff"/>` }
  ];
  // الإكسسوارات تُفتح بالنجوم
  const HATS = [null,
    { n: 'فيونكة', need: 0, d: () => `<g transform="translate(67 31) rotate(18)"><path d="M0 0-11-7.5v15zM0 0 11-7.5v15z" fill="#FF5C8A"/><circle r="3.6" fill="#E23D6F"/></g>` },
    { n: 'قبعة حفلة', need: 10, d: () => `<path d="M38 33 50 4 62 33z" fill="#4FB6F5"/><path d="M41.6 25h16.8M44.6 18h10.8M47.5 11h5" stroke="#FFD34D" stroke-width="3.2"/><circle cx="50" cy="4.5" r="4.2" fill="#FF5C8A"/>` },
    { n: 'نظارة', need: 30, d: (P) => { const y = P.ey, x1 = 50 - P.ex, x2 = 50 + P.ex; return `<rect x="${x1 - 7.5}" y="${y - 6}" width="15" height="12" rx="5" fill="#1E2430"/><rect x="${x2 - 7.5}" y="${y - 6}" width="15" height="12" rx="5" fill="#1E2430"/><path d="M${x1 + 7.5} ${y - 2}Q50 ${y - 5} ${x2 - 7.5} ${y - 2}" fill="none" stroke="#1E2430" stroke-width="2.4"/><path d="M${x1 - 4} ${y - 2.5}l3-2.5M${x2 - 4} ${y - 2.5}l3-2.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`; } },
    { n: 'سماعات', need: 60, d: () => `<path d="M23 53Q23 17 50 17Q77 17 77 53" fill="none" stroke="#3A3F4A" stroke-width="5.5" stroke-linecap="round"/><rect x="15.5" y="45" width="13" height="18" rx="5.5" fill="#FF5C8A"/><rect x="71.5" y="45" width="13" height="18" rx="5.5" fill="#FF5C8A"/>` },
    { n: 'قبعة ساحر', need: 100, d: () => `<path d="M34 31Q47 23 58 2Q60 18 68 31z" fill="#6A45C9"/><ellipse cx="50" cy="31.5" rx="23" ry="5.5" fill="#55339F"/><path d="M50 19l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.4z" fill="#FFD34D"/><circle cx="58" cy="25" r="1.5" fill="#FFD34D"/>` },
    { n: 'شماغ وعقال', need: 150, d: () => `<defs><pattern id="shmP" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><rect width="3" height="3" fill="#D62F3A"/></pattern></defs>` +
      `<path d="M21 70Q17 27 50 23Q83 27 79 70L73 74Q74 40 50 37Q26 40 27 74z" fill="url(#shmP)" stroke="#E8E2DA" stroke-width="1"/><ellipse cx="50" cy="28" rx="22" ry="5" fill="none" stroke="#1D1D1D" stroke-width="3.2"/><ellipse cx="50" cy="32.5" rx="24" ry="5.2" fill="none" stroke="#1D1D1D" stroke-width="3.2"/>` },
    { n: 'تاج', need: 250, d: () => `<path d="M33 33V15l8.5 8.5L50 11l8.5 12.5L67 15v18z" fill="#FFC93C" stroke="#E0A419" stroke-width="1.6" stroke-linejoin="round"/><circle cx="50" cy="25.5" r="2.8" fill="#E23D6F"/><circle cx="40" cy="28.5" r="2.1" fill="#4FB6F5"/><circle cx="60" cy="28.5" r="2.1" fill="#4FB6F5"/>` },
    { n: 'خوذة الفضاء', need: 400, d: () => `<circle cx="50" cy="57" r="40" fill="rgba(170,220,255,.2)" stroke="#D6ECFF" stroke-width="3.2"/><path d="M27 36Q33 25 44 21" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".85"/><path d="M50 17V6" stroke="#D6ECFF" stroke-width="2.6"/><circle cx="50" cy="5" r="3.8" fill="#FF5C8A"/>` }
  ];
  // مراحل الشخصية (تكبر مع مجموع النجوم)
  const PET_ST = [{ n: 'صغير', at: 0 }, { n: 'شاطر', at: 25 }, { n: 'بطل', at: 100 }, { n: 'أسطورة', at: 300 }];
  const petStage = (stars) => { let i = 0; PET_ST.forEach((x, j) => { if (stars >= x.at) i = j; }); return i; };
  function petSVG(a, h, st) {
    const P = PETS[a]; if (!P) return '';
    const baby = st === 0, sc = (g) => baby ? '<g transform="translate(50 64) scale(.86) translate(-50 -64)">' + g + '</g>' : g;
    const H = HATS[h];
    return '<svg viewBox="0 0 100 100" aria-hidden="true">' + sc(P.d(baby ? 1.2 : 1, st >= 1)) + (H ? sc(H.d(P)) : '') + '</svg>';
  }
  // شخصيتي أنا (مع مرحلتها وإطارها)
  function myStars() { try { return sumStars(myEntries()); } catch (e) { return 0; } }
  function myAv(cls, stars) {
    const a = (S.pet && S.pet.a) || 0, st = petStage(stars == null ? myStars() : stars);
    if (!a) return av(S.name || 'أنت', S.color || 0, cls);
    return '<span class="av pet st' + st + ' ' + (cls || '') + '" style="background:' + (COLORS[(S.color || 0) % 12] || COLORS[0]) + '" aria-hidden="true"><span class="pf">' + petSVG(a, (S.pet && S.pet.h) || 0, st) + '</span></span>';
  }
  function petSheet(onDone) {
    const total = myStars(), st = petStage(total), nx = PET_ST[st + 1];
    let a = (S.pet && S.pet.a) || 0, h = (S.pet && S.pet.h) || 0, c = (S.color || 0) % 12;
    if (!a) a = 1 + Math.floor(Math.random() * 12);
    if (PETS[a] && PETS[a].need > total) a = 1;
    if (HATS[h] && HATS[h].need > total) h = 0;
    const pct = nx ? Math.max(4, Math.round(100 * (total - PET_ST[st].at) / (nx.at - PET_ST[st].at))) : 100;
    const one = (aa, hh, cls) => '<span class="av pet ' + cls + ' st' + st + '" style="background:' + COLORS[c] + '"><span class="pf">' + petSVG(aa, hh, st) + '</span></span>';
    const draw = () => {
      $('#ptPrev').innerHTML = one(a, h, 'xl');
      $('#ptPN').textContent = PETS[a].n;
      $('#ptA').innerHTML = PETS.map((P, i) => { if (!i) return ''; const lock = P.need > total; return '<button type="button" data-a="' + i + '" class="' + (i === a ? 'on' : '') + (lock ? ' lock' : '') + (P.need ? ' rare' : '') + '">' + one(i, 0, 'md') + '<small>' + P.n + '</small>' + (lock ? '<i class="lk">🔒 ' + P.need + ' ' + STAR + '</i>' : P.need ? '<i class="lk rr">نادر</i>' : '') + '</button>'; }).join('');
      $('#ptC').innerHTML = COLORS.map((col, i) => '<button type="button" data-c="' + i + '" style="background:' + col + '" class="' + (i === c ? 'on' : '') + '" aria-label="لون ' + (i + 1) + '"></button>').join('');
      $('#ptH').innerHTML = HATS.map((H, i) => { const lock = H && H.need > total; return '<button type="button" data-h="' + i + '" class="' + (i === h ? 'on' : '') + (lock ? ' lock' : '') + '"' + (lock ? ' aria-disabled="true"' : '') + '>' + one(a, i, 'md') + '<small>' + (i ? H.n : 'بدون') + '</small>' + (lock ? '<i class="lk">🔒 ' + H.need + ' ' + STAR + '</i>' : '') + '</button>'; }).join('');
      $$('#ptA button').forEach((b) => (b.onclick = () => { const i = +b.dataset.a; if (PETS[i].need > total) { toast('تحتاج ' + PETS[i].need + ' نجمة لفتح «' + PETS[i].n + '»'); shakeIt(b); return; } a = i; SND.pop(); draw(); }));
      $$('#ptC button').forEach((b) => (b.onclick = () => { c = +b.dataset.c; draw(); }));
      $$('#ptH button').forEach((b) => (b.onclick = () => { const i = +b.dataset.h; if (HATS[i] && HATS[i].need > total) { toast('تحتاج ' + HATS[i].need + ' نجمة لفتح «' + HATS[i].n + '»'); shakeIt(b); return; } h = i; SND.pop(); draw(); }));
    };
    sheet('<div class="pethero"><div id="ptPrev"></div><b id="ptPN"></b><small>«' + PET_ST[st].n + '»' + (nx ? ' · تبقّت ' + (nx.at - total) + ' نجمة ليصبح «' + nx.n + '»' : ' · وصل إلى أعلى مرحلة 👑') + '</small><div class="lvbar"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="flabel">الشخصية</div><div class="petgrid" id="ptA"></div>' +
      '<div class="flabel">اللون</div><div class="colors big" id="ptC"></div>' +
      '<div class="flabel">الإكسسوار</div><div class="petgrid" id="ptH"></div>' +
      '<button class="link-btn primary" id="ptSave">حفظ شخصيتي</button><button class="txt-btn" id="ptWho" style="display:block;margin:10px auto 0">مين يلعب؟ تبديل اللاعب</button>', () => {
      draw();
      $('#ptWho').onclick = whoSheet;
      $('#ptSave').onclick = () => {
        S.pet = { a, h }; S.color = c; save(); accSync(); closeSheet(); SND.ok();
        if (ptok() && S.name) api('/me', { a: 'me', tok: ptok(), name: S.name, color: myColor() });
        toast('تم حفظ شخصيتك «' + PETS[a].n + '»');
        if (current === 'home') renderHome(); else if (current === 'points') renderPoints(); else if (current === 'settings') renderSettings(); else if (current === 'kids') renderKids();
        if (onDone) onDone();
      };
    });
  }

  /* ================= 1.6: ألبوم الملصقات — ملصق لكل لعبة (ثابت لكل لعبة، فيتزامن مع السجل) ================= */
  const STK_PAGES = [
    { n: 'حيوانات', e: ['🦁', '🐯', '🐼', '🐨', '🦊', '🐰', '🐸', '🐵', '🦒', '🐘', '🦄', '🐉'] },
    { n: 'البحر', e: ['🐠', '🐢', '🦀', '🐙', '🐬', '🐳', '🦈', '🦭', '🐧', '🐚', '⛵', '🧜‍♀️'] },
    { n: 'الفضاء', e: ['⭐', '🌙', '🌍', '☀️', '🪐', '🚀', '🛸', '☄️', '🔭', '🛰️', '🧑‍🚀', '🌌'] },
    { n: 'حلويات', e: ['🍓', '🍉', '🍪', '🍩', '🧁', '🍭', '🍦', '🍫', '🥞', '🍿', '🍰', '🎂'] }
  ];
  const STK = []; STK_PAGES.forEach((p, pi) => p.e.forEach((e, i) => STK.push({ e, p: pi, r: i >= 11 ? 2 : i >= 8 ? 1 : 0 })));
  const STK_W = STK.map((x) => [10, 4, 1][x.r]), STK_T = STK_W.reduce((n, w) => n + w, 0);
  const RARE = ['', 'نادر', 'أسطوري'];
  function hash32(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function stickerOf(key) { let x = hash32('stk:' + key) % STK_T; for (let i = 0; i < STK.length; i++) { x -= STK_W[i]; if (x < 0) return i; } return 0; }
  const entryKey = (e) => e.type === 'badge' ? '' : e.type === 'daily' ? 'd' + e.day : e.type === 'multi' ? 'g' + e.h.g : (e.h && e.h.pid) || '';
  function album() {
    const cnt = {}, keys = [];
    for (const e of myEntries()) { const k = entryKey(e); if (!k) continue; keys.push(k); const i = stickerOf(k); cnt[i] = (cnt[i] || 0) + 1; }
    return { cnt, keys, have: Object.keys(cnt).length };
  }
  const stkHTML = (i, n, cls) => '<span class="stk r' + STK[i].r + ' ' + (cls || '') + (n ? '' : ' no') + '"><em>' + STK[i].e + '</em>' + (n > 1 ? '<i>×' + n + '</i>' : '') + '</span>';
  let alPage = 0;
  function albumHTML(A) {
    return '<div class="gl albc" id="albumBox"><div class="brh"><h2>ألبوم الملصقات</h2><span class="alc"><b class="ltr">' + A.have + '</b> / ' + STK.length + '</span></div>' +
      '<div class="seg wide" id="alSeg">' + STK_PAGES.map((p, i) => '<button data-p="' + i + '" class="' + (i === alPage ? 'on' : '') + '">' + p.n + '</button>').join('') + '</div>' +
      '<div class="stkg" id="alGrid">' + STK.map((x, i) => x.p === alPage ? stkHTML(i, A.cnt[i] || 0) : '').join('') + '</div>' +
      '<small class="alh">كل لعبة تنهيها تعطيك ملصقاً، وبعضها نادر ' + '<span class="r1d"></span> وبعضها أسطوري <span class="r2d"></span></small></div>';
  }
  function bindAlbum(A) {
    $$('#alSeg button').forEach((b) => (b.onclick = () => { alPage = +b.dataset.p; $$('#alSeg button').forEach((x) => x.classList.toggle('on', x === b)); $('#alGrid').innerHTML = STK.map((x, i) => x.p === alPage ? stkHTML(i, A.cnt[i] || 0) : '').join(''); }));
  }
  function stickerCheck() {
    if ($('#sheetBg').classList.contains('on') || !$('#gate').hidden || window.HARF_NOSTK) return;   // HARF_NOSTK للاختبارات الآلية القديمة فقط
    const A = album();
    if (!S.stkSeen) {
      S.stkSeen = A.keys; save();
      if (A.keys.length) stickerReveal(A, null);
      return;
    }
    const seen = new Set(S.stkSeen), fresh = A.keys.filter((k) => !seen.has(k));
    if (!fresh.length) return;
    S.stkSeen = A.keys; save();
    stickerReveal(A, fresh);
  }
  function stickerReveal(A, fresh) {
    let body;
    if (!fresh) {
      body = '<h2>وصل ألبوم الملصقات! 🎉</h2><p class="sub">جمعت <b>' + A.have + '</b> ملصقاً من ألعابك السابقة. كل لعبة جديدة تعطيك ملصقاً.</p>' +
        '<div class="stkrev">' + Object.keys(A.cnt).slice(0, 8).map((i, j) => stkHTML(+i, 0, 'fl').replace(' no', '').replace('<span class="stk', '<span style="animation-delay:' + (j * 0.12) + 's" class="stk')).join('') + '</div>';
    } else {
      const ids = fresh.slice(0, 6).map(stickerOf), firstTime = ids.filter((i) => A.cnt[i] === ids.filter((x) => x === i).length);
      body = '<h2>' + (fresh.length > 1 ? 'حصلت على ' + fresh.length + ' ملصقات! 🎁' : 'حصلت على ملصق! 🎁') + '</h2>' +
        '<div class="stkrev">' + ids.map((i, j) => '<span class="stkw" style="animation-delay:' + (j * 0.18) + 's">' + stkHTML(i, 0, 'fl').replace(' no', '') + (RARE[STK[i].r] ? '<small class="rr' + STK[i].r + '">' + RARE[STK[i].r] + '</small>' : '') + (firstTime.includes(i) ? '<small class="nw">جديد!</small>' : '') + '</span>').join('') + '</div>';
    }
    SND.win(); vib([30, 40, 30]);
    sheet(body + '<p class="sub" style="text-align:center">في ألبومك ' + A.have + ' من ' + STK.length + ' ملصقاً</p><button class="link-btn primary" id="stOpen">افتح الألبوم</button><button class="link-btn" id="stOk">رائع!</button>', () => {
      $('#stOk').onclick = closeSheet;
      $('#stOpen').onclick = () => { closeSheet(); alPage = 0; show('points'); setTimeout(() => { const b = $('#albumBox'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120); };
    });
  }

  /* ================= 1.6: صوت الحروف (صوت الوالدين أو صوت الجهاز) ================= */
  const KLET = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
  const KNAME = { 'ا': 'ألف', 'ب': 'باء', 'ت': 'تاء', 'ث': 'ثاء', 'ج': 'جيم', 'ح': 'حاء', 'خ': 'خاء', 'د': 'دال', 'ذ': 'ذال', 'ر': 'راء', 'ز': 'زاي', 'س': 'سين', 'ش': 'شين', 'ص': 'صاد', 'ض': 'ضاد', 'ط': 'طاء', 'ظ': 'ظاء', 'ع': 'عين', 'غ': 'غين', 'ف': 'فاء', 'ق': 'قاف', 'ك': 'كاف', 'ل': 'لام', 'م': 'ميم', 'ن': 'نون', 'ه': 'هاء', 'و': 'واو', 'ي': 'ياء' };
  const showK = (ch) => (ch === 'ا' ? 'أ' : ch);
  let arVoice = null;
  function pickVoice() { try { const vs = speechSynthesis.getVoices() || []; arVoice = vs.find((v) => /^ar[-_]SA/i.test(v.lang)) || vs.find((v) => /^ar/i.test(v.lang)) || null; } catch (e) {} return arVoice; }
  if ('speechSynthesis' in window) { pickVoice(); try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) {} }
  const canSay = () => 'speechSynthesis' in window && !!(arVoice || pickVoice());
  function say(t, rate) {
    if (!t || !canSay()) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = arVoice.lang || 'ar-SA'; u.voice = arVoice; u.rate = rate || 0.85; speechSynthesis.speak(u); } catch (e) {}
  }
  let VM = (() => { try { return JSON.parse(localStorage.getItem('harf-voice') || '{}'); } catch (e) { return {}; } })();
  const saveVM = () => { try { localStorage.setItem('harf-voice', JSON.stringify(VM)); } catch (e) { toast('مساحة الجهاز لا تكفي لحفظ التسجيل'); } };
  const VA = new Audio(); VA.preload = 'auto';
  function sayLetter(ch) {
    const k = ch === 'أ' ? 'ا' : ch;
    if (VM[k]) { try { speechSynthesis.cancel(); } catch (e) {} VA.src = VM[k]; VA.play().catch(() => say(KNAME[k] || k)); return; }
    say(KNAME[k] || k);
  }
  const hasVoice = () => canSay() || KLET.split('').every((c) => VM[c]);
  async function voiceSync() {
    if (!S.grp || !ptok() || !navigator.onLine) return;
    const r = await api('/group', { tok: ptok(), a: 'voices', rev: S.vrev || '' });
    if (!r || r.error || r.same) return;
    VM = r.v || {}; S.vrev = r.rev; save(); saveVM();
    if (current === 'kids') renderKids();
  }
  function voiceSheet() {
    let cur = KLET.split('').find((c) => !VM[c]) || 'ا', stream = null, rec = null, stopT = 0;
    const mime = window.MediaRecorder ? ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) : null;
    const draw = () => {
      $('#vBig').textContent = showK(cur); $('#vNm').textContent = KNAME[cur];
      $('#vPlay').disabled = !VM[cur]; $('#vDel').disabled = !VM[cur];
      $('#vGrid').innerHTML = KLET.split('').map((c) => '<button type="button" data-l="' + c + '" class="' + (c === cur ? 'on ' : '') + (VM[c] ? 'has' : '') + '">' + showK(c) + '</button>').join('');
      $('#vCnt').textContent = 'سُجّل ' + KLET.split('').filter((c) => VM[c]).length + ' من 28 حرفاً';
      $$('#vGrid button').forEach((b) => (b.onclick = () => { if (rec) return; cur = b.dataset.l; draw(); if (VM[cur]) sayLetter(cur); }));
    };
    const stopRec = () => { clearTimeout(stopT); if (rec && rec.state === 'recording') rec.stop(); };
    const startRec = async () => {
      if (!mime && !window.MediaRecorder) { toast('التسجيل غير مدعوم في هذا المتصفح'); return; }
      try { if (!stream) stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { toast('يجب السماح باستخدام الميكروفون'); return; }
      const chunks = [];
      try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined); } catch (e) { rec = new MediaRecorder(stream); }
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        const btn = $('#vRec'); if (btn) { btn.classList.remove('on'); btn.innerHTML = '<i></i>تسجيل'; }
        const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/mp4' }); rec = null;
        if (blob.size < 600) { toast('التسجيل قصير جداً، أعد المحاولة'); return; }
        const fr = new FileReader();
        fr.onload = () => {
          const d = String(fr.result || ''), l = cur;
          if (d.length > 88000) { toast('التسجيل طويل، سجّل اسم الحرف فقط'); return; }
          VM[l] = d; saveVM(); sayLetter(l);
          if (S.grp && ptok()) api('/group', { tok: ptok(), a: 'voice', l, d }).then((r) => { if (r && r.ok) S.vrev = ''; save(); });
          const nx = KLET.split('').find((c) => !VM[c]); if (nx) setTimeout(() => { cur = nx; if ($('#vGrid')) draw(); }, 900); else draw();
          if ($('#vGrid')) draw();
        };
        fr.readAsDataURL(blob);
      };
      rec.start(); SND.tick();
      const btn = $('#vRec'); btn.classList.add('on'); btn.innerHTML = '<i></i>إيقاف';
      stopT = setTimeout(stopRec, 1800);
    };
    sheet('<h2>الحروف بصوتك 🎙️</h2><p class="sub">سجّل اسم كل حرف بصوتك («باء»، «تاء»…) ليسمعه أطفالك في ألعاب الصغار بدلاً من صوت الجهاز.' +
      (S.grp ? ' يصل صوتك إلى كل أجهزة مجموعة «' + esc(S.grp.name) + '».' : ' انضم إلى «مجموعة اللعب» ليصل صوتك إلى أجهزة أطفالك.') + '</p>' +
      '<div class="vcur"><span class="vbig" id="vBig"></span><span class="vnm" id="vNm"></span><div class="vbtns"><button type="button" class="vrec" id="vRec"><i></i>تسجيل</button><button type="button" id="vPlay">' + IC.play + 'استماع</button><button type="button" id="vDel">حذف</button></div></div>' +
      '<div class="flabel" id="vCnt"></div><div class="vgrid" id="vGrid"></div><button class="link-btn primary" id="vOk">تم</button>', () => {
      draw();
      $('#vRec').onclick = () => (rec ? stopRec() : startRec());
      $('#vPlay').onclick = () => sayLetter(cur);
      $('#vDel').onclick = () => { delete VM[cur]; saveVM(); if (S.grp && ptok()) api('/group', { tok: ptok(), a: 'voicedel', l: cur }); draw(); };
      $('#vOk').onclick = closeSheet;
    }, () => { stopRec(); if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; if (current === 'kids') renderKids(); });
  }

  /* ================= 1.6: ركن الصغار — ألعاب باللمس والصوت والرسم ================= */
  const KIDS = { bubbles: 1, first: 1, build: 1, trace: 1 };
  const KID_LV = { easy: { n: '٣–٤ سنوات' }, mid: { n: '٥–٦ سنوات' }, hard: { n: '٧ سنوات فأكثر' } };
  const KID_TOTAL = { bubbles: 10, first: 10, build: 8, trace: 5 };
  // صور وكلمات للصغار
  const KW = [['🦁', 'أسد'], ['🐰', 'أرنب'], ['🦆', 'بطة'], ['🐄', 'بقرة'], ['🏠', 'بيت'], ['🚪', 'باب'], ['🎈', 'بالون'], ['🍊', 'برتقال'], ['🍉', 'بطيخ'], ['🥚', 'بيضة'], ['🍎', 'تفاحة'], ['🦊', 'ثعلب'], ['❄️', 'ثلج'], ['🐪', 'جمل'], ['🥕', 'جزر'], ['🧀', 'جبن'],
    ['🐎', 'حصان'], ['🐳', 'حوت'], ['🥛', 'حليب'], ['🐑', 'خروف'], ['🍞', 'خبز'], ['🐻', 'دب'], ['🐔', 'دجاجة'], ['🚲', 'دراجة'], ['🌽', 'ذرة'], ['🦒', 'زرافة'], ['🌸', 'زهرة'], ['🐟', 'سمكة'], ['🚗', 'سيارة'], ['⌚', 'ساعة'], ['🐢', 'سلحفاة'],
    ['☀️', 'شمس'], ['🌳', 'شجرة'], ['🕯️', 'شمعة'], ['🚀', 'صاروخ'], ['📦', 'صندوق'], ['🐸', 'ضفدع'], ['✈️', 'طائرة'], ['🍅', 'طماطم'], ['✉️', 'ظرف'], ['🍇', 'عنب'], ['🍯', 'عسل'], ['☁️', 'غيمة'], ['🐘', 'فيل'], ['🍓', 'فراولة'], ['🦋', 'فراشة'],
    ['🐱', 'قطة'], ['🌙', 'قمر'], ['✏️', 'قلم'], ['🐒', 'قرد'], ['🐶', 'كلب'], ['⚽', 'كرة'], ['📕', 'كتاب'], ['🍰', 'كعكة'], ['🍋', 'ليمون'], ['🍌', 'موز'], ['🔑', 'مفتاح'], ['☂️', 'مظلة'], ['🐝', 'نحلة'], ['🐯', 'نمر'], ['⭐', 'نجمة'], ['🔥', 'نار'],
    ['🎁', 'هدية'], ['📱', 'هاتف'], ['🌹', 'وردة'], ['👦', 'ولد'], ['✋', 'يد'], ['🎃', 'يقطين']];
  const firstL = (w) => { const c = w.charAt(0); return /[أإآا]/.test(c) ? 'ا' : c; };
  const SIMILAR = ['بتثني', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق'];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function distract(ch, n, hard) {
    const out = [];
    if (hard) { const g = SIMILAR.find((x) => x.includes(ch)); if (g) { const sim = shuffle(g.split('').filter((c) => c !== ch)); if (sim[0]) out.push(sim[0]); } }
    for (const c of shuffle(KLET.split(''))) { if (out.length >= n) break; if (c !== ch && !out.includes(c)) out.push(c); }
    return out.slice(0, n);
  }
  let KG = null, kRaf = 0;

  function renderKids() {
    const el = $('#v-kids'); if (!el) return;
    const D = drawings(), rec = KLET.split('').filter((c) => VM[c]).length;
    const T = (k, title, sub, icon, cls) => '<button class="ktile ' + (cls || k) + '" data-k="' + k + '">' + icon + '<b>' + title + '</b><small>' + sub + '</small></button>';
    el.innerHTML = '<header class="top"><button class="icb" id="kdBack" aria-label="رجوع">' + IC.back + '</button><div class="brand"><div class="bw"><h1 class="logo">ركن الصغار</h1></div><div class="ptitle">ألعاب باللمس والصوت والرسم</div></div><button class="hpet" id="kdPet" aria-label="شخصيتي"></button></header>' +
      '<div class="kgrid">' +
        T('bubbles', 'فقاعات الحروف', 'اسمع الحرف وافقع فقاعته', '<span class="ki2 kbb"><i>ب</i><i>س</i><i>م</i></span>') +
        T('first', 'أول حرف', 'بأيّ حرف تبدأ الصورة؟', '<span class="ki2 kf"><em>🦁</em><i>أ</i></span>') +
        T('build', 'ركّب الكلمة', 'رتّب الحروف تحت الصورة', '<span class="ki2 kc"><i>ق</i><i>ط</i><i>ة</i></span>') +
        T('trace', 'ارسم الحرف', 'امشِ بإصبعك على الحرف', '<span class="ki2 kt"><i>ح</i><em>✏️</em></span>') +
        T('draw', 'مرسمي', 'ارسم ولوّن بحرية، واحفظ رسماتك', '<span class="ki2 kd"><em>🎨</em><em>🖍️</em></span>', 'draw') +
      '</div>' +
      (D.length ? '<div class="sech"><span>رسماتي</span></div><div class="dgal">' + D.map((d, i) => '<button data-i="' + i + '"><img src="' + d.img + '" alt="رسمة ' + (i + 1) + '"></button>').join('') + '</div>' : '') +
      '<div class="set-group"><h3>للوالدين</h3><div class="set">' +
        '<button id="kdVoice"><span class="lbl" style="display:flex;align-items:center"><i class="sic" style="background:linear-gradient(135deg,#FF8FB1,#E0457B)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></i><span>الحروف بصوتك<small style="display:block;color:var(--dim);font-size:12.5px">' +
          (rec ? 'سُجّل ' + rec + ' من 28 حرفاً' : canSay() ? 'يُستخدم صوت الجهاز الآن، وصوتك أجمل لأطفالك' : 'لا يتوفر صوت عربي على هذا الجهاز، سجّل الحروف بصوتك') + '</small></span></span><span class="val">' + IC.chev + '</span></button>' +
      '</div></div>';
    $('#kdBack').onclick = () => show('home');
    $('#kdPet').innerHTML = myAv('md') + '<span class="hst">' + myStars() + ' ' + STAR + '</span>';
    $('#kdPet').onclick = () => petSheet();
    $$('.ktile', el).forEach((b) => (b.onclick = () => { SND.pop(); b.dataset.k === 'draw' ? drawStart() : kidSetup(b.dataset.k); }));
    $$('.dgal button', el).forEach((b) => (b.onclick = () => drawView(+b.dataset.i)));
    $('#kdVoice').onclick = voiceSheet;
  }
  function kidSetup(k) {
    const K = KIND[k], last = (S.soloLast && S.soloLast[k]) || {}, lv = last.lv || 'easy';
    sheet('<div class="kh"><span class="ktile ' + k + ' kmini">' + $('.ktile.' + k + ' .ki2').outerHTML + '</span><span><h2>' + K.name + '</h2><small>' + K.short + '</small></span></div>' +
      '<div class="flabel">عمر اللاعب</div><div class="lvl" id="kdLv">' + Object.keys(KID_LV).map((x) => '<button type="button" data-v="' + x + '" class="' + (x === lv ? 'on' : '') + '">' + KID_LV[x].n + '<small>' + K.lv[x] + '</small></button>').join('') + '</div>' +
      (!hasVoice() && k !== 'trace' ? '<p class="sub" style="color:var(--accent)">لا يتوفر صوت عربي على هذا الجهاز. سجّل الحروف بصوتك من «للوالدين» في ركن الصغار.</p>' : '') +
      '<button class="link-btn primary" id="kdGo">' + IC.play + 'ابدأ</button>', (root) => {
      $$('#kdLv button', root).forEach((b) => (b.onclick = () => $$('#kdLv button', root).forEach((x) => x.classList.toggle('on', x === b))));
      $('#kdGo').onclick = () => { const v = $('#kdLv .on').dataset.v; S.soloLast = Object.assign({}, S.soloLast, { [k]: { lv: v } }); save(); closeSheet(); kidStart(k, v); };
    });
  }
  function kidStart(k, lv) {
    cancelAnimationFrame(kRaf);
    S.soloN = (S.soloN || 0) + 1; save();
    KG = { kind: k, lv, total: KID_TOTAL[k], done: 0, miss: 0, pid: 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: S.soloN, created: Date.now() };
    SO = { kind: 'kid', phase: 'play', lv };
    show('solo');
    ({ bubbles: bubInit, first: firstInit, build: buildInit, trace: traceInit })[k]();
  }
  function kidTop(extra) {
    return '<header class="gtop"><div class="gr"><button class="icb" id="kBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>' + KIND[KG.kind].name + '</b><small>' + KID_LV[KG.lv].n + '</small></div><span class="rchip" id="kProg"></span></div></header>' + (extra || '');
  }
  function kidProg() { const p = $('#kProg'), i = KG.kind === 'trace' ? KG.idx : KG.done; if (p) p.textContent = Math.min(i + 1, KG.total) + ' / ' + KG.total; }
  function kidBind() { $('#kBack').onclick = kidQuit; kidProg(); }
  function kidQuit() {
    if (!KG || SO.phase === 'done') { cancelAnimationFrame(kRaf); KG = null; SO = null; show('kids'); return; }
    confirmSheet('الخروج من اللعبة؟', 'لن تُحفظ اللعبة إذا خرجت قبل نهايتها.', 'خروج', () => { cancelAnimationFrame(kRaf); KG = null; SO = null; show('kids'); });
  }
  const praise = () => ['أحسنت!', 'رائع!', 'ممتاز!', 'شاطر!', 'برافو!'][Math.floor(Math.random() * 5)];
  function kidGood(msg) {
    SND.ok(); vib(30);
    const b = document.createElement('div'); b.className = 'kpraise'; b.textContent = msg || praise();
    document.body.appendChild(b); setTimeout(() => b.remove(), 1100);
  }
  function kidEnd() {
    cancelAnimationFrame(kRaf);
    SO.phase = 'done';
    const stars = HD.kidStars(KG.kind, KG.done, KG.miss);
    S.games.unshift({ solo: true, pid: KG.pid, n: KG.n, kind: KG.kind, name: KIND[KG.kind].name, status: 'done', lv: KG.lv, players: [{ name: S.name || 'أنت', color: myColor(), score: KG.done }], winners: [], done: KG.done, miss: KG.miss, rounds: KG.total, created: KG.created, finished: Date.now(), synced: false });
    save(); clearTimeout(paperSyncT); paperSyncT = setTimeout(() => syncMe(), 2000);
    const nm = S.name ? ' يا ' + esc(S.name) : '';
    $('#v-solo').innerHTML = kidTop('<div class="kend">' + myAv('xl') + '<h2>أحسنت' + nm + '! 🎉</h2><p>' + (KG.kind === 'trace' ? 'رسمت ' + KG.done + ' حروف' : 'أكملت ' + KG.done + ' من ' + KG.total) + '</p>' +
      '<div class="kstars">' + Array.from({ length: 5 }, (_, i) => '<span class="' + (i < stars ? 'on' : '') + '" style="animation-delay:' + (0.25 + i * 0.15) + 's">★</span>').join('') + '</div>' +
      (stars ? '<small>حصلت على ' + earnedLine(stars) + ' في «نقاطي»، وملصقاً جديداً في ألبومك</small>' : '') +
      '<button class="link-btn primary" id="kAgain">' + IC.play + 'العب مرة أخرى</button><button class="link-btn" id="kHub">ركن الصغار</button></div>');
    $('#kBack').onclick = kidQuit; $('#kProg').textContent = '✓';
    $('#kAgain').onclick = () => kidStart(KG.kind, KG.lv);
    $('#kHub').onclick = () => { KG = null; SO = null; show('kids'); };
    SND.win(); confetti(); setTimeout(() => say('أحسنت' + (S.name ? ' يا ' + S.name : '')), 400);
    askSaveCode(5000);
  }

  /* ----- فقاعات الحروف ----- */
  function bubInit() {
    KG.order = shuffle(KLET.split('')).slice(0, KG.total); KG.nb = { easy: 3, mid: 4, hard: 5 }[KG.lv]; KG.bubs = [];
    const showT = KG.lv !== 'hard' || !hasVoice();
    $('#v-solo').innerHTML = kidTop('<div class="bbq"><button class="bspk" id="bSpk" aria-label="استمع">🔊</button><span class="btile' + (showT ? '' : ' hq') + '" id="bT"></span><span class="bq">أين حرف<br><b id="bName"></b>؟</span></div><div class="bbf" id="bbf"></div>');
    kidBind();
    $('#bSpk').onclick = () => sayLetter(KG.target);
    const f = $('#bbf'), W = f.clientWidth, H = f.clientHeight, sz = { easy: 96, mid: 86, hard: 78 }[KG.lv];
    KG.sz = sz; KG.H = H; KG.W = W;
    const tints = ['#7FD3F7', '#FFB4D0', '#B9F18C', '#FFD36E', '#C9B6FF', '#8FF0D6'];
    for (let i = 0; i < KG.nb; i++) {
      const el = document.createElement('button'); el.className = 'bub'; el.style.width = el.style.height = sz + 'px'; el.style.setProperty('--t', tints[i % tints.length]);
      f.appendChild(el);
      const b = { el, lane: i, y: H * 0.18 + ((i * 2) % KG.nb) * (H * 0.75 / KG.nb) + Math.random() * 30, vy: { easy: 34, mid: 44, hard: 54 }[KG.lv] * (0.85 + Math.random() * 0.3), ph: Math.random() * 6, ch: '' };
      KG.bubs.push(b);
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); bubTap(b); });
    }
    bubTarget();
    KG.bubs.forEach((b) => bubLetter(b));
    let lt = performance.now();
    const loop = (t) => {
      if (!KG || KG.kind !== 'bubbles' || current !== 'solo') return;
      const dt = Math.min(0.05, (t - lt) / 1000); lt = t;
      const lw = (KG.W - sz) / Math.max(1, KG.nb - 1);
      for (const b of KG.bubs) {
        if (b.pop) continue;
        b.y -= b.vy * dt; b.ph += dt * 1.6;
        if (b.y < -sz) { b.y = KG.H + Math.random() * 60; bubLetter(b); }
        const x = (KG.nb > 1 ? b.lane * lw : (KG.W - sz) / 2) + Math.sin(b.ph) * 10;
        b.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px,0)';
      }
      kRaf = requestAnimationFrame(loop);
    };
    kRaf = requestAnimationFrame(loop);
    setTimeout(() => sayLetter(KG.target), 500);
  }
  function bubTarget() {
    KG.target = KG.order[KG.done];
    $('#bT').textContent = showK(KG.target); $('#bName').textContent = KNAME[KG.target];
    $('#bT').classList.remove('pulse'); void $('#bT').offsetWidth; $('#bT').classList.add('pulse');
    kidProg();
    // تأكد أن فقاعة الحرف المطلوب قريبة: إن لم توجد، تحمله أبعد فقاعة في الأسفل
    if (KG.bubs.length && !KG.bubs.some((b) => b.ch === KG.target && !b.pop && b.y > -KG.sz * 0.4)) {
      const low = KG.bubs.filter((b) => !b.pop).sort((a, b) => b.y - a.y)[0];
      if (low) { if (low.y < KG.H * 0.55) low.y = KG.H + 10; low.ch = KG.target; low.el.textContent = showK(KG.target); }
    }
  }
  function bubLetter(b) {
    const others = KG.bubs.filter((x) => x !== b && !x.pop), needT = !others.some((x) => x.ch === KG.target);
    let ch = KG.target;
    if (!needT) { const used = others.map((x) => x.ch); const pool = KLET.split('').filter((c) => c !== KG.target && !used.includes(c)); ch = pool[Math.floor(Math.random() * pool.length)]; }
    b.ch = ch; b.el.textContent = showK(ch);
  }
  function bubTap(b) {
    if (!KG || b.pop || SO.phase === 'done') return;
    if (b.ch === KG.target) {
      b.pop = true; b.el.classList.add('pop'); kidGood(); sayLetter(b.ch);
      KG.done++;
      setTimeout(() => {
        if (!KG || KG.kind !== 'bubbles') return;
        b.el.classList.remove('pop'); b.pop = false; b.y = KG.H + 20;
        if (KG.done >= KG.total) return kidEnd();
        bubTarget(); bubLetter(b); setTimeout(() => KG && sayLetter(KG.target), 250);
      }, 420);
    } else {
      KG.miss++; SND.no(); vib(60); shakeIt(b.el); sayLetter(b.ch);
      setTimeout(() => KG && sayLetter(KG.target), 900);
    }
  }

  /* ----- أول حرف ----- */
  function firstInit() { KG.items = shuffle(KW).slice(0, KG.total); firstRound(); }
  function firstRound() {
    const [em, w] = KG.items[KG.done], f = firstL(w), n = { easy: 2, mid: 3, hard: 4 }[KG.lv];
    const opts = shuffle([f].concat(distract(f, n - 1, KG.lv !== 'easy')));
    $('#v-solo').innerHTML = kidTop('<div class="fl"><button class="flpic" id="fPic"><span class="fe">' + em + '</span><span class="fw" id="fW">' + (KG.lv === 'easy' ? '' : '؟') + '</span><span class="fsp">🔊</span></button><p class="fq">بأيّ حرف تبدأ؟</p>' +
      '<div class="flopts n' + n + '">' + opts.map((c) => '<button data-c="' + c + '">' + showK(c) + '</button>').join('') + '</div></div>');
    kidBind();
    $('#fPic').onclick = () => say(w);
    setTimeout(() => KG && say(w), 350);
    let doneR = false;
    $$('.flopts button').forEach((b) => (b.onclick = () => {
      if (doneR) return;
      const c = b.dataset.c;
      if (c === f) {
        doneR = true; b.classList.add('ok'); kidGood();
        $('#fW').innerHTML = '<span class="f1">' + esc(w.charAt(0)) + '</span>' + esc(w.slice(1));
        setTimeout(() => KG && say(w), 250);
        KG.done++;
        setTimeout(() => { if (!KG || KG.kind !== 'first') return; if (KG.done >= KG.total) kidEnd(); else firstRound(); }, 1500);
      } else { KG.miss++; b.classList.add('no'); b.disabled = true; SND.no(); vib(60); shakeIt(b); sayLetter(c); }
    }));
  }

  /* ----- ركّب الكلمة ----- */
  function buildInit() {
    const len = { easy: [2, 3], mid: [3, 4], hard: [4, 5] }[KG.lv];
    const pool = KW.filter(([, w]) => { const n = Array.from(w).length; return n >= len[0] && n <= len[1]; });
    KG.items = shuffle(pool).slice(0, KG.total); buildRound();
  }
  function buildRound() {
    const [em, w] = KG.items[KG.done], L = Array.from(w), ext = { easy: 0, mid: 1, hard: 2 }[KG.lv];
    KG.L = L; KG.slots = L.map(() => null);
    KG.tiles = shuffle(L.concat(distract(L[0], ext, false).filter((c) => !L.includes(c)))).map((ch, i) => ({ ch, i, at: -1 }));
    $('#v-solo').innerHTML = kidTop('<div class="bld"><button class="flpic sm" id="cPic"><span class="fe">' + em + '</span><span class="fsp">🔊</span></button>' +
      '<div class="slots" id="cSl"></div><div class="ctiles" id="cTi"></div><p class="fq" id="cMsg">اضغط الحروف بالترتيب</p></div>');
    kidBind();
    $('#cPic').onclick = () => say(w);
    setTimeout(() => KG && say(w), 350);
    buildDraw();
  }
  function buildDraw() {
    $('#cSl').innerHTML = KG.slots.map((t, i) => '<button class="slot' + (t ? ' f' : '') + '" data-i="' + i + '">' + (t ? showK(t.ch) : KG.lv === 'easy' ? '<span class="gh">' + showK(KG.L[i]) + '</span>' : '') + '</button>').join('');
    $('#cTi').innerHTML = KG.tiles.map((t) => '<button class="ctile' + (t.at >= 0 ? ' used' : '') + '" data-i="' + t.i + '"' + (t.at >= 0 ? ' disabled' : '') + '>' + showK(t.ch) + '</button>').join('');
    $$('#cSl .slot').forEach((b) => (b.onclick = () => { const i = +b.dataset.i, t = KG.slots[i]; if (!t || KG.lock) return; t.at = -1; KG.slots[i] = null; SND.pop(); buildDraw(); }));
    $$('#cTi .ctile').forEach((b) => (b.onclick = () => {
      if (KG.lock) return;
      const t = KG.tiles.find((x) => x.i === +b.dataset.i), si = KG.slots.indexOf(null); if (!t || t.at >= 0 || si < 0) return;
      t.at = si; KG.slots[si] = t; sayLetter(t.ch); SND.pop(); buildDraw();
      if (!KG.slots.includes(null)) buildCheck();
    }));
  }
  function buildCheck() {
    const wrong = KG.slots.map((t, i) => (t.ch !== KG.L[i] ? i : -1)).filter((i) => i >= 0);
    if (!wrong.length) {
      KG.lock = true; $$('#cSl .slot').forEach((b) => b.classList.add('ok')); kidGood();
      $('#cMsg').innerHTML = '<b class="cw">' + esc(KG.L.join('')) + '</b>';
      setTimeout(() => KG && say(KG.L.join('')), 300);
      KG.done++;
      setTimeout(() => { KG.lock = false; if (!KG || KG.kind !== 'build') return; if (KG.done >= KG.total) kidEnd(); else buildRound(); }, 1700);
    } else {
      KG.miss++; KG.lock = true; SND.no(); vib(60);
      wrong.forEach((i) => { const b = $('#cSl .slot[data-i="' + i + '"]'); if (b) { b.classList.add('no'); shakeIt(b); } });
      setTimeout(() => { if (!KG) return; wrong.forEach((i) => { const t = KG.slots[i]; if (t) { t.at = -1; KG.slots[i] = null; } }); KG.lock = false; buildDraw(); }, 800);
    }
  }

  /* ----- ارسم الحرف (التتبّع بالإصبع) ----- */
  const TRACE_COLS = ['#F5841F', '#E0457B', '#7D57DC', '#2BB3A3', '#2F6FDB', '#23854D'];
  function traceInit() {
    const at = (S.traceAt || 0) % 28;
    KG.letters = Array.from({ length: KG.total }, (_, i) => KLET.charAt((at + i) % 28));
    S.traceAt = (at + KG.total) % 28; save();
    KG.idx = 0; traceRound();
  }
  function traceRound() {
    const ch = KG.letters[KG.idx];
    $('#v-solo').innerHTML = kidTop('<div class="trw"><div class="trh"><button class="bspk" id="tSpk">🔊</button><span>ارسم حرف <b>' + KNAME[ch] + '</b></span></div><div class="trc" id="tBox"><canvas id="tG"></canvas><canvas id="tU"></canvas><div class="trok" id="tOk"></div></div>' +
      '<div class="row2"><button class="link-btn" id="tClr">امسح</button><button class="link-btn" id="tSkip">التالي</button></div></div>');
    kidBind();
    $('#tSpk').onclick = () => sayLetter(ch);
    setTimeout(() => KG && sayLetter(ch), 350);
    const box = $('#tBox'), W = Math.round(Math.min($('.trw').clientWidth, 420, Math.max(240, window.innerHeight - box.getBoundingClientRect().top - 150))), dpr = Math.min(2, window.devicePixelRatio || 1);
    box.style.height = W + 'px'; box.style.width = W + 'px';
    const G = $('#tG'), U = $('#tU');
    [G, U].forEach((c) => { c.width = W * dpr; c.height = W * dpr; c.style.width = c.style.height = W + 'px'; });
    const g = G.getContext('2d'), u = U.getContext('2d'); g.scale(dpr, dpr); u.scale(dpr, dpr);
    const T = KG.tr = { ch, W, dpr, u, ok: false, col: 0 };
    const font = '800 ' + Math.round(W * 0.7) + 'px "Baloo Bhaijaan 2","IBM Plex Sans Arabic",sans-serif';
    const paint = () => {
      g.clearRect(0, 0, W, W); g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const m = g.measureText(showK(ch)), asc = m.actualBoundingBoxAscent || W * 0.5, des = m.actualBoundingBoxDescent || 0, y = W / 2 + (asc - des) / 2;
      T.y = y;
      g.fillStyle = 'rgba(245,132,31,.13)'; g.fillText(showK(ch), W / 2, y);
      g.setLineDash([2, 9]); g.lineCap = 'round'; g.lineWidth = Math.max(4, W * 0.016); g.strokeStyle = '#F5841F'; g.strokeText(showK(ch), W / 2, y); g.setLineDash([]);
      // قناع الحرف للتحقق
      const mc = document.createElement('canvas'); mc.width = mc.height = W; const mx = mc.getContext('2d');
      mx.font = font; mx.textAlign = 'center'; mx.textBaseline = 'alphabetic'; mx.fillStyle = '#000'; mx.fillText(showK(ch), W / 2, y);
      const core = mx.getImageData(0, 0, W, W).data;
      mx.lineWidth = W * 0.13; mx.lineJoin = 'round'; mx.strokeStyle = '#000'; mx.strokeText(showK(ch), W / 2, y);
      const near = mx.getImageData(0, 0, W, W).data;
      const st = Math.max(4, Math.round(W / 70)); T.st = st; T.pts = []; T.near = new Uint8Array(Math.ceil(W / st) * Math.ceil(W / st));
      for (let yy = 0, r = 0; yy < W; yy += st, r++) for (let xx = 0, c = 0; xx < W; xx += st, c++) {
        const k = (yy * W + xx) * 4 + 3;
        if (core[k] > 128) T.pts.push([xx, yy]);
        if (near[k] > 40) T.near[r * Math.ceil(W / st) + c] = 1;
      }
    };
    const fl = document.fonts && document.fonts.load ? document.fonts.load(font) : Promise.resolve();
    fl.then(paint, paint);
    let drawing = false, lx = 0, ly = 0;
    const pos = (e) => { const r = U.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    U.addEventListener('pointerdown', (e) => { if (T.ok) return; e.preventDefault(); U.setPointerCapture(e.pointerId); drawing = true; [lx, ly] = pos(e); T.col = (T.col + 1) % TRACE_COLS.length; u.strokeStyle = TRACE_COLS[T.col]; u.lineWidth = W * 0.085; u.lineCap = 'round'; u.lineJoin = 'round'; u.beginPath(); u.moveTo(lx, ly); u.lineTo(lx + 0.1, ly + 0.1); u.stroke(); });
    U.addEventListener('pointermove', (e) => { if (!drawing) return; const [x, y] = pos(e); u.beginPath(); u.moveTo(lx, ly); u.lineTo(x, y); u.stroke(); lx = x; ly = y; });
    const up = () => { if (!drawing) return; drawing = false; traceCheck(); };
    U.addEventListener('pointerup', up); U.addEventListener('pointercancel', up);
    $('#tClr').onclick = () => { u.clearRect(0, 0, W, W); SND.pop(); };
    $('#tSkip').onclick = () => { if (T.ok) return; KG.miss++; traceNext(false); };
  }
  function traceCheck() {
    const T = KG && KG.tr; if (!T || !T.pts || T.ok) return;
    const W = T.W, d = T.u.getImageData(0, 0, W * T.dpr, W * T.dpr).data, cw = Math.ceil(W / T.st);
    const alpha = (x, y) => d[((Math.round(y * T.dpr) * W * T.dpr) + Math.round(x * T.dpr)) * 4 + 3];
    let cov = 0; for (const [x, y] of T.pts) if (alpha(x, y) > 0) cov++;
    let ink = 0, out = 0;
    for (let yy = 0, r = 0; yy < W; yy += T.st, r++) for (let xx = 0, c = 0; xx < W; xx += T.st, c++) if (alpha(xx, yy) > 0) { ink++; if (!T.near[r * cw + c]) out++; }
    const covR = T.pts.length ? cov / T.pts.length : 0, outR = ink ? out / ink : 1;
    const need = { easy: [0.5, 0.5], mid: [0.6, 0.42], hard: [0.7, 0.34] }[KG.lv];
    if (covR >= need[0] && outR <= need[1]) traceNext(true);
    else if (outR > 0.6 && ink > 40) { toast('ارسم فوق الحرف المنقّط'); }
  }
  function traceNext(ok) {
    const T = KG.tr; T.ok = true;
    if (ok) { KG.done++; kidGood(); $('#tOk').innerHTML = '<span>⭐</span>'; $('#tOk').classList.add('on'); setTimeout(() => KG && sayLetter(T.ch), 300); }
    setTimeout(() => {
      if (!KG || KG.kind !== 'trace') return;
      KG.idx++;
      if (KG.idx >= KG.total) kidEnd(); else traceRound();
    }, ok ? 1300 : 200);
  }

  /* ----- مرسمي (رسم حر) ----- */
  const DR_COLS = ['#1E2430', '#E23D3D', '#F5841F', '#FFC93C', '#3BB273', '#2BB3A3', '#2F6FDB', '#7D57DC', '#E0457B', '#8B5A2B', '#9AA5B1', '#FFFFFF'];
  const DR_STAMPS = ['⭐', '❤️', '🌸', '🦋', '🐱', '🐶', '🦁', '🐠', '🌈', '☀️', '🌙', '🚀', '🍓', '🍦', '🎈', '👑', 'أ', 'ب', 'ت', 'س', 'م', 'ي'];
  const drawings = () => { try { return JSON.parse(localStorage.getItem('harf-draw') || '[]'); } catch (e) { return []; } };
  let DR = null;
  function drawStart() {
    SO = { kind: 'kid', phase: 'play' }; KG = null;
    show('solo');
    const el = $('#v-solo');
    el.innerHTML = '<header class="gtop"><div class="gr"><button class="icb" id="dBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>مرسمي</b><small>ارسم بحرية</small></div>' +
      '<button class="icb" id="dUndo" aria-label="تراجع"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg></button>' +
      '<button class="icb" id="dSave" aria-label="حفظ"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/></svg></button></div></header>' +
      '<div class="dwrap" id="dWrap"><canvas id="dCv"></canvas></div>' +
      '<div class="dbar"><div class="dcols" id="dCols">' + DR_COLS.map((c, i) => '<button data-c="' + i + '" style="background:' + c + '" class="' + (i === 2 ? 'on' : '') + '" aria-label="لون"></button>').join('') + '</div>' +
      '<div class="dtools"><button data-s="6" aria-label="فرشاة رفيعة"><i style="width:6px;height:6px"></i></button><button data-s="14" class="on" aria-label="فرشاة متوسطة"><i style="width:12px;height:12px"></i></button><button data-s="28" aria-label="فرشاة عريضة"><i style="width:20px;height:20px"></i></button>' +
      '<button id="dEr" aria-label="ممحاة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4-4 11-11 7 7-8 8z"/><path d="M7 21h13M9.5 10.5l7 7"/></svg></button>' +
      '<button id="dSt" aria-label="ملصقات"><span id="dStI">⭐</span></button><button id="dClr" aria-label="مسح الكل"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div></div>';
    const wrap = $('#dWrap'), cv = $('#dCv'), dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = wrap.clientWidth, top = wrap.getBoundingClientRect().top, H = Math.max(260, window.innerHeight - top - $('.dbar').offsetHeight - 26 - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-b')) || 0));
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const c = cv.getContext('2d'); c.scale(dpr, dpr); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    DR = { c, cv, W, H, dpr, col: DR_COLS[2], size: 14, er: false, stamp: null, undo: [], dirty: false };
    const snap = () => { try { DR.undo.push(c.getImageData(0, 0, cv.width, cv.height)); if (DR.undo.length > 8) DR.undo.shift(); } catch (e) {} };
    const tool = (b) => { $$('.dtools button').forEach((x) => x.classList.remove('on')); if (b) b.classList.add('on'); };
    $$('#dCols button').forEach((b) => (b.onclick = () => { DR.col = DR_COLS[+b.dataset.c]; DR.er = false; DR.stamp = null; $$('#dCols button').forEach((x) => x.classList.toggle('on', x === b)); if ($('.dtools .on') && ($('.dtools .on').id === 'dEr' || $('.dtools .on').id === 'dSt')) tool($('.dtools [data-s="' + DR.size + '"]')); }));
    $$('.dtools [data-s]').forEach((b) => (b.onclick = () => { DR.size = +b.dataset.s; DR.er = false; DR.stamp = null; tool(b); }));
    $('#dEr').onclick = (e) => { DR.er = true; DR.stamp = null; tool(e.currentTarget); };
    $('#dSt').onclick = () => sheet('<h2>الملصقات</h2><p class="sub">اختر ملصقاً ثم المس اللوحة لتضعه.</p><div class="dstamps">' + DR_STAMPS.map((s) => '<button>' + s + '</button>').join('') + '</div>', () => {
      $$('.dstamps button').forEach((b) => (b.onclick = () => { DR.stamp = b.textContent; DR.er = false; $('#dStI').textContent = DR.stamp; tool($('#dSt')); closeSheet(); }));
    });
    $('#dClr').onclick = () => { if (!DR.dirty) return; confirmSheet('مسح اللوحة؟', 'ستُمسح الرسمة كاملة.', 'مسح', () => { snap(); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); DR.dirty = false; }, true); };
    $('#dUndo').onclick = () => { const s = DR.undo.pop(); if (s) { c.putImageData(s, 0, 0); SND.pop(); } };
    $('#dSave').onclick = drawSave;
    $('#dBack').onclick = () => {
      const leave = () => { DR = null; SO = null; show('kids'); };
      if (!DR.dirty) return leave();
      confirmSheet('الخروج من مرسمي؟', 'احفظ رسمتك قبل الخروج حتى لا تضيع.', 'خروج دون حفظ', leave, true);
    };
    let down = false, lx = 0, ly = 0;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); cv.setPointerCapture(e.pointerId); snap(); DR.dirty = true;
      const [x, y] = pos(e);
      if (DR.stamp) { const fs = DR.size * 3 + 18; c.font = (/[ء-ي]/.test(DR.stamp) ? '800 ' : '') + fs + 'px "Baloo Bhaijaan 2","IBM Plex Sans Arabic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = DR.col; c.fillText(DR.stamp, x, y); SND.pop(); return; }
      down = true; lx = x; ly = y;
      c.strokeStyle = DR.er ? '#fff' : DR.col; c.lineWidth = DR.er ? DR.size * 2 : DR.size; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.1, y + 0.1); c.stroke();
    });
    cv.addEventListener('pointermove', (e) => { if (!down) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ev of evs) { const [x, y] = pos(ev); c.beginPath(); c.moveTo(lx, ly); c.lineTo(x, y); c.stroke(); lx = x; ly = y; } });
    const up = () => { down = false; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  async function drawSave() {
    if (!DR) return;
    const t = document.createElement('canvas'), tw = 480, th = Math.round(480 * DR.H / DR.W);
    t.width = tw; t.height = th; t.getContext('2d').drawImage(DR.cv, 0, 0, tw, th);
    const img = t.toDataURL('image/jpeg', 0.74);
    const D = drawings(); D.unshift({ img, t: Date.now() });
    let saved = false;
    for (let n = Math.min(D.length, 10); n > 0 && !saved; n--) { try { localStorage.setItem('harf-draw', JSON.stringify(D.slice(0, n))); saved = true; } catch (e) {} }
    DR.dirty = false; SND.win(); confetti();
    toast(saved ? 'حُفظت في «رسماتي» 🎨' : 'تعذّر الحفظ، مساحة الجهاز ممتلئة');
  }
  function drawView(i) {
    const D = drawings(), d = D[i]; if (!d) return;
    sheet('<h2>رسمتي</h2><img class="dview" src="' + d.img + '" alt=""><small class="sub" style="display:block;text-align:center">' + fmtDate(d.t) + '</small><button class="link-btn primary" id="dvShare">' + IC.share + 'مشاركة</button><button class="link-btn danger" id="dvDel">حذف</button>', () => {
      $('#dvShare').onclick = async () => {
        try {
          const blob = await (await fetch(d.img)).blob(), file = new File([blob], 'harf-drawing.jpg', { type: 'image/jpeg' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: 'رسمتي في تطبيق حرف 🎨' }); return; }
          const a = document.createElement('a'); a.href = d.img; a.download = 'harf-drawing.jpg'; document.body.appendChild(a); a.click(); a.remove();
        } catch (e) { if (!e || e.name !== 'AbortError') toast('تعذّرت المشاركة'); }
      };
      $('#dvDel').onclick = () => confirmSheet('حذف الرسمة؟', 'ستُحذف من «رسماتي» على هذا الجهاز.', 'حذف', () => { D.splice(i, 1); try { localStorage.setItem('harf-draw', JSON.stringify(D)); } catch (e) {} renderKids(); }, true);
    });
  }
  if (window.HARF_TEST) window.HARF_TEST.kg = () => KG;   // للاختبارات الآلية فقط

  function kidHist(h, head) {
    sheet(head + '<div class="wstat" style="grid-template-columns:repeat(3,1fr)"><span><b>' + (h.done || 0) + '</b><span>' + (h.kind === 'trace' ? 'حروف' : 'إجابات') + '</span></span><span><b>' + (h.miss || 0) + '</b><span>محاولات خاطئة</span></span><span><b style="font-size:15px">' + (KID_LV[h.lv] ? KID_LV[h.lv].n : '') + '</b><span>العمر</span></span></div>' +
      '<button class="link-btn primary" id="hAgain">' + IC.play + 'العب مرة أخرى</button><button class="link-btn danger" id="hDel">حذفها من السجل</button>', () => {
      $('#hAgain').onclick = () => { closeSheet(); kidStart(h.kind, h.lv || 'easy'); };
      $('#hDel').onclick = () => confirmSheet('حذف اللعبة من سجلك؟', 'ستُحذف من سجلك ومن ملفك.', 'حذف', () => {
        if (S.prof && S.prof.tok) api('/me', { a: 'paperdel', tok: S.prof.tok, pid: h.pid });
        const i = S.games.indexOf(h); if (i >= 0) S.games.splice(i, 1); save(); renderHistory();
      }, true);
    });
  }

  /* ================= 1.7: الحساب — يوزر + رمز سري (أرقام أو صور)، ومين يلعب؟ على نفس الجهاز ================= */
  const PIC = ['🦁', '🐼', '🐸', '🦊', '🍓', '🍉', '🍩', '🚀', '⭐', '🌙', '🌈', '⚽'];
  async function pinHash(salt, k, pin) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + k + ':' + pin));
    return Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, '0')).join('');
  }
  const pinLeft = (n) => 'الرمز غير صحيح · ' + (n > 2 ? 'بقيت ' + n + ' محاولات' : n === 2 ? 'بقيت محاولتان' : 'بقيت محاولة واحدة');
  const ACC_K = 'harf-accts';
  const accts = () => { try { return JSON.parse(localStorage.getItem(ACC_K) || '[]'); } catch (e) { return []; } };
  const saveAccts = (a) => { try { localStorage.setItem(ACC_K, JSON.stringify(a)); } catch (e) {} };
  function accSync() {
    if (!S.prof || !S.prof.id) return;
    const a = accts(); let x = a.find((y) => y.id === S.prof.id);
    if (!x) { x = { id: S.prof.id }; a.push(x); }
    Object.assign(x, { name: S.name || 'لاعب', color: myColor(), handle: S.prof.handle || '', pk: S.pinK || '', pl: S.pinL || null, st: myStars() });
    saveAccts(a);
  }
  function stashCurrent() {
    accSync();
    if (S.prof && S.prof.id) try { localStorage.setItem('harf-acc-' + S.prof.id, JSON.stringify(S)); } catch (e) { toast('مساحة الجهاز لا تكفي'); return false; }
    return true;
  }
  const devPrefs = () => ({ theme: S.theme, sound: S.sound, vib: S.vib });
  // التبديل يمسح ربط Drive المؤقت حتى لا يختلط حساب لاعب بآخر على نفس الجهاز
  function goAccount(st) { try { localStorage.setItem('harf', JSON.stringify(st)); localStorage.removeItem(GD.TK); localStorage.removeItem(GD.DIRTY); } catch (e) {} location.reload(); }
  // لوحة إدخال الرمز: أرقام أو صور، ٤ خانات
  function pinPad(o) {
    // o: { title, sub, k, choose, avatar, onPin(pin,k,ui) , foot }
    let k = o.k || 'n', val = [];
    const dots = () => '<div class="pdots">' + [0, 1, 2, 3].map((i) => '<i class="' + (i < val.length ? 'on' : '') + '">' + (i < val.length ? (k === 'p' ? PIC[val[i]] : '●') : '') + '</i>').join('') + '</div>';
    const pad = () => k === 'p'
      ? '<div class="ppad pic">' + PIC.map((e, i) => '<button type="button" data-v="' + i + '">' + e + '</button>').join('') + '<span></span><button type="button" data-v="x" class="del" aria-label="حذف">⌫</button><span></span></div>'
      : '<div class="ppad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => '<button type="button" data-v="' + d + '">' + d + '</button>').join('') + '<span></span><button type="button" data-v="0">0</button><button type="button" data-v="x" class="del" aria-label="حذف">⌫</button></div>';
    const draw = () => {
      $('#pdW').innerHTML = dots(); $('#pdP').innerHTML = pad();
      if ($('#pdK')) $$('#pdK button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
      $$('#pdP button').forEach((b) => (b.onclick = () => {
        if (busy) return;
        const v = b.dataset.v;
        if (v === 'x') val.pop(); else if (val.length < 4) { val.push(+v); SND.pop(); }
        $('#pdE').textContent = ''; $('#pdW').innerHTML = dots();
        if (val.length === 4) { busy = true; const pin = k === 'p' ? val.join(',') : val.join(''); setTimeout(() => o.onPin(pin, k, ui), 160); }
      }));
    };
    let busy = false;
    const ui = {
      err(t) { busy = false; val = []; $('#pdE').textContent = t; $('#pdW').innerHTML = dots(); shakeIt($('#pdW')); SND.no(); vib(60); },
      reset(title, sub) { busy = false; val = []; if (title) $('#pdT').textContent = title; if (sub != null) $('#pdS').textContent = sub; $('#pdW').innerHTML = dots(); $('#pdE').textContent = ''; },
      lockKind() { const x = $('#pdK'); if (x) x.remove(); }
    };
    sheet((o.avatar ? '<div class="pdav">' + o.avatar + '</div>' : '') + '<h2 id="pdT" style="text-align:center">' + o.title + '</h2><p class="sub" id="pdS" style="text-align:center">' + (o.sub || '') + '</p>' +
      (o.choose ? '<div class="seg wide" id="pdK"><button data-k="n">أرقام 🔢</button><button data-k="p">صور 🦁</button></div>' : '') +
      '<div id="pdW"></div><div class="err" id="pdE" style="text-align:center"></div><div id="pdP"></div>' + (o.foot || ''), (root) => {
      draw();
      if (o.choose) $$('#pdK button').forEach((b) => (b.onclick = () => { k = b.dataset.k; val = []; draw(); }));
      if (o.after) o.after(root, ui);
    });
    return ui;
  }
  // ضبط الرمز السري أو تغييره (من جهازي الداخل على حسابي)
  function pinSetSheet(then) {
    if (!S.prof || !S.prof.tok) { ensureProfile().then((ok) => ok ? pinSetSheet(then) : toast('تحتاج اتصالاً بالإنترنت')); return; }
    let first = null, fk = 'n';
    pinPad({
      title: S.pinK ? 'رمز سري جديد' : 'اختر رمزك السري', sub: 'أرقام أو ٤ صور بالترتيب. تحتاجه فقط عند الدخول من جهاز جديد أو تبديل اللاعب.', choose: true, k: S.pinK || (KIDS && S.soloLast && Object.keys(S.soloLast).some((x) => KIDS[x]) ? 'p' : 'n'),
      onPin: async (pin, k, ui) => {
        if (!first) { first = pin; fk = k; ui.lockKind(); ui.reset('أعد إدخال الرمز للتأكيد', 'أدخل الرمز نفسه مرة أخرى'); return; }
        if (pin !== first || k !== fk) { first = null; ui.err('الرمزان غير متطابقين، ابدأ من جديد'); ui.reset(S.pinK ? 'رمز سري جديد' : 'اختر رمزك السري', 'أرقام أو ٤ صور بالترتيب.'); return; }
        const r = await api('/me', { a: 'pinset', tok: ptok(), k, pin });
        if (!r || r.error) { first = null; ui.err(r && r.error === 'offline' ? 'لا يوجد اتصال، حاول لاحقاً' : 'تعذّر الحفظ، حاول مرة أخرى'); return; }
        const s = Math.random().toString(36).slice(2, 10);
        S.pinK = k; S.pinL = { k, s, h: await pinHash(s, k, pin) }; save(); accSync();
        closeSheet(); SND.win(); toast('تم حفظ رمزك السري 🔒');
        if (then) setTimeout(then, 350);
        else if (!S.prof.saved) setTimeout(cardSheet, 450);
        if (current === 'settings') renderSettings();
      }
    });
  }
  // دخول بيوزر + رمز
  function loginSheet() {
    sheet('<h2>الدخول بيوزرك</h2><p class="sub">اكتب يوزرك مثل HARF-AC-2641، ثم رمزك السري.</p>' +
      '<input class="tin ltr" id="lgH" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="HARF-AB-1234" maxlength="14">' +
      '<div class="err" id="lgE"></div><button class="link-btn primary" id="lgGo">متابعة</button><button class="txt-btn" id="lgForgot" style="display:block;margin:10px auto 0">نسيت يوزري أو رمزي</button>', () => {
      const inp = $('#lgH'); setTimeout(() => inp.focus(), 250);
      inp.addEventListener('input', () => { $('#lgE').textContent = ''; });
      $('#lgForgot').onclick = forgotSheet;
      $('#lgGo').onclick = async (e) => {
        const h = inp.value.trim(); if (!/^(HARF-?)?[A-Za-z]{2}-?\d{4}$/i.test(h.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)))) { $('#lgE').textContent = 'اكتب اليوزر كاملاً، مثل HARF-AB-1234'; return; }
        const hh = h.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'لحظة…';
        const r = await api('/login', { handle: hh });
        btn.disabled = false; btn.textContent = 'متابعة';
        if (!r || r.error) { $('#lgE').textContent = r && r.error === 'nohandle' ? 'لا يوجد لاعب بهذا اليوزر' : r && r.error === 'nopin' ? 'لم يضبط صاحب هذا اليوزر رمزاً سرياً بعد. ادخل ببطاقة الاسترجاع أو رمز الملف.' : errText(r && r.error); return; }
        const known = accts().find((a) => (a.handle || '').toUpperCase() === hh.toUpperCase().replace(/^(?:HARF-?)?([A-Z]{2})-?(\d{4})$/, 'HARF-$1-$2'));
        if (known && S.prof && known.id === S.prof.id) { closeSheet(); toast('أنت داخل على هذا الحساب'); return; }
        pinPad({
          avatar: av(r.name || '؟', r.color || 0, 'xl'), title: 'أهلاً ' + esc(r.name || '') + '!', sub: r.k === 'p' ? 'اضغط صورك الأربع بالترتيب' : 'أدخل رمزك السري', k: r.k,
          foot: '<button class="txt-btn" id="pdForgot" style="display:block;margin:12px auto 0">نسيت الرمز؟</button>',
          after: () => { $('#pdForgot').onclick = forgotSheet; },
          onPin: async (pin, k, ui) => {
            const x = await api('/login', { handle: hh, pin });
            if (!x || x.error) {
              if (x && x.error === 'pin') return ui.err(pinLeft(x.left));
              if (x && x.error === 'locked') return ui.err('محاولات كثيرة. حاول بعد ' + x.wait + ' دقيقة');
              return ui.err(errText(x && x.error));
            }
            const s = Math.random().toString(36).slice(2, 10);
            adoptLogin(x, { k, s, h: await pinHash(s, k, pin) });
          }
        });
      };
    });
  }
  // نسيت: ثلاث طرق لا يملكها إلا صاحب الحساب
  function forgotSheet() {
    sheet('<h2>استعادة حسابك</h2><p class="sub">لا أحد يستطيع تغيير رمزك غيرك، فاستعد حسابك بإحدى هذه الطرق ثم اختر رمزاً جديداً:</p>' +
      '<div class="fgo"><button id="fgCard"><em>🎫</em><span><b>بطاقة الاسترجاع أو رمز الملف</b><small>امسح رمز QR الذي في البطاقة بكاميرا الجوال، أو اكتب رمز الملف (٨ أرقام)</small></span></button>' +
      (GCID ? '<button id="fgDrive"><em><svg viewBox="0 0 24 24" width="26" height="26"><path fill="#0F9D58" d="M8.2 3.5h7.6l6.2 10.7-3.8 6.6z"/><path fill="#FFC107" d="M8.2 3.5 2 14.2l3.8 6.6L12 10.1z"/><path fill="#4285F4" d="M5.8 20.8h12.4L22 14.2H9.6z"/></svg></em><span><b>Google Drive</b><small>إذا كان حسابك مربوطاً بـ Google Drive، اربطه هنا فتعود ألعابك</small></span></button>' : '') +
      '<button id="fgDev"><em>📱</em><span><b>من جهازك القديم</b><small>إذا كنت ما زلت داخلاً على حسابك في جهاز آخر، غيّر رمزك من الإعدادات هناك</small></span></button></div>', () => {
      $('#fgCard').onclick = () => codeLoginSheet();
      if ($('#fgDrive')) $('#fgDrive').onclick = () => { closeSheet(); if (S.name || S.games.length) { toast('أضف لاعباً جديداً أولاً من «مين يلعب؟»'); return; } S.drive = { on: false, pending: true }; save(); gdAuth(false); };
      $('#fgDev').onclick = closeSheet;
    });
  }
  // الدخول برمز الملف (٨ أرقام) — بلا دمج مع اللاعب الحالي
  function codeLoginSheet(code) {
    sheet('<h2>الدخول برمز الملف</h2><p class="sub">الرمز المكوّن من ٨ أرقام في بطاقة الاسترجاع.</p><input class="tin codein" id="clC" inputmode="numeric" maxlength="9" placeholder="--------" value="' + esc(code || '') + '"><div class="err" id="clE"></div><button class="link-btn primary" id="clGo">دخول</button>', () => {
      const inp = $('#clC'); setTimeout(() => inp.focus(), 250);
      inp.addEventListener('input', () => { const v = inp.value.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').slice(0, 8); if (inp.value !== v) inp.value = v; $('#clE').textContent = ''; });
      $('#clGo').onclick = async (e) => {
        const c = inp.value.replace(/\D/g, ''); if (c.length !== 8) { $('#clE').textContent = 'الرمز من ٨ أرقام'; return; }
        if (S.prof && c === S.prof.code) { closeSheet(); toast('أنت داخل على هذا الحساب'); return; }
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'لحظة…';
        const r = await api('/restore', { code: c, nomerge: 1 });
        btn.disabled = false; btn.textContent = 'دخول';
        if (!r || r.error) { $('#clE').textContent = r && r.error === 'isgroup' ? 'هذا رمز مجموعة، أدخله من «مجموعة اللعب»' : r && r.error === 'nocode' ? 'لا يوجد ملف بهذا الرمز، تحقّق منه' : errText(r && r.error); return; }
        adoptLogin(r, null, true);
      };
    });
  }
  // تبنّي حساب دخلنا عليه: إن كان الجهاز فارغاً يحلّ محلّه، وإلا يُضاف لاعباً آخر
  function adoptLogin(r, pinL, viaCode) {
    const id = r.profile.id, empty = !S.name && !S.games.length;
    if (!empty && !stashCurrent()) return;
    let st = null; try { st = JSON.parse(localStorage.getItem('harf-acc-' + id) || 'null'); } catch (e) {}
    st = Object.assign(st || { games: [], stkSeen: null }, devPrefs(), { prof: { tok: r.tok, code: r.profile.code, id, handle: r.profile.handle || '', saved: true, asked: true }, pinK: r.profile.pin || '', welcomed: true, welcome: 0, askPin: viaCode ? 1 : 0 });
    if (!st.name && r.profile.name) { const pp = petOf(r.profile.color); st.name = r.profile.name; st.color = pp.c; if (pp.a) st.pet = { a: pp.a, h: pp.h }; }
    if (pinL) st.pinL = pinL;
    try { localStorage.removeItem('harf-acc-' + id); } catch (e) {}
    const a = accts().filter((x) => x.id !== id); a.push({ id, name: r.profile.name || 'لاعب', color: r.profile.color || 0, handle: r.profile.handle || '', pk: r.profile.pin || '', pl: pinL || null }); saveAccts(a);
    goAccount(st);
  }
  // مين يلعب؟
  function whoSheet() {
    accSync();
    const A = accts(), me = S.prof && S.prof.id;
    sheet('<h2>مين يلعب؟</h2><p class="sub">كل لاعب له يوزره وشخصيته ونجومه. للتبديل يُطلب الرمز السري إن كان مضبوطاً.</p><div class="whol">' +
      A.map((a) => '<div class="who' + (a.id === me ? ' cur' : '') + '"><button class="wsel" data-id="' + a.id + '">' + (a.id === me ? myAv('lg') : av(a.name, a.color, 'lg')) + '<b>' + esc(a.name) + '</b><small class="ltr">' + esc(a.handle || '') + '</small>' + (a.id === me ? '<span class="wnow">يلعب الآن</span>' : a.pk ? '<span class="wlk">🔒</span>' : '') + '</button>' +
        (a.id !== me ? '<button class="wdel" data-id="' + a.id + '" aria-label="إزالة من هذا الجهاز">×</button>' : '') + '</div>').join('') +
      '<button class="who add" id="whoAdd"><span class="av lg plus">+</span><b>إضافة لاعب</b><small>جديد أو بيوزره</small></button></div>', () => {
      $$('.wsel').forEach((b) => (b.onclick = () => switchTo(+b.dataset.id)));
      $$('.wdel').forEach((b) => (b.onclick = () => {
        const a = accts().find((x) => x.id === +b.dataset.id); if (!a) return;
        confirmSheet('إزالة «' + a.name + '» من هذا الجهاز؟', 'يبقى حسابه محفوظاً، ويعود إليه بيوزره ورمزه السري أو ببطاقة الاسترجاع.' + (a.pk ? '' : ' تنبيه: لم يضبط رمزاً سرياً، فاحفظ بطاقة استرجاعه أولاً.'), 'إزالة', () => {
          saveAccts(accts().filter((x) => x.id !== a.id)); try { localStorage.removeItem('harf-acc-' + a.id); } catch (e) {} toast('أُزيل من هذا الجهاز');
        }, true);
      }));
      $('#whoAdd').onclick = addPlayer;
    });
  }
  async function switchTo(id) {
    const a = accts().find((x) => x.id === id);
    if (!a || (S.prof && S.prof.id === id)) { closeSheet(); return; }
    const go = () => {
      let st = null; try { st = localStorage.getItem('harf-acc-' + id); } catch (e) {}
      if (!st) { toast('بيانات هذا اللاعب غير موجودة على الجهاز، ادخل بيوزره'); return; }
      if (!stashCurrent()) return;
      const o = Object.assign(JSON.parse(st), devPrefs());
      try { localStorage.removeItem('harf-acc-' + id); } catch (e) {}
      goAccount(o);
    };
    if (!a.pk) return go();
    pinPad({
      avatar: av(a.name, a.color, 'xl'), title: esc(a.name), sub: a.pk === 'p' ? 'اضغط صورك الأربع بالترتيب' : 'أدخل رمزك السري', k: a.pk,
      onPin: async (pin, k, ui) => {
        if (a.pl && a.pl.k === k && (await pinHash(a.pl.s, k, pin)) === a.pl.h) return go();
        if (!navigator.onLine) return ui.err('الرمز غير صحيح');
        const x = await api('/login', { handle: a.handle, pin });
        if (!x || x.error) return ui.err(x && x.error === 'locked' ? 'محاولات كثيرة. حاول بعد ' + x.wait + ' دقيقة' : x && x.error === 'pin' ? pinLeft(x.left) : errText(x && x.error));
        const s = Math.random().toString(36).slice(2, 10), pl = { k, s, h: await pinHash(s, k, pin) };
        const L = accts(); const y = L.find((z) => z.id === id); if (y) { y.pl = pl; saveAccts(L); }
        try { const o = JSON.parse(localStorage.getItem('harf-acc-' + id) || 'null'); if (o) { o.pinL = pl; o.pinK = k; localStorage.setItem('harf-acc-' + id, JSON.stringify(o)); } } catch (e) {}
        go();
      }
    });
  }
  async function addPlayer() {
    if (!S.prof || !S.prof.id) { if (!(await ensureProfile())) { toast('تحتاج اتصالاً بالإنترنت'); return; } }
    if (!stashCurrent()) return;
    goAccount(Object.assign(devPrefs(), { welcome: 1, welcomed: true, games: [] }));
  }
  // الترحيب: جهاز جديد أو لاعب جديد على الجهاز
  function welcomeSheet() {
    const A = accts().filter((a) => !S.prof || a.id !== S.prof.id), back = S.welcome && A.length ? A[A.length - 1] : null;
    sheet('<div class="wlc"><div class="tiles"><span class="tile">ح</span><span class="tile">ر</span><span class="tile o">ف</span></div><h2>' + (S.welcome ? 'لاعب جديد على هذا الجهاز' : 'أهلاً بك في حرف!') + '</h2><p class="sub">العب، اجمع النجوم، وافتح شخصيات جديدة.</p></div>' +
      '<button class="link-btn primary" id="wlNew">أنا لاعب جديد</button><button class="link-btn" id="wlHave">عندي يوزر</button>' +
      '<button class="txt-btn" id="wlCode" style="display:block;margin:10px auto 0">عندي بطاقة استرجاع أو رمز ملف</button>' +
      (back ? '<button class="txt-btn" id="wlBack" style="display:block;margin:6px auto 0">رجوع إلى ' + esc(back.name) + '</button>' : ''), () => {
      S.welcomed = true; S.welcome = 0; save();
      $('#wlNew').onclick = newPlayerSheet;
      $('#wlHave').onclick = loginSheet;
      $('#wlCode').onclick = () => codeLoginSheet();
      if ($('#wlBack')) $('#wlBack').onclick = () => switchTo(back.id);
    });
  }
  function newPlayerSheet() {
    sheet('<h2>ما اسمك؟</h2><p class="sub">يظهر لمن يلعب معك.</p><input class="tin" id="npN" maxlength="20" placeholder="اسمك" value="' + esc(S.name || '') + '"><div class="err" id="npE"></div><button class="link-btn primary" id="npGo">التالي</button>', () => {
      const inp = $('#npN'); setTimeout(() => inp.focus(), 250);
      $('#npGo').onclick = async () => {
        const v = inp.value.trim().slice(0, 20); if (!v) { $('#npE').textContent = 'اكتب اسمك'; return; }
        S.name = v; save(); closeSheet();
        await ensureProfile(); accSync();
        setTimeout(() => petSheet(() => setTimeout(() => pinOffer(), 350)), 300);
      };
    });
  }
  function pinOffer() {
    if (S.pinK) return;
    sheet('<div class="wlc"><em style="font-size:54px;font-style:normal">🔒</em><h2>احمِ حسابك</h2><p class="sub">اختر رمزاً سرياً (أرقام أو صور) حتى لا يدخل حسابك أحد غيرك، وتستطيع العودة إليه بيوزرك لو حذفت التطبيق.</p></div><button class="link-btn primary" id="poGo">اختر رمزي السري</button><button class="link-btn" id="poLater">لاحقاً</button>', () => {
      $('#poGo').onclick = () => pinSetSheet();
      $('#poLater').onclick = closeSheet;
    });
  }
  // بطاقة الاسترجاع: صورة فيها الشخصية واليوزر ورمز الملف ورمز QR
  function cardSheet() {
    if (!S.prof || !S.prof.code) { ensureProfile().then((ok) => ok && syncMe().then(() => S.prof.code && cardSheet())); return; }
    const url = SITE + '#r=' + S.prof.code;
    sheet('<h2>بطاقة الاسترجاع</h2><p class="sub">احفظها في الصور أو اطبعها. من يملكها يدخل حسابك، فلا تشاركها مع أحد.</p>' +
      '<div class="rcard"><div class="rch">' + myAv('xl') + '<b>' + esc(S.name || '') + '</b><span class="ltr">' + esc(S.prof.handle || '') + '</span></div><div class="rcb"><div class="rcq">' + qrSVG(url) + '</div><div><small>رمز الملف</small><b class="ltr">' + fmtCode(S.prof.code) + '</b></div></div></div>' +
      '<button class="link-btn primary" id="rcSave">' + IC.share + 'حفظ البطاقة في الصور</button><button class="link-btn" id="rcOk">تم</button>', () => {
      $('#rcSave').onclick = async () => { await codeImage(); S.prof.saved = true; S.prof.asked = true; save(); accSync(); };
      $('#rcOk').onclick = closeSheet;
    });
  }
  // الدخول من رمز QR في البطاقة: harf.wamdarc.com/#r=12345678
  function cardLogin(code) {
    if (S.prof && S.prof.code === code) { toast('أنت داخل على هذا الحساب'); return; }
    codeLoginSheet(code);
  }

  /* ================= 1.7: الأوسمة ================= */
  const BADGE = [
    { id: 'first', e: '👣', n: 'أول خطوة', d: 'أنهِ أول لعبة' },
    { id: 'g10', e: '💪', n: 'مثابر', d: 'أنهِ ١٠ ألعاب' },
    { id: 'g50', e: '🏅', n: 'محترف', d: 'أنهِ ٥٠ لعبة' },
    { id: 'multi5', e: '👨‍👩‍👧', n: 'اجتماعي', d: 'العب ٥ ألعاب جماعية' },
    { id: 'champ', e: '👑', n: 'البطل', d: 'المركز الأول في لعبة جماعية' },
    { id: 'botHard', e: '🤖', n: 'قاهر حرّوف', d: 'اهزم حرّوف في المستوى الصعب' },
    { id: 'word2', e: '🧠', n: 'عبقري', d: 'حلّ «كلمة اليوم» بمحاولتين أو أقل' },
    { id: 'snake5', e: '🐍', n: 'ملك الثعبان', d: '٥ كلمات في جولة ثعبان واحدة' },
    { id: 'rocket5', e: '🚀', n: 'رائد فضاء', d: '٥ كلمات في رحلة صاروخ واحدة' },
    { id: 'kids10', e: '🧸', n: 'نجم الصغار', d: 'أنهِ ١٠ جولات في ركن الصغار' },
    { id: 'trace28', e: '✍️', n: 'خطّاط', d: 'ارسم ٢٨ حرفاً في «ارسم الحرف»' },
    { id: 'days7', e: '🔥', n: 'أسبوع حماس', d: 'العب في ٧ أيام مختلفة' },
    { id: 'album12', e: '📒', n: 'جامع الملصقات', d: 'اجمع ١٢ ملصقاً مختلفاً' },
    { id: 'page', e: '🌟', n: 'صفحة كاملة', d: 'أكمل صفحة كاملة في الألبوم' }
  ];
  const hasBadge = (id) => S.games.some((x) => x.kind === 'badge' && x.b === id);
  function badgeTests() {
    const E = myEntries().filter((e) => e.type !== 'badge'), G = E.filter((e) => e.type !== 'daily');
    const days = new Set(E.map((e) => Math.floor((e.t + 3 * 3600e3) / 864e5)));
    const A = album();
    const pageFull = STK_PAGES.some((p, pi) => STK.every((x, i) => x.p !== pi || A.cnt[i]));
    return {
      first: G.length >= 1, g10: G.length >= 10, g50: G.length >= 50,
      multi5: E.filter((e) => e.type === 'multi').length >= 5,
      champ: E.some((e) => e.type === 'multi' && e.rank === 1 && e.n > 1 && e.top > 0),
      botHard: E.some((e) => e.type === 'solo' && e.h.lv === 'hard' && e.res === 'win'),
      word2: E.some((e) => e.type === 'daily' && e.tries > 0 && e.tries <= 2),
      snake5: E.some((e) => e.type === 'snake' && e.kind === 'snake' && e.words >= 5),
      rocket5: E.some((e) => e.type === 'snake' && e.kind === 'rocket' && e.words >= 5),
      kids10: E.filter((e) => e.type === 'kid').length >= 10,
      trace28: E.filter((e) => e.type === 'kid' && e.kind === 'trace').reduce((n, e) => n + e.done, 0) >= 28,
      days7: days.size >= 7, album12: A.have >= 12, page: pageFull
    };
  }
  function badgeCheck() {
    const T = badgeTests(), out = [];
    for (const B of BADGE) {
      if (!T[B.id] || hasBadge(B.id)) continue;
      S.games.unshift({ solo: true, kind: 'badge', b: B.id, pid: 'b-' + B.id, name: 'وسام «' + B.n + '»', status: 'done', created: Date.now(), finished: Date.now(), players: [], synced: false });
      out.push(B);
    }
    if (out.length) { save(); clearTimeout(paperSyncT); paperSyncT = setTimeout(() => syncMe(), 1500); }
    return out;
  }
  function badgesHTML() {
    const n = BADGE.filter((B) => hasBadge(B.id)).length;
    return '<div class="gl albc" id="badgeBox"><div class="brh"><h2>أوسمتي</h2><span class="alc"><b class="ltr">' + n + '</b> / ' + BADGE.length + '</span></div><div class="bdg">' +
      BADGE.map((B) => { const on = hasBadge(B.id); return '<div class="bd' + (on ? ' on' : '') + '"><em>' + B.e + '</em><b>' + B.n + '</b><small>' + B.d + '</small><i>' + (on ? '✓ ' : '') + '+' + HD.BADGES[B.id] + ' ' + STAR + '</i></div>'; }).join('') + '</div></div>';
  }

  /* ================= 1.7: احتفال المكافآت (أوسمة جديدة + ما انفتح + كِبَر الشخصية) ================= */
  function unlocksBetween(a, b) {
    const out = [];
    PETS.forEach((P, i) => { if (P && P.need && P.need > a && P.need <= b) out.push({ t: 'pet', i, n: P.n }); });
    HATS.forEach((H, i) => { if (H && H.need && H.need > a && H.need <= b) out.push({ t: 'hat', i, n: H.n }); });
    return out;
  }
  function rewardCheck() {
    if ($('#sheetBg').classList.contains('on') || !$('#gate').hidden || window.HARF_NOSTK) return;
    if (S.welcome || (!S.welcomed && !S.name && !S.games.length)) return;
    const nb = badgeCheck(), total = myStars();
    if (S.lastStars == null) { S.lastStars = total - nb.reduce((n, B) => n + HD.BADGES[B.id], 0); }
    const from = S.lastStars, ups = unlocksBetween(from, total), st0 = petStage(from), st1 = petStage(total), lv0 = HD.level(from), lv1 = HD.level(total);
    S.lastStars = total; save(); accSync();
    if (!nb.length && !ups.length && st1 === st0 && lv1.i === lv0.i) return stickerCheck();
    const a = (S.pet && S.pet.a) || 0, col = COLORS[(S.color || 0) % 12];
    const item = (u) => '<div class="rwi">' + (u.t === 'pet' ? '<span class="av pet md" style="background:' + col + '"><span class="pf">' + petSVG(u.i, 0, st1) + '</span></span>' : a ? '<span class="av pet md" style="background:' + col + '"><span class="pf">' + petSVG(a, u.i, st1) + '</span></span>' : '<span class="av md">🎩</span>') + '<b>' + u.n + '</b><small>' + (u.t === 'pet' ? 'شخصية جديدة' : 'إكسسوار جديد') + '</small></div>';
    SND.win(); confetti(); vib([30, 50, 30]);
    sheet('<div class="rwh">' + myAv('xl', total) + '<h2>مبروك' + (S.name ? ' يا ' + esc(S.name) : '') + '! 🎉</h2>' +
      (st1 > st0 ? '<p class="sub">شخصيتك كبرت وصارت «' + PET_ST[st1].n + '»</p>' : '') + (lv1.i > lv0.i ? '<p class="sub">وصلت إلى المستوى «' + lv1.l + '»</p>' : '') + '</div>' +
      (nb.length ? '<div class="flabel">أوسمة جديدة</div><div class="rwl">' + nb.map((B) => '<div class="rwi bdn"><em>' + B.e + '</em><b>' + B.n + '</b><small>+' + HD.BADGES[B.id] + ' ' + STAR + '</small></div>').join('') + '</div>' : '') +
      (ups.length ? '<div class="flabel">انفتح لك</div><div class="rwl">' + ups.map(item).join('') + '</div>' : '') +
      (ups.length ? '<button class="link-btn primary" id="rwTry">جرّبها الآن</button>' : '') + '<button class="link-btn' + (ups.length ? '' : ' primary') + '" id="rwOk">رائع!</button>', () => {
      $('#rwOk').onclick = closeSheet;
      if ($('#rwTry')) $('#rwTry').onclick = () => { closeSheet(); setTimeout(() => petSheet(), 300); };
    }, () => setTimeout(() => stickerCheck(), 350));
  }

  /* ================= السجل ================= */
  let histTab = 'mine';
  function histCard(h, src, i) {
    const live = !h.paper && !h.solo && h.status && h.status !== 'done';
    const ps = (h.players || []).slice().sort((a, b) => b.score - a.score);
    const win = h.winners && h.winners.length ? h.winners.join(' و ') : '';
    const half = !h.paper && !h.solo && h.status === 'done' && !h.rounds;
    return '<button class="hist" data-src="' + src + '" data-i="' + i + '"><span class="h1"><span class="num">' + (h.paper ? 'ورقة ' + (h.n || '') : h.solo ? 'فردي' : '#' + h.g) + '</span><span class="nm"><span class="kbadge">' + KIND[kindOf(h)].em + '</span>' + esc(h.name || '') + '</span>' +
      (live ? '<span class="tag live">' + statusText(h.status) + '</span>' : h.paper ? '<span class="tag paper">على ورقة</span>' : h.solo ? '<span class="tag solo">' + (KIDS[h.kind] ? 'الصغار' : LV[h.lv] ? LV[h.lv].n : 'فردي') + '</span>' : h.kicked ? '<span class="tag half">خرجت منها</span>' : half ? '<span class="tag half">لم تكتمل</span>' : '') + '</span>' +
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
      html += (ch.length ? '<div class="gl tbl" style="margin-top:12px"><div class="tr th"><span>#</span><span>بطل المجموعة</span><span style="text-align:center">فوز</span><span style="text-align:left">نقاط</span></div>' +
        ch.map((c, i) => '<div class="tr' + (i === 0 && c.wins ? ' lead' : '') + '"><span class="rk">' + (i + 1) + '</span><span class="who">' + av(c.name, c.color, 'sm') + '<b>' + esc(c.name || '') + '</b></span><span class="plus" style="color:var(--fg)">' + c.wins + '</span><span class="tot">' + c.points + '</span></div>').join('') + '</div>' : '') +
        (list.length ? '<div class="hhead"><h2>ألعاب المجموعة</h2><span>' + list.length + ' لعبة</span></div>' + list.map((h, i) => histCard(h, 'g', i)).join('')
          : '<div class="gl empty">تُحفظ هنا ألعاب المجموعة: أي لعبة يلعبها اثنان أو أكثر من أعضائها.</div>');
      $('#histList').innerHTML = html;
      $$('.hist').forEach((b) => (b.onclick = () => openHist(S.sg.slice().sort((a, b) => (b.created || 0) - (a.created || 0))[+b.dataset.i], true)));
    } else {
      const list = S.games.filter((x) => x.kind !== 'badge').sort((a, b) => (b.created || 0) - (a.created || 0));
      html += list.length ? '<div class="hhead"><h2>ألعابك</h2><span>' + list.length + ' لعبة</span></div>' + list.map((h) => histCard(h, 'm', S.games.indexOf(h))).join('')
        : '<div class="gl empty"><div class="tiles"><span class="tile o">ح</span><span class="tile">ر</span><span class="tile">ف</span></div>لم تلعب بعد. كل لعبة تلعبها، فردية أو جماعية، تُحفظ هنا بنتيجتها.</div>';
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
    const head = '<div class="ab-hero"><h2>' + esc(h.name || '') + '</h2><div class="v">' + esc(KIND[kindOf(h)].name) + ' · ' + (h.paper ? 'ورقة ' + h.n : h.solo ? 'فردي' : '#' + h.g) + ' · ' + fmtDate(h.created) + ' ' + fmtTime(h.created) + '</div></div>';
    if (h.solo && KIDS[h.kind]) return kidHist(h, head);
    if (h.solo && (h.kind === 'snake' || h.kind === 'rocket')) {
      const sc = ((h.players || [])[0] || {}).score || 0;
      sheet(head + '<div class="wstat" style="grid-template-columns:repeat(3,1fr)"><span><b>' + sc + '</b><span>نقطة</span></span><span><b>' + (h.wordsN || 0) + '</b><span>كلمات</span></span><span><b>' + (SN_LV[h.lv] ? SN_LV[h.lv].n : '') + '</b><span>المستوى</span></span></div>' +
        ((h.words || []).length ? '<div class="snws" style="margin-bottom:10px">' + h.words.map((w) => '<i>' + esc(w) + '</i>').join('') + '</div>' : '') +
        '<button class="link-btn primary" id="hAgain">' + IC.play + 'العب مرة أخرى</button><button class="link-btn danger" id="hDel">حذفها من السجل</button>', () => {
        $('#hAgain').onclick = () => { closeSheet(); snakeStart(h.lv || 'easy', h.kind); };
        $('#hDel').onclick = () => confirmSheet('حذف اللعبة من سجلك؟', 'ستُحذف من سجلك ومن ملفك.', 'حذف', () => {
          if (S.prof && S.prof.tok) api('/me', { a: 'paperdel', tok: S.prof.tok, pid: h.pid });
          const i = S.games.indexOf(h); if (i >= 0) S.games.splice(i, 1); save(); renderHistory();
        }, true);
      });
      return;
    }
    if (h.solo) {
      sheet(head + podiumHTML(rows) + (h.rl && h.rl.length ? '<div class="gl rgrid" style="padding:4px 10px;margin-top:12px"><table><tr><th>اللاعب</th>' + h.rl.map((r) => '<th class="lt">' + rLabel(h.kind, r.l) + '</th>').join('') + '<th>المجموع</th></tr>' +
        [['me', rows.find((p) => !p.bot)], ['bot', rows.find((p) => p.bot)]].map(([k, p]) => p ? '<tr><td>' + esc(p.name) + '</td>' + h.rl.map((r) => '<td>' + (r[k] || 0) + '</td>').join('') + '<td><b>' + p.score + '</b></td></tr>' : '').join('') + '</table></div>' : '') +
        '<button class="link-btn primary" id="hAgain">' + IC.play + 'العب مرة أخرى</button><button class="link-btn" id="hShare">' + IC.share + 'مشاركة النتيجة</button><button class="link-btn danger" id="hDel">حذفها من السجل</button>', () => {
        $('#hAgain').onclick = () => { closeSheet(); soloStart(h.kind, h.lv || 'mid', (S.soloLast && S.soloLast[h.kind] && S.soloLast[h.kind].rounds) || 10); };
        $('#hShare').onclick = () => shareResult(0, h.name, rows);
        $('#hDel').onclick = () => confirmSheet('حذف اللعبة من سجلك؟', 'ستُحذف من سجلك ومن ملفك.', 'حذف', () => {
          if (S.prof && S.prof.tok) api('/me', { a: 'paperdel', tok: S.prof.tok, pid: h.pid });
          const i = S.games.indexOf(h); if (i >= 0) S.games.splice(i, 1); save(); renderHistory();
        }, true);
      });
      return;
    }
    const live = !h.paper && h.status !== 'done' && !h.kicked;
    sheet(head + (rows.length ? podiumHTML(rows) : '') + '<div id="hDet"></div>' +
      (live ? '<button class="link-btn primary" id="hGo">العودة إلى اللعبة</button>' : '') +
      (rows.length ? '<button class="link-btn" id="hShare">' + IC.share + 'مشاركة النتيجة</button>' : '') +
      (!h.paper && h.host ? '<button class="link-btn" id="hRen">تغيير الاسم</button>' : '') +
      (!live ? '<button class="link-btn" id="hAgain">العب مرة أخرى بالإعدادات نفسها</button>' : '') +
      (h.paper || h.t ? '<button class="link-btn danger" id="hDel">حذفها من السجل</button>' : ''), async () => {
      if ($('#hGo')) $('#hGo').onclick = () => { closeSheet(); if (h.t) enterGame(h.g, h.t, h.me, null, true); else if (h.code) joinLive({ id: h.g, code: h.code }); };
      if ($('#hShare')) $('#hShare').onclick = () => shareResult(h.paper ? 0 : h.g, h.name, rows, h.paper ? (h.letters || '').split('').map((l) => ({ letter: l })) : kindOf(h) === 'harf' ? h.rounds_d : null);
      if ($('#hRen')) $('#hRen').onclick = () => sheet('<h2>اسم اللعبة</h2><input class="tin" id="rnName" maxlength="40" value="' + esc(h.name) + '"><button class="link-btn primary" id="rnGo">حفظ</button>', () => {
        $('#rnGo').onclick = async () => { const n = $('#rnName').value.trim(); if (!n) return; const r = await api('/act', { g: h.g, t: h.t, a: 'rename', name: n }); if (r.error) { toast(errText(r.error)); return; } h.name = n; save(); closeSheet(); renderHistory(); };
      });
      if ($('#hAgain')) $('#hAgain').onclick = () => { closeSheet(); if (h.paper) openPaperSetup(h); else openCreate(h.settings || (kindOf(h) === 'harf' ? S.last : null), kindOf(h)); };
      if ($('#hDel')) $('#hDel').onclick = () => confirmSheet('حذف اللعبة من سجلك؟', 'ستُحذف من سجلك ومن ملفك، وتبقى اللعبة لدى من شاركوك فيها.', 'حذف', () => {
        if (S.prof && S.prof.tok) api('/me', h.paper ? { a: 'paperdel', tok: S.prof.tok, pid: h.pid } : { a: 'hide', tok: S.prof.tok, g: h.g });
        const i = S.games.indexOf(h); if (i >= 0) S.games.splice(i, 1);
        if (S.active && S.active.g === h.g) S.active = null;
        save(); renderHistory();
      }, true);
      if (h.paper) { $('#hDet').innerHTML = h.letters ? '<p style="text-align:center;margin-top:12px">الحروف: <b class="fd">' + h.letters.split('').map(showL).join(' ') + '</b></p>' : ''; return; }
      $('#hDet').innerHTML = '<p class="wait dots">جارٍ جلب التفاصيل</p>';
      const d = await api('/game?g=' + h.g + (h.t ? '&t=' + encodeURIComponent(h.t) : '&ptok=' + encodeURIComponent((S.prof && S.prof.tok) || '')));
      const box = $('#hDet'); if (!box) return;
      if (d.error) { box.innerHTML = '<p class="wait">' + (d.error === 'net' ? 'عرض التفاصيل يتطلب الاتصال بالإنترنت' : 'تعذّر جلب التفاصيل') + '</p>'; return; }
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
              ? pl.map((p) => { const mine = ms.filter((m) => m.player === p.id).sort((a, b) => a.n - b.n); if (!mine.length) return ''; const win = mine.find((m) => m.res === '2222'); return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0"><span>' + esc(p.name) + ': ' + (win ? 'حلّها بـ' + win.n : 'لم يحلّها') + '</span>' + miniHTML(mine.map((m) => ({ p: m.res }))) + '</div>'; }).join('')
              : ms.filter((m) => m.n === 0).map((m) => { const p = pl.find((x) => x.id === m.player) || { name: '؟' }; return '<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0"><span>' + esc(p.name) + ': <b>' + esc(m.txt) + '</b></span><span style="color:var(--dim);font-size:13px">' + secs(m.t) + ' ث · +' + ((r.scores || {})[m.player] || 0) + '</span></div>'; }).join('');
            return '<details class="gl" style="margin-top:10px;padding:10px 14px"><summary style="font-weight:700;cursor:pointer">' + r.round + '. ' + title + '</summary>' + (lines || '<p class="wait" style="margin:6px 0">لم يُجب أحد</p>') + '</details>';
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
    sheet('<h2>إنسان حيوان · على الورق</h2><p>يكتب كل لاعب في ورقته، ويختار التطبيق الحرف ويُشغّل الوقت ويجمع النقاط.</p>' +
      '<label class="flabel" for="ppName">اسم اللعبة</label><input class="tin" id="ppName" maxlength="40" placeholder="مثلاً: كشتة البر">' +
      '<div class="flabel">اللاعبون</div><div class="chips" id="ppPl"></div>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><input class="tin" id="ppAdd" maxlength="20" placeholder="اسم لاعب" enterkeyhint="done"><button class="link-btn" id="ppAddB" style="margin:0;width:auto;padding:0 18px">إضافة</button></div>' +
      '<div class="flabel">عدد الجولات</div><div class="seg wide" id="cgRounds">' + ROUNDS.map((n) => '<button type="button" data-v="' + n + '" class="' + (n === st.rounds ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<div class="flabel">وقت الجولة (ثانية)</div><div class="seg wide" id="cgTime">' + TIMES.map((n) => '<button type="button" data-v="' + n + '" class="' + (n === st.time ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<div class="set" style="margin-top:12px"><div><span class="lbl">الحروف الصعبة<small>ث ذ ض ظ غ</small></span><button type="button" class="switch" role="switch" id="cgHard" aria-checked="' + !!st.hard + '" aria-label="الحروف الصعبة"></button></div></div>' +
      '<div class="err" id="ppErr"></div><button class="link-btn primary" id="ppGo">ابدأ</button>', (root) => {
      const list = names.slice();
      const draw = () => { $('#ppPl').innerHTML = list.map((n, i) => '<button class="chip" data-i="' + i + '">' + esc(n) + ' ✕</button>').join('') || '<span class="sub" style="font-size:13px;color:var(--dim)">أضف اللاعبين</span>'; $$('#ppPl button').forEach((b) => (b.onclick = () => { list.splice(+b.dataset.i, 1); draw(); })); };
      const add = () => { const v = $('#ppAdd').value.trim().slice(0, 20); if (!v) return; if (list.length >= 12) { toast('الحد الأقصى ١٢ لاعباً'); return; } list.push(v); $('#ppAdd').value = ''; draw(); $('#ppAdd').focus(); };
      draw();
      $('#ppAddB').onclick = add;
      $('#ppAdd').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      ['cgRounds', 'cgTime'].forEach((id) => $$('#' + id + ' button', root).forEach((b) => (b.onclick = () => $$('#' + id + ' button', root).forEach((x) => x.classList.toggle('on', x === b)))));
      $('#cgHard').onclick = (e) => { const b = e.currentTarget; b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); };
      $('#ppGo').onclick = () => {
        if ($('#ppAdd').value.trim()) add();
        if (!list.length) { $('#ppErr').textContent = 'أضف لاعباً واحداً على الأقل'; return; }
        S.paperN = (S.paperN || 0) + 1; save();
        P = { pid: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n: S.paperN, name: $('#ppName').value.trim() || 'ورقة ' + S.paperN, created: Date.now(), players: list.map((n, i) => ({ name: n, color: i % COLORS.length, score: 0 })),
          settings: { rounds: +$('#cgRounds .on').dataset.v, time: +$('#cgTime .on').dataset.v, hard: $('#cgHard').getAttribute('aria-checked') === 'true', cats: st.cats },
          round: 0, used: '', letter: '', phase: 'spin', ends: 0, pts: [] };
        closeSheet(); show('paper'); paperNext();
      };
    });
  }
  function pTop(extra) { return '<header class="gtop"><div class="gr"><button class="icb" id="ppBack" aria-label="رجوع">' + IC.back + '</button><div class="gname"><b>' + esc(P.name) + '</b><small>على ورقة</small></div><span class="rchip">' + (P.phase === 'done' ? 'انتهت' : 'الجولة ' + P.round + ' من ' + P.settings.rounds) + '</span></div>' + (extra ? '<div class="gx">' + extra + '</div>' : '') + '</header>'; }
  function pBind() { $('#ppBack').onclick = () => { if (P.phase === 'done') { P = null; show('home'); return; } confirmSheet('الخروج من اللعبة؟', 'تُحفظ النقاط المسجّلة في السجل.', 'خروج', () => { paperSave(); P = null; clearInterval(paperT); show('home'); }); }; }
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
    $('#v-paper').innerHTML = pTop() + '<div class="gl phead"><span class="ptile sm">' + showL(P.letter) + '</span><span class="pm"><b>نقاط الجولة</b><small>فريدة ١٠ · مكررة ٥ · خاطئة أو فارغة صفر</small></span></div>' +
      '<div class="pls">' + P.players.map((p, i) => '<div class="pl">' + av(p.name, p.color) + '<span class="pn"><b>' + esc(p.name) + '</b><small>المجموع ' + p.score + '</small></span><span class="step"><button data-i="' + i + '" data-d="-5" aria-label="ناقص ٥">−</button><output id="po' + i + '">0</output><button data-i="' + i + '" data-d="5" aria-label="زائد ٥">+</button></span></div>').join('') + '</div>' +
      '<div class="stickb"><button class="link-btn primary" id="ppNext">' + (P.round >= P.settings.rounds ? 'النتيجة النهائية' : 'الجولة التالية') + '</button></div>' + (P.round < P.settings.rounds ? '<button class="txt-btn" id="ppEnd" style="display:block;margin:6px auto 0">إنهاء اللعبة هنا</button>' : '');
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
    $('#v-paper').innerHTML = pTop('<div class="win-t">انتهت اللعبة</div><div class="win-n">' + (win.length ? 'الفائز: ' + esc(win.map((w) => w.name).join(' و ')) : 'هل نعيد اللعبة؟') + '</div>') +
      podiumHTML(rows) + '<div class="gl tbl">' + rows.map((p) => '<div class="tr"><span class="rk">' + p.rank + '</span><span class="who">' + av(p.name, p.color, 'sm') + '<b>' + esc(p.name) + '</b></span><span></span><span class="tot">' + p.score + '</span></div>').join('') + '</div>' +
      '<p class="wait">حُفظت في السجل: ورقة ' + P.n + ' · ' + esc(P.name) + '</p><button class="link-btn primary" id="ppShare">' + IC.share + 'مشاركة النتيجة</button><button class="link-btn" id="ppHome">الرئيسية</button>';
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
    const r = await api('/me', { a: 'new', name: S.name, color: myColor() });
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
      const r = await api('/me', { a: 'sync', tok: ptok(), name: S.name, color: myColor(), games: games.map((x) => ({ g: x.g, t: x.t })), paper: pl });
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
    if (r.profile.pin != null) { if (S.pinK && !r.profile.pin) S.pinL = null; S.pinK = r.profile.pin; }
    if (!S.name && r.profile.name) { const pp = petOf(r.profile.color); S.name = r.profile.name; S.color = pp.c; if (pp.a) S.pet = { a: pp.a, h: pp.h }; }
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
    if (!S.prof || !S.prof.code) { toast('لا يوجد اتصال، حاول بعد قليل'); syncMe(); return; }
    sheet('<div class="ab-hero"><span class="bi-big">' + IC.group.replace('viewBox', 'width="34" height="34" viewBox') + '</span><h2>' + (ask ? 'احفظ رمز ملفك' : 'رمز ملفي') + '</h2></div>' +
      '<div class="bigcode ltr" id="cdCode">' + fmtCode(S.prof.code) + '</div>' +
      '<p style="text-align:center">بهذا الرمز تستعيد كل ألعابك وألعاب الورق ومجموعتك إذا غيّرت جوالك أو حذفت التطبيق أو لعبت من جهاز آخر. احفظه في مكان آمن ولا تشاركه مع أحد.</p>' +
      '<div class="row2"><button class="link-btn" id="cdCopy">' + IC.copy + 'نسخ</button><button class="link-btn" id="cdImg">' + IC.share + 'حفظه كصورة</button></div>' +
      '<button class="link-btn primary" id="cdOk">' + (S.prof.saved ? 'تم' : 'حفظته ✓') + '</button>' +
      (!ask ? '<button class="txt-btn" id="cdRestore" style="display:block;margin:8px auto 0">لديّ رمز آخر؟ استرجاع ملفي</button>' : ''), () => {
      $('#cdCopy').onclick = async () => { try { await navigator.clipboard.writeText(S.prof.code); toast('تم نسخ الرمز'); } catch (e) { toast(S.prof.code); } };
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
  /* بطاقة الاسترجاع كصورة: الشخصية والاسم واليوزر ورمز الملف ورمز QR */
  function svgImg(svg, w) {
    return new Promise((res) => {
      if (!svg) return res(null);
      let t = svg; if (!/xmlns=/.test(t)) t = t.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      t = t.replace('<svg', '<svg width="' + w + '" height="' + w + '"');
      const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null);
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t);
    });
  }
  async function codeImage() {
    try {
      const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
      const x = c.getContext('2d');
      try { await document.fonts.load('700 64px "IBM Plex Sans Arabic"'); } catch (e) {}
      const gr = x.createLinearGradient(0, 0, 400, 1350); gr.addColorStop(0, '#16A08F'); gr.addColorStop(0.5, '#0F7A71'); gr.addColorStop(1, '#0A5953');
      x.fillStyle = gr; x.fillRect(0, 0, 1080, 1350);
      x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 4;
      [[90, 120, 120, -0.2], [920, 170, 90, 0.18], [120, 1120, 100, 0.25], [930, 1080, 130, -0.12]].forEach(([a, b, w, r]) => { x.save(); x.translate(a, b); x.rotate(r); x.beginPath(); x.roundRect(-w / 2, -w / 2, w, w, w * 0.26); x.stroke(); x.restore(); });
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillStyle = 'rgba(255,255,255,.92)';
      x.font = '700 46px "IBM Plex Sans Arabic",sans-serif'; x.fillText('بطاقة الاسترجاع · حرف', 540, 100);
      // الشخصية
      const col = COLORS[(S.color || 0) % 12] || COLORS[0], a = (S.pet && S.pet.a) || 0;
      x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.arc(540, 312, 136, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(540, 300, 140, 0, 7); x.fill();
      x.fillStyle = col; x.beginPath(); x.arc(540, 300, 128, 0, 7); x.fill();
      if (a) { const im = await svgImg(petSVG(a, (S.pet && S.pet.h) || 0, petStage(myStars())), 256); if (im) { x.save(); x.beginPath(); x.arc(540, 300, 128, 0, 7); x.clip(); x.drawImage(im, 412, 172, 256, 256); x.restore(); } }
      else { x.fillStyle = ink(S.color || 0); x.font = '800 130px "Baloo Bhaijaan 2","IBM Plex Sans Arabic",sans-serif'; x.fillText(Array.from(S.name || '؟')[0], 540, 316); }
      x.fillStyle = '#fff'; x.font = '700 70px "IBM Plex Sans Arabic",sans-serif'; x.fillText(S.name || '', 540, 510);
      if (S.prof.handle) { x.font = '700 40px -apple-system,"SF Pro Rounded",system-ui,sans-serif'; x.direction = 'ltr'; const w = x.measureText(S.prof.handle).width + 70; x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.roundRect(540 - w / 2, 560, w, 66, 33); x.fill(); x.fillStyle = '#fff'; x.fillText(S.prof.handle, 540, 595); x.direction = 'rtl'; }
      // اللوحة: رمز QR ورمز الملف
      x.fillStyle = '#FFF8EE'; x.beginPath(); x.roundRect(110, 670, 860, 380, 48); x.fill();
      const q = await svgImg(qrSVG(SITE + '#r=' + S.prof.code), 300);
      if (q) x.drawImage(q, 620, 710, 300, 300);
      x.fillStyle = '#0B5F58'; x.font = '600 38px "IBM Plex Sans Arabic",sans-serif'; x.fillText('رمز الملف', 360, 800);
      x.direction = 'ltr'; x.font = '800 80px -apple-system,"SF Pro Rounded",system-ui,sans-serif'; x.fillText(fmtCode(S.prof.code), 355, 888); x.direction = 'rtl';
      x.fillStyle = 'rgba(11,95,88,.75)'; x.font = '500 30px "IBM Plex Sans Arabic",sans-serif'; x.fillText('امسح الرمز بكاميرا الجوال', 360, 975);
      x.fillStyle = 'rgba(255,255,255,.95)'; x.font = '500 38px "IBM Plex Sans Arabic",sans-serif';
      x.fillText('تعيد حسابك وكل ألعابك ونجومك على أي جهاز', 540, 1110); x.fillText('احتفظ بها ولا تشاركها مع أحد', 540, 1165);
      x.fillStyle = '#F26B1D'; x.beginPath(); x.roundRect(390, 1215, 300, 70, 35); x.fill();
      x.fillStyle = '#fff'; x.direction = 'ltr'; x.font = '700 36px "IBM Plex Sans Arabic",sans-serif'; x.fillText('WAMD ARC', 540, 1251);
      x.fillStyle = 'rgba(255,255,255,.85)'; x.font = '400 28px Montserrat,system-ui,sans-serif'; x.fillText('harf.wamdarc.com', 540, 1315);
      const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
      const file = new File([blob], 'harf-card-' + (S.prof.handle || S.prof.code) + '.png', { type: 'image/png' });
      if (window.HARF_TEST) window.HARF_TEST.card = c.toDataURL('image/png');
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = file.name; document.body.appendChild(l); l.click(); setTimeout(() => { URL.revokeObjectURL(l.href); l.remove(); }, 1500);
    } catch (e) { toast('تعذّر إنشاء الصورة، انسخ الرمز'); }
  }
  function restoreSheet(code, browser) {
    sheet('<h2>' + (browser ? 'اربط ألعابك بالتطبيق' : 'استرجاع ملفي') + '</h2>' +
      '<p>' + (browser ? 'أنت تلعب من المتصفح، وألعابك هنا محفوظة بشكل منفصل. افتح تطبيق حرف ← الإعدادات ← «رمز ملفي»، واكتب الرمز هنا لتُجمع كل ألعابك في ملف واحد.' : 'اكتب رمز ملفك (٨ أرقام) لتستعيد كل ألعابك ومجموعتك، وتُضاف إليها الألعاب الموجودة على هذا الجهاز.') + '</p>' +
      '<input class="tin codein" id="rsCode" inputmode="numeric" maxlength="9" placeholder="--------" value="' + esc(code || '') + '">' +
      '<div class="err" id="rsErr"></div><button class="link-btn primary" id="rsGo">' + (browser ? 'ربط' : 'استرجاع') + '</button>', () => {
      const inp = $('#rsCode');
      inp.addEventListener('input', () => { const v = inp.value.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').slice(0, 8); if (inp.value !== v) inp.value = v; $('#rsErr').textContent = ''; });
      setTimeout(() => inp.focus(), 250);
      $('#rsGo').onclick = async (e) => {
        const c = inp.value.replace(/\D/g, '');
        if (c.length !== 8) { $('#rsErr').textContent = 'الرمز من ٨ أرقام'; return; }
        if (S.prof && c === S.prof.code) { $('#rsErr').textContent = 'هذا رمز ملفك الحالي'; return; }
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'لحظة…';
        const r = await restoreCode(c);
        btn.disabled = false; btn.textContent = browser ? 'ربط' : 'استرجاع';
        if (r.error) { $('#rsErr').textContent = r.error === 'isgroup' ? 'هذا رمز مجموعة، أدخله من «مجموعة اللعب»' : r.error === 'nocode' ? 'لا يوجد ملف بهذا الرمز، تحقّق منه' : errText(r.error); return; }
        closeSheet(); SND.pop();
        toast('تمت استعادة ملفك: ' + S.games.length + ' لعبة' + (S.grp ? ' · مجموعة ' + S.grp.name : ''));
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
  /* نسخة احتياطية: ملف يحتوي سجلك كاملاً ورمز ملفك */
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
    return { app: 'harf', v: VERSION, date: d.toISOString(), prof: S.prof ? { code: S.prof.code } : null, name: S.name, color: S.color, pet: S.pet || null, wd: S.wd ? Object.assign({}, S.wd, { synced: undefined }) : null, games: S.games.map((x) => { const y = Object.assign({}, x); delete y.synced; return y; }) };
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
    if (!S.name && b.name) { const pp = petOf(b.color); S.name = b.name; S.color = pp.c; if (b.pet) S.pet = b.pet; else if (pp.a) S.pet = { a: pp.a, h: pp.h }; }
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
      let b; try { b = JSON.parse(await f.text()); } catch (e) { toast('هذا الملف ليس نسخة من حرف'); return; }
      if (!b || b.app !== 'harf' || !Array.isArray(b.games)) { toast('هذا الملف ليس نسخة من حرف'); return; }
      const added = await mergeBackup(b, true);
      await syncMe();
      toast(added ? 'تمت استعادة ' + added + ' لعبة من النسخة' : 'كل ألعاب النسخة موجودة لديك');
      renderSettings();
    };
    inp.click();
  }

  /* ================= نقاطي: النجوم ⭐ والصدارة ورمز اللاعب =================
     النجوم تُحتسب بنفس القواعد في data.js (التطبيق والسيرفر):
     الجماعية حسب ترتيبك، لحالك حسب النتيجة والمستوى، وكلمة اليوم حسب المحاولات. */
  const RANKN = ['الأول', 'الثاني', 'الثالث'];
  const STAR = '⭐';
  const handle = () => (S.prof && S.prof.handle) || '';
  function myEntries() {
    const out = [];
    for (const h of S.games) {
      if (h.paper) continue;
      if (h.solo && h.kind === 'badge') { if (HD.BADGES[h.b]) out.push({ type: 'badge', h, kind: 'badge', b: h.b, t: h.finished || h.created || 0, stars: HD.BADGES[h.b] }); continue; }
      if (h.solo && KIDS[h.kind]) {
        out.push({ type: 'kid', h, kind: h.kind, t: h.finished || h.created || 0, stars: HD.kidStars(h.kind, h.done, h.miss), done: h.done || 0, miss: h.miss || 0 });
        continue;
      }
      if (h.solo && (h.kind === 'snake' || h.kind === 'rocket')) {
        out.push({ type: 'snake', h, kind: h.kind, t: h.finished || h.created || 0, stars: HD.snakeStars(h.wordsN), score: ((h.players || [])[0] || {}).score || 0, words: h.wordsN || 0 });
        continue;
      }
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
        '<div class="lvbar"><i style="width:' + pct + '%"></i></div><small>' + (L.next ? 'تبقّت ' + (L.to - total) + ' نجمة للوصول إلى مستوى «' + showL(L.next) + '»' : 'وصلت إلى المستوى الأخير «ي» 👑') + '</small></div></div>' +
      (S.pinK ? '' : '<button class="pinban" id="ptPin"><em style="font-style:normal;font-size:22px">🔒</em><b>احمِ حسابك برمز سري، وارجع له بيوزرك من أي جهاز</b><span class="lvbtn">اضبطه</span></button>') +
      '<button class="gl petc" id="ptPet">' + myAv('lg', total) + '<span class="w"><b>' + (S.pet && S.pet.a ? esc(PETS[S.pet.a].n) + ' · «' + PET_ST[petStage(total)].n + '»' : 'اختر شخصيتك') + '</b><small>' + (PET_ST[petStage(total) + 1] ? 'تبقّت ' + (PET_ST[petStage(total) + 1].at - total) + ' نجمة ليكبر ويصبح «' + PET_ST[petStage(total) + 1].n + '»' : 'وصلت شخصيتك إلى أعلى مرحلة 👑') + '</small></span><span class="lvbtn">تغيير</span></button>' +
      albumHTML(album()) + badgesHTML() +
      '<div class="gl idc"><span class="k"><small>رمز اللاعب</small><span class="hid" id="ptHandle">' + (handle() || '…') + '</span></span>' +
        '<button class="icb2" id="ptCopy" aria-label="نسخ الرمز"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg></button>' +
        '<button class="icb2" id="ptShare" aria-label="مشاركة الرمز">' + IC.share + '</button></div>' +
      '<div class="gl brd"><div class="brh"><h2>الصدارة</h2><span class="seg" id="bdSeg"><button data-v="week" class="' + (bdScope === 'week' ? 'on' : '') + '">آخر ٧ أيام</button><button data-v="all" class="' + (bdScope === 'all' ? 'on' : '') + '">الكل</button></span></div>' +
        '<div id="ptBoard"></div><button class="link-btn" id="ptAdd">' + IC.group + 'إضافة لاعب برمزه</button></div>' +
      '<button class="link-btn" id="ptRules">كيف أجمع النجوم؟</button>' +
      '<div class="sech"><span>ألعابي ونجومي</span>' + (E.length > 15 ? '<button id="peMore">' + (peAll ? 'أقل' : 'الكل (' + E.length + ')') + '</button>' : '') + '</div>' +
      (list.length ? list.map((e, i) => peRow(e, i)).join('') : '<div class="gl empty" style="margin-top:8px">لم تجمع نجوماً بعد. العب أي لعبة فردية أو جماعية لتظهر هنا.</div>');
    $('#ptPet').onclick = () => petSheet();
    if ($('#ptPin')) $('#ptPin').onclick = () => pinSetSheet();
    bindAlbum(album());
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
    if (e.type === 'badge') {
      const B = BADGE.find((x) => x.id === e.b) || { n: '', d: '' }; title = 'وسام «' + B.n + '» ' + (B.e || ''); sub = B.d + ' · ' + fmtDate(e.t); tag = '';
    } else if (e.type === 'kid') {
      title = K.name; sub = (e.kind === 'trace' ? 'رسم ' + e.done + ' حروف' : 'أكمل ' + e.done + ' · أخطاء ' + e.miss) + ' · ' + (KID_LV[e.h.lv] ? KID_LV[e.h.lv].n : '') + ' · ' + fmtDate(e.t); tag = '';
    } else if (e.type === 'snake') {
      title = K.name; sub = e.score + ' نقطة · ' + e.words + ' كلمات · ' + (SN_LV[e.h.lv] ? SN_LV[e.h.lv].n : '') + ' · ' + fmtDate(e.t); tag = '';
    } else if (e.type === 'daily') {
      title = 'كلمة اليوم'; sub = (e.tries ? 'حللتها بـ' + plural(e.tries, 'محاولة واحدة', 'محاولتين', 'محاولات', 'محاولة') : 'لم تحلّها') + ' · ' + fmtDate(e.t); tag = '';
    } else if (e.type === 'solo') {
      title = K.name + ' ضد حرّوف'; sub = (e.res === 'win' ? 'فزت' : e.res === 'tie' ? 'تعادل' : 'خسرت') + ' · أنت ' + e.score + ' وحرّوف ' + e.other + ' · ' + (LV[e.h.lv] ? LV[e.h.lv].n : '') + ' · ' + fmtDate(e.t); tag = e.res === 'win' ? 'فزت' : '';
    } else {
      const w = e.with.map((p) => p.name);
      title = e.h.name || K.name; sub = (w.length ? 'مع ' + w.slice(0, 3).join('، ') + (w.length > 3 ? ' +' + (w.length - 3) : '') : 'وحدك') + ' · ' + fmtDate(e.t);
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
    if (!B.length) { el.innerHTML = '<div class="brempty">' + (navigator.onLine ? 'لحظة…' : 'عرض الصدارة يتطلب الاتصال بالإنترنت') + '</div>'; return; }
    const key = bdScope === 'week' ? 'week' : 'stars';
    const rows = B.slice().sort((a, b) => b[key] - a[key] || (b.me ? 1 : 0) - (a.me ? 1 : 0));
    let rank = 0, prev = null;
    el.innerHTML = rows.map((r, i) => {
      if (r[key] !== prev) { rank = i + 1; prev = r[key]; }
      const md = r[key] && rank <= 3 ? MEDAL[rank - 1] : rank;
      const rel = r.me ? '' : r.rel === 'group' ? 'المجموعة' : r.rel === 'friend' ? 'أضفته' : '';
      return '<button class="br' + (r.me ? ' me' : '') + '" data-id="' + r.id + '"><span class="rk' + (typeof md === 'string' ? ' m' : '') + '">' + md + '</span>' + av(r.name, r.color, 'sm') +
        '<span class="nm"><b>' + esc(r.me ? 'أنت' : r.name) + (rel ? '<span class="rel">' + rel + '</span>' : '') + '</b><small><span class="hid" style="font-size:11.5px;font-weight:600;color:var(--faint)">' + esc(r.handle) + '</span></small></span>' +
        '<span class="ss"><span class="ltr">' + r[key] + '</span><i>' + STAR + '</i></span></button>';
    }).join('') + (rows.length < 2 ? '<div class="brempty">العب مع أحد أو أضفه برمزه ليظهر هنا معك.</div>' : '');
    $$('.br', el).forEach((b) => (b.onclick = () => personSheet(rows.find((r) => r.id === +b.dataset.id))));
  }
  function personSheet(r) {
    if (!r) return;
    if (r.me) { shareHandle(); return; }
    const L = HD.level(r.stars);
    sheet('<div class="ab-hero">' + av(r.name, r.color, 'lg') + '<h2>' + esc(r.name) + '</h2><div class="v"><span class="hid" style="font-size:15px">' + esc(r.handle) + '</span></div></div>' +
      '<div class="wstat" style="grid-template-columns:repeat(3,1fr)"><span><b>' + r.stars + '</b><span>نجمة</span></span><span><b>' + r.week + '</b><span>آخر ٧ أيام</span></span><span><b>' + showL(L.l) + '</b><span>المستوى ' + L.i + '</span></span></div>' +
      (r.friend ? '<button class="link-btn danger" id="pfDel">إزالته من الصدارة</button>' : '') + '<button class="link-btn" id="pfOk">تم</button>', () => {
      $('#pfOk').onclick = closeSheet;
      if ($('#pfDel')) $('#pfDel').onclick = async () => { const x = await api('/me', { a: 'unfriend', tok: ptok(), id: r.id }); closeSheet(); if (!x.error) applyBoard(x); };
    });
  }
  function addFriendSheet(pre) {
    sheet('<h2>إضافة لاعب برمزه</h2><p>اكتب رمز اللاعب الظاهر في «نقاطي» لديه، وسيظهر كلٌّ منكما في صدارة الآخر.</p>' +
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
        if (r.error) { $('#afErr').textContent = { nohandle: 'لا يوجد لاعب بهذا الرمز', selfhandle: 'هذا رمزك أنت 😄', handle: 'الرمز مثل HARF-AC-2641' }[r.error] || errText(r.error); return; }
        applyBoard(r); closeSheet(); SND.ding();
        const p = (r.board || []).find((x) => x.id === r.added); toast(p ? 'أُضيف ' + p.name + ' إلى صدارتك' : 'تمت الإضافة');
      };
      if (!pre) setTimeout(() => inp.focus(), 250);
    });
  }
  function rulesSheet() {
    sheet('<h2>كيف أجمع النجوم؟ ' + STAR + '</h2>' +
      '<div class="flabel">جماعي</div><ul class="rules"><li>الأول<b>10 ' + STAR + '</b></li><li>الثاني<b>6 ' + STAR + '</b></li><li>الثالث<b>4 ' + STAR + '</b></li><li>البقية، أو إذا لعبتها وحدك<b>2 ' + STAR + '</b></li></ul>' +
      '<div class="flabel">فردي ضد حرّوف</div><ul class="rules"><li>فزت على السهل / المتوسط / الصعب<b>3 / 5 / 8 ' + STAR + '</b></li><li>تعادل<b>2 ' + STAR + '</b></li><li>خسرت<b>1 ' + STAR + '</b></li></ul>' +
      '<div class="flabel">كلمة اليوم</div><ul class="rules"><li>حللتها بمحاولة واحدة<b>6 ' + STAR + '</b></li><li>وكل محاولة إضافية تُنقص نجمة</li></ul>' +
      '<div class="flabel">ثعبان الحروف وصاروخ الحروف</div><ul class="rules"><li>كل كلمة تكملها<b>1 ' + STAR + '</b></li><li>الحد الأعلى في الجولة<b>10 ' + STAR + '</b></li></ul>' +
      '<div class="flabel">ركن الصغار</div><ul class="rules"><li>جولة بلا أخطاء تقريباً<b>5 ' + STAR + '</b></li><li>وكلما زادت الأخطاء قلّت النجوم، وأقلها<b>2 ' + STAR + '</b></li><li>ارسم الحرف: كل حرف ترسمه<b>1 ' + STAR + '</b></li></ul>' +
      '<p>وكل لعبة تنهيها تعطيك ملصقاً في «ألبوم الملصقات»، والأوسمة تعطيك نجوماً إضافية، وشخصيتك تكبر وتفتح شخصيات نادرة وإكسسوارات جديدة كلما جمعت نجوماً.</p>' +
      '<p>كل ' + HD.STEP + ' نجمة مستوى جديد، والمستويات بالحروف من «أ» إلى «ي».</p><button class="link-btn primary" id="ruOk">تم</button>', () => { $('#ruOk').onclick = closeSheet; });
  }
  async function copyHandle() {
    if (!handle()) { toast('سيظهر الرمز بعد ثوانٍ'); loadBoard(); return; }
    try { await navigator.clipboard.writeText(handle()); toast('تم نسخ الرمز ' + handle()); } catch (e) { toast(handle()); }
  }
  async function shareHandle() {
    if (!handle()) { toast('سيظهر الرمز بعد ثوانٍ'); loadBoard(); return; }
    const text = 'أضفني في تطبيق حرف 🔤 رمزي: ' + handle() + '\n' + SITE + '#u=' + handle();
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('تم نسخ الرمز والرابط'); } catch (e) { toast(handle()); }
  }
  /* النجوم المكتسبة من لعبة (تظهر في شاشة النهاية) */
  function earnedLine(n) { return n ? '<span class="earn">' + starsTxt(n) + ' ' + STAR + '</span>' : ''; }

  /* ================= Google Drive: نسخة تلقائية في درايفك =================
     صلاحية drive.file فقط: لا يصل حرف إلا إلى الملفات التي أنشأها في مجلد «حرف HARF».
     الدخول بتحويل الصفحة نفسها إلى Google ثم الرجوع (أضمن طريقة على الآيفون من الشاشة الرئيسية). */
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
    if (!navigator.onLine) { if (manual) toast('لا يوجد اتصال'); return; }
    if (!gdToken()) { if (manual) gdAuth(false); return; }
    gdSyncing = true; clearTimeout(gdTimer); renderDrive();
    const dirtyAt = gdDirty();
    let added = 0;
    try {
      if (manual) toast('جارٍ الحفظ في Google Drive…', 60000);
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
      if (added) { toast('تمت استعادة ' + added + ' لعبة من Google Drive'); syncMe(); }
      else if (manual) toast('تم الحفظ في Google Drive ✓');
    } catch (e) {
      if (e.auth) { gdNeedTap = true; if (manual) gdAuth(false); }
      else toast('تعذّر الحفظ في Google Drive، وستُعاد المحاولة لاحقاً', 4000);
    } finally {
      gdSyncing = false; renderDrive();
    }
  }
  async function gdAccount() {
    try { const r = await gdJSON(GD.API + '/about?fields=user(emailAddress,displayName)'); if (r.user) { S.drive.email = r.user.emailAddress || ''; save(); renderDrive(); } } catch (e) {}
  }
  const DRIVE_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 3.5h7.6l5.7 9.9h-7.6z" fill="#FFBA00"/><path d="M8.2 3.5 2.5 13.4 6.3 20l5.7-9.9z" fill="#00AC47"/><path d="M6.3 20h11.4l3.8-6.6H10.1z" fill="#2684FC"/></svg>';
  function gdAgo(ts) { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'الآن' : m < 60 ? 'قبل ' + m + ' دقيقة' : m < 1440 ? 'قبل ' + Math.round(m / 60) + ' ساعة' : fmtDate(ts); }
  function renderDrive() {
    const set = $('#bakSet'); if (!set) return;
    $$('.gdrow', set).forEach((x) => x.remove());
    const note = $('#gdNote');
    if (!gdReady()) { note.hidden = true; return; }
    const on = gdOn(), tk = gdToken(), pend = (gdDirty() && !tk) || gdNeedTap;
    let h;
    if (!on) h = '<button class="gdrow" id="gdConnect"><span class="lbl">' + DRIVE_ICON + '<span>نسخة تلقائية في Google Drive</span></span><span class="val">' + IC.chev + '</span></button>';
    else h = '<div class="gdrow"><span class="lbl">' + DRIVE_ICON + '<span>' + esc(S.drive.email || 'Google Drive') + '<small class="' + (pend ? 'warn' : '') + '">' + (gdSyncing ? 'جارٍ الحفظ…' : pend ? 'توجد تغييرات بانتظار الحفظ، اضغط «احفظ الآن»' : S.drive.lastSync ? 'آخر حفظ ' + gdAgo(S.drive.lastSync) : 'لم يُحفظ بعد') + '</small></span></span></div>' +
      '<button class="gdrow" id="gdNow"' + (gdSyncing ? ' disabled' : '') + '><span class="lbl">احفظ الآن</span><span class="val">' + IC.chev + '</span></button>' +
      '<button class="gdrow" id="gdOff"><span class="lbl" style="color:var(--bad)">إلغاء ربط Google Drive</span></button>';
    set.insertAdjacentHTML('afterbegin', h);
    note.hidden = false;
    note.textContent = on ? 'بعد كل لعبة تُحفظ نسختك في مجلد «حرف HARF» في Google Drive، وتُستعاد تلقائياً إذا ربطت الحساب نفسه على جهاز آخر.' : 'اربط حسابك في Google ليحفظ حرف نسختك تلقائياً، وتستعيدها على أي جهاز (آيفون أو أندرويد).';
    if ($('#gdConnect')) $('#gdConnect').onclick = () => {
      if (!navigator.onLine) { toast('لا يوجد اتصال'); return; }
      sheet('<div class="gd-hero">' + DRIVE_ICON.replace('width="22" height="22"', 'width="64" height="64"') + '<h2>نسخة تلقائية في Google Drive</h2><p>ستنتقل إلى Google لاختيار حسابك والموافقة، ثم تعود إلى التطبيق.</p></div>' +
        '<ul class="ghow"><li><b>📁</b><span>مجلد «حرف HARF» في Google Drive يحتوي نسختك، ويُحدَّث تلقائياً بعد كل لعبة.</span></li><li><b>🔒</b><span>لا يصل حرف إلا إلى الملفات التي ينشئها، ولا يمكنه الاطلاع على بقية ملفاتك.</span></li><li><b>📱</b><span>على جهاز جديد: اربط الحساب نفسه لتستعيد ألعابك ونجومك.</span></li></ul>' +
        '<button class="link-btn primary" id="gdGo">المتابعة مع Google</button><button class="link-btn" id="gdNo">إلغاء</button>', () => {
        $('#gdGo').onclick = () => { S.drive = { on: false, pending: true }; save(); gdAuth(false); };
        $('#gdNo').onclick = closeSheet;
      });
    };
    if ($('#gdNow')) $('#gdNow').onclick = () => gdSync(true);
    if ($('#gdOff')) $('#gdOff').onclick = () => confirmSheet('إلغاء ربط Google Drive؟', 'ستبقى النسخة الموجودة في Google Drive، لكنها لن تُحدَّث بعد الآن.', 'إلغاء الربط', () => {
      const tk = gdToken();
      if (tk) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(tk), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(() => {});
      try { localStorage.removeItem(GD.TK); localStorage.removeItem(GD.DIRTY); } catch (e) {}
      S.drive = { on: false }; save(); renderDrive(); toast('تم إلغاء ربط Google Drive');
    }, true);
  }
  function gdBoot() {
    if (gdReturn) {
      if (gdReturn.ok) {
        const first = !gdOn();
        S.drive = Object.assign({}, S.drive, { on: true }); delete S.drive.pending; save();
        if (first) { toast('تم ربط Google Drive ✓', 3000); show('settings'); }
        gdAccount(); gdSync(first, first);
      } else if (gdReturn.silent) gdNeedTap = true;
      else {
        if (S.drive && S.drive.pending) { S.drive = { on: false }; save(); }
        toast(gdReturn.error === 'access_denied' ? 'لم يتم ربط Google Drive' : gdReturn.error === 'scope' ? 'يجب السماح بصلاحية «الملفات التي ينشئها حرف» لكي يعمل الربط' : 'تعذّر ربط Google Drive، حاول مرة أخرى', 5000);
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

  /* ================= مجموعة اللعب ================= */
  function renderGroupBox() {
    const box = $('#groupBox'); if (!box) return;
    const g = S.grp;
    if (!g) {
      box.innerHTML = '<button class="big-btn" id="btnGroup"><span class="bi" style="background:linear-gradient(135deg,#9D7BEA,#6A45C9)">' + IC.group + '</span><span><b>مجموعة اللعب</b><small>مجموعة لعائلتك: سجل مشترك وألعاب تظهر لهم دون رمز</small></span>' + IC.chev + '</button>';
    } else {
      const live = (S.live || []).filter((l) => !(hist(l.id) && hist(l.id).kicked));
      box.innerHTML = '<div class="gl grp"><button class="grp-h" id="btnGroup"><span class="bi" style="background:linear-gradient(135deg,#9D7BEA,#6A45C9)">' + IC.group + '</span><span class="gn"><b>' + esc(g.name) + '</b><small>' + g.members.length + ' أعضاء' + (g.members.filter((m) => m.on && !m.me).length ? ' · ' + g.members.filter((m) => m.on && !m.me).length + ' متصل الآن' : '') + '</small></span><span class="avs">' + g.members.slice(0, 5).map((m) => av(m.name || '؟', m.color || 0, 'sm')).join('') + '</span></button>' +
        live.map((l) => '<div class="live"><span class="dotlive" aria-hidden="true"></span><span class="lv"><b>' + KIND[kindOf(l)].em + ' ' + esc(l.name) + '</b><small><bdi>#' + l.id + '</bdi> · ' + esc(KIND[kindOf(l)].name) + ' · ' + esc(l.host || '') + ' · ' + l.players + ' لاعب</small></span><button class="lvbtn" data-g="' + l.id + '">' + (l.mine ? 'عودة' : 'انضمام') + '</button></div>').join('') + '</div>';
      $$('.lvbtn').forEach((b) => (b.onclick = () => joinLive((S.live || []).find((l) => l.id === +b.dataset.g))));
    }
    $('#btnGroup').onclick = () => openGroup();
  }
  async function joinLive(l) {
    if (!l) return;
    const h = hist(l.id);
    if (h && h.t) { enterGame(h.g, h.t, h.me, null, true); return; }
    if (!S.name) { openJoin(l.code); return; }
    const r = await api('/join', { code: l.code, player: { name: S.name, color: myColor() }, ptok: ptok() });
    if (r.error) { toast(errText(r.error)); return; }
    SND.pop(); G.linked = true;
    enterGame(r.g, r.t, r.me, r.state);
  }
  function openGroup(code) {
    const g = S.grp;
    if (!g) {
      sheet('<h2>مجموعة اللعب</h2><p>مجموعة لعائلتك أو أصدقائك: تُحفظ كل ألعابكم في سجل مشترك، وأي لعبة يبدؤها أحدكم تظهر للبقية دون رمز.</p>' +
        '<div class="flabel">مجموعة جديدة</div><input class="tin" id="grName" maxlength="30" placeholder="مثلاً: عائلة باسل"><button class="link-btn primary" id="grNew">إنشاء المجموعة</button>' +
        '<div class="or"><span>أو</span></div>' +
        '<div class="flabel">الانضمام إلى مجموعة</div><input class="tin codein" id="grCode" inputmode="numeric" maxlength="9" placeholder="--------" value="' + esc(code || '') + '">' +
        '<div id="grInfo" style="text-align:center;font-weight:700;margin-top:8px;min-height:24px"></div><div class="err" id="grErr"></div><button class="link-btn" id="grJoin">انضمام</button>', () => {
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
          $('#grInfo').innerHTML = r.error ? '<span style="color:var(--bad)">' + (r.error === 'isprofile' ? 'هذا رمز ملف وليس رمز مجموعة' : r.error === 'nogroup' ? 'لا توجد مجموعة بهذا الرمز' : esc(errText(r.error))) + '</span>' : '<span style="color:var(--good)">✓ ' + esc(r.name) + ' · ' + r.members + ' أفراد</span>';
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
          const c = inp.value.replace(/\D/g, ''); if (c.length !== 8) { $('#grErr').textContent = 'رمز المجموعة من ٨ أرقام'; return; }
          const btn = e.currentTarget; btn.disabled = true; await ensureProfile();
          const r = await api('/group', { tok: ptok(), a: 'join', code: c });
          btn.disabled = false;
          if (r.error) { $('#grErr').textContent = r.error === 'isprofile' ? 'هذا رمز ملف، أدخله من «استرجاع ملفي»' : r.error === 'nogroup' ? 'لا توجد مجموعة بهذا الرمز' : errText(r.error); return; }
          applyMe(r); closeSheet(); SND.win(); toast('انضممت إلى مجموعة «' + r.group.name + '»');
        };
      });
      return;
    }
    const link = SITE + '#q=' + g.code;
    sheet('<div class="ab-hero"><span class="bi-big" style="background:linear-gradient(135deg,#9D7BEA,#6A45C9)">' + IC.group.replace('viewBox', 'width="34" height="34" viewBox') + '</span><h2>' + esc(g.name) + '</h2><div class="v">' + g.members.length + ' أعضاء' + (g.owner ? ' · أنت مالك المجموعة' : '') + '</div></div>' +
      '<div class="gl codebox" style="box-shadow:none"><div class="cl"><small>رمز الدعوة</small><div class="code" style="font-size:27px;letter-spacing:.04em;white-space:nowrap">' + fmtCode(g.code) + '</div><small>يُدخله كل عضو مرة واحدة من جهازه</small><div class="cbtns"><button id="gqCopy">نسخ</button><button id="gqShare">مشاركة</button></div></div><div class="qr" role="img" aria-label="رمز QR للمجموعة">' + qrSVG(link) + '</div></div>' +
      '<div class="flabel">الأعضاء</div><div class="pls">' + g.members.map((m) => '<button class="pl" data-m="' + m.id + '">' + av(m.name || '؟', m.color || 0, '', m.on) + '<span class="pn"><b>' + esc(m.name || 'دون اسم') + (m.me ? ' (أنت)' : '') + '</b><small>' + (m.on ? 'متصل الآن' : 'غير متصل') + '</small></span>' + (m.owner ? '<span class="pill host">مالك المجموعة</span>' : '') + '</button>').join('') + '</div>' +
      (g.owner ? '<div class="row2"><button class="link-btn" id="gqRen">تغيير الاسم</button><button class="link-btn" id="gqNew">رمز دعوة جديد</button></div>' : '') +
      '<button class="link-btn danger" id="gqLeave">مغادرة المجموعة</button>', () => {
      $('#gqCopy').onclick = async () => { try { await navigator.clipboard.writeText(g.code); toast('نسخ رمز المجموعة'); } catch (e) { toast(g.code); } };
      $('#gqShare').onclick = async () => {
        const text = 'انضم إلى مجموعة «' + g.name + '» على تطبيق حرف 🔤\nرمز المجموعة: ' + fmtCode(g.code) + '\n' + link;
        if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
        try { await navigator.clipboard.writeText(text); toast('تم نسخ الرابط والرمز'); } catch (e) { toast(link); }
      };
      if (g.owner) {
        $$('.pl[data-m]').forEach((b) => { const m = g.members.find((x) => x.id === +b.dataset.m); if (m && !m.me) b.onclick = () => confirmSheet('إخراج ' + (m.name || 'هذا العضو') + ' من المجموعة؟', 'يمكنه العودة إذا كان لديه رمز الدعوة. غيّر الرمز إذا لم ترغب في عودته.', 'إخراج', async () => { const r = await api('/group', { tok: ptok(), a: 'kick', prof: m.id }); if (!r.error) applyMe(r); openGroup(); }, true); });
        $('#gqRen').onclick = () => sheet('<h2>اسم المجموعة</h2><input class="tin" id="gqName" maxlength="30" value="' + esc(g.name) + '"><button class="link-btn primary" id="gqSave">حفظ</button>', () => {
          $('#gqSave').onclick = async () => { const n = $('#gqName').value.trim(); if (!n) return; const r = await api('/group', { tok: ptok(), a: 'rename', name: n }); if (!r.error) applyMe(r); openGroup(); };
        });
        $('#gqNew').onclick = () => confirmSheet('رمز دعوة جديد؟', 'سيتوقف الرمز القديم، ويبقى الأعضاء الحاليون في المجموعة.', 'تغيير الرمز', async () => { const r = await api('/group', { tok: ptok(), a: 'newcode' }); if (!r.error) applyMe(r); openGroup(); });
      }
      $('#gqLeave').onclick = () => confirmSheet('مغادرة «' + g.name + '»؟', 'تبقى ألعابك في سجلك، ويمكنك العودة برمز الدعوة.', 'مغادرة', async () => { const r = await api('/group', { tok: ptok(), a: 'leave' }); if (!r.error) applyMe(r); else toast(errText(r.error)); histTab = 'mine'; }, true);
    });
  }
  /* ألعاب المجموعة الشغالة: الرئيسية تسأل كل ٨ ثواني */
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
    if (fresh.length && liveSeen.size > fresh.length) { SND.ding(); vib([60, 40, 60]); toast('لعبة جديدة في المجموعة: ' + fresh[0].name); }
  }, 8000);

  /* ================= الإعدادات ================= */
  function renderSettings() {
    $('#setName').value = S.name || '';
    $('#setColor').innerHTML = COLORS.map((c, i) => '<button type="button" data-c="' + i + '" style="background:' + c + '" class="' + (i === S.color ? 'on' : '') + '" aria-label="لون ' + (i + 1) + '"></button>').join('');
    $$('#setColor button').forEach((b) => (b.onclick = () => { S.color = +b.dataset.c; save(); renderSettings(); if (ptok() && S.name) api('/me', { a: 'me', tok: ptok(), name: S.name, color: myColor() }); }));
    if ($('#pinVal')) $('#pinVal').innerHTML = S.pinK ? (S.pinK === 'p' ? 'صور 🔒' : 'أرقام 🔒') : '<span style="color:var(--accent)">غير مضبوط</span>';
    if ($('#whoVal')) $('#whoVal').textContent = Math.max(1, accts().length) + (accts().length > 1 ? ' لاعبين' : ' لاعب');
    if ($('#petVal')) $('#petVal').innerHTML = myAv('sm') + '<span>' + (S.pet && S.pet.a ? esc(PETS[S.pet.a].n) : 'اختر') + '</span>';
    $('#setSound').setAttribute('aria-checked', !!S.sound);
    $('#setVib').setAttribute('aria-checked', !!S.vib);
    $$('#setTheme button').forEach((b) => b.classList.toggle('on', b.dataset.v === (S.theme || 'auto')));
    $('#verVal').textContent = VERSION;
    $('#aboutVer').textContent = 'حرف | HARF — الإصدار ' + VERSION;
    $('#codeVal').innerHTML = S.prof && S.prof.code ? (S.prof.saved ? '<span class="ltr" style="font-family:var(--num)">' + fmtCode(S.prof.code) + '</span>' : '<span class="badge">احفظه</span>') : '';
    $('#grpVal').textContent = S.grp ? S.grp.name : 'لم تنضم إلى مجموعة';
    $('#bakVal').textContent = S.backupAt ? 'آخر نسخة ' + fmtDate(S.backupAt) : '';
    $('#handleVal').textContent = handle() || '…';
    renderDrive();
  }
  let nameT = 0;
  $('#setPet').onclick = () => petSheet();
  $('#setPin').onclick = () => pinSetSheet();
  $('#setWho').onclick = whoSheet;
  $('#setCard').onclick = cardSheet;
  $('#setName').addEventListener('input', (e) => {
    S.name = e.target.value.trim().slice(0, 20); save();
    clearTimeout(nameT); nameT = setTimeout(() => { if (ptok() && S.name) api('/me', { a: 'me', tok: ptok(), name: S.name, color: myColor() }); }, 900);
  });
  $('#setCode').onclick = () => codeSheet();
  $('#setHandle').onclick = () => {
    if (!handle()) { toast('سيظهر الرمز بعد ثوانٍ'); loadBoard(); return; }
    sheet('<div class="ab-hero"><h2>رمز اللاعب</h2><div class="v" style="margin-top:6px"><span class="hid" style="font-size:30px">' + esc(handle()) + '</span></div></div>' +
      '<p>هذا رمزك العام، مثل اسم المستخدم. إذا كتبه أحد في «نقاطي ← إضافة لاعب برمزه» ظهر كلٌّ منكما في صدارة الآخر.</p><p style="font-size:13px">لا يستعيد ألعابك؛ فالاسترجاع يتم برمز ملفك السري فقط.</p>' +
      '<button class="link-btn primary" id="hsShare">' + IC.share + 'مشاركة رمزي</button><button class="link-btn" id="hsCopy">نسخ</button>', () => {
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
    ['⚡', 'سباق الحروف', 'حرف وفئة في كل جولة، وأسرع إجابة صحيحة تحصل على نقاط أكثر.'],
    ['🧩', 'كلمة السر', 'كلمة من ٤ حروف في ٦ محاولات، وكل يوم كلمة جديدة للجميع.'],
    ['🎭', 'خمّن بالإيموجي', 'رموز إيموجي تعبّر عن أكلة أو مكان أو مثل، والأسرع في الحل يفوز.'],
    ['📝', 'إنسان حيوان', 'اللعبة الكلاسيكية مع «ستوب!» والتصحيح بالتصويت، وعلى الورق دون إنترنت.'],
    ['🐍', 'ثعبان الحروف', 'كوّن الكلمات بأكل حروفها بالترتيب، بثلاثة مستويات.'],
    ['🤖', 'فردي أو جماعي', 'تحدَّ «حرّوف» بثلاثة مستويات، أو العبوا معاً كلٌّ من جهازه برمز سري.'],
    ['🏆', 'السجل ومجموعة اللعب', 'تُحفظ كل لعبة بنتيجتها، ومجموعة للعائلة فيها بطل المجموعة.']
  ];
  $('#setAbout').onclick = () => {
    const logo = $('.about .wamd').outerHTML;
    sheet('<div class="ab-hero"><img src="icons/icon-192.png" alt=""><h2>' + appName + '</h2><div class="v">v' + VERSION + '</div><div class="ab-tag">ألعاب حروف وكلمات للعائلة</div></div>' +
      '<div class="ab-text"><p>ألعاب سريعة بالحروف والكلمات العربية، تلعبها منفرداً أو مع عائلتك وأصدقائك، كلٌّ من جواله. يعرض التطبيق التحدي ويُشغّل الوقت ويحسب النقاط.</p><p>يناسب الكبار والصغار.</p></div>' +
      '<ul class="ab-list">' + ABOUT_F.map(([e, t, d]) => '<li><b>' + e + '</b><span><b>' + t + '</b><i>' + d + '</i></span></li>').join('') + '</ul>' +
      '<p class="ab-by">من تطوير</p>' + logo + '<button class="link-btn primary" id="abShare">مشاركة التطبيق</button><button class="link-btn" id="abClose">إغلاق</button>', () => {
      $('#abShare').onclick = shareApp; $('#abClose').onclick = closeSheet;
    });
  };
  async function shareApp() {
    const text = 'حرف 🔤 ألعاب حروف وكلمات للعائلة: سباق الحروف، كلمة السر، خمّن بالإيموجي، ثعبان الحروف وغيرها. العبوها معاً، كلٌّ من جواله\n' + SITE;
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
    if (!body) { toast('تعذّر الفتح، حاول مرة أخرى'); return; }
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
  const hm = /[#&]j=(\d{6})/.exec(location.hash), qm = /[#&]q=(\d{8})/.exec(location.hash), um = /[#&]u=([A-Za-z0-9-]{6,14})/.exec(location.hash), rm = /[#&]r=(\d{8})/.exec(location.hash);
  if (hm) { history.replaceState(null, '', location.pathname); openJoin(hm[1]); }
  else if (qm) { history.replaceState(null, '', location.pathname); openGroup(qm[1]); }
  else if (um) { history.replaceState(null, '', location.pathname); show('points'); addFriendSheet(um[1].toUpperCase()); }
  else if (rm) { history.replaceState(null, '', location.pathname); setTimeout(() => cardLogin(rm[1]), 500); }
  else if (S.active && !gdReturn) enterGame(S.active.g, S.active.t, S.active.me);
  let browsing = false; try { browsing = sessionStorage.getItem('harf-browse') === '1'; } catch (e) {}
  if (!hm && !qm && !um && !rm && !gdReturn && !S.active && !isStandalone() && gateSupported() && !browsing) openGate();
  // 1.7: الترحيب (جهاز جديد أو لاعب جديد) وتذكير بضبط رمز جديد بعد الدخول ببطاقة الاسترجاع
  setTimeout(() => {
    if (hm || qm || um || rm || gdReturn || S.active || !$('#gate').hidden || $('#sheetBg').classList.contains('on')) return;
    if (S.welcome || (!S.welcomed && !S.name && !S.games.length)) welcomeSheet();
    else if (S.askPin) { S.askPin = 0; save(); confirmSheet('اختر رمزاً سرياً جديداً؟', 'دخلت ببطاقة الاسترجاع. اختر رمزاً سرياً جديداً لتدخل بيوزرك بعد ذلك.', 'اختر رمزي', () => setTimeout(() => pinSetSheet(), 300)); }
  }, 900);
  setTimeout(accSync, 3000);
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
