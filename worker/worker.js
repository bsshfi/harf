/* حرف | HARF — السيرفر (Cloudflare Worker + D1 باسم harf)
   ألعاب حروف وكلمات جماعية (نوع اللعبة في games.kind):
   - harf: إنسان حيوان (الفئات + ستوب! + التصحيح بالتصويت)
   - race: سباق الحروف (حرف + فئة، أسرع إجابة صحيحة تاخذ أكثر)
   - emoji: خمّن بالإيموجي (أسرع واحد يحل اللغز)
   - word: كلمة السر (٤ حروف و٦ محاولات، الكل على نفس الكلمة)
   - أي أحد ينشئ لعبة، فتاخذ رقم (#) واسم وكود سري من ٦ أرقام، والباقين يدخلون بالكود.
   - كل جهاز له مفتاح خاص (token) ما يطلع لغيره، وما أحد يشوف إجابات غيره وقت الكتابة.
   - اللعبة تنحفظ برقمها واسمها وجولاتها ونتائجها وتبقى في السجل.
   - التحديث بالسحب: الجهاز يسأل كل ثانية تقريباً، والسيرفر يرد {same:1} إذا ما تغيّر شي (قراءة صف واحد).
   - «ملفي»: كل جهاز له ملف (رمز ٨ أرقام للاسترجاع) تنربط فيه ألعابه، و«قروب اللعب» يجمع العائلة: سجل مشترك وألعاب تطلع لهم بدون كود.
   - /stats للوحة الإدارة admin.wamdarc.com (بنفس مفتاح الإدارة، يتحقق منه عن طريق siraj-api أو ADMIN_KEY).
   الربط المطلوب: قاعدة D1 باسم DB، وربط SIRAJ بخادم سِراج (wrangler.toml). الجداول تنشأ لحالها أول مرة. */

import HD from '../data.js';   // نفس بيانات التطبيق: كلمات الفئات وكلمة السر والإيموجي

const ORIGINS = ['https://harf.wamdarc.com', 'https://bsshfi.github.io'];
const MAX_PLAYERS = 10;
const EASY = 'ابتجحخدرزسشصطعفقكلمنهوي';   // ٢٣ حرف
const HARD = 'ثذضظغ';                      // الحروف الصعبة (اختيارية)
const ROUNDS = [3, 5, 7, 10];
const TIMES = [45, 60, 90, 120, 180];
const EXTRAS = [0, 15, 30, 45, 60];
const SPIN_MS = 7000;         // العجلة + العد التنازلي قبل الكتابة
const STOP_MS = 5000;         // بعد «ستوب!» الباقين لهم ٥ ثواني
const GRACE_MS = 2500;        // سماح لوصول آخر حفظ
const HOST_IDLE = 60e3;       // المضيف غايب أكثر من دقيقة ← الإدارة تنتقل لغيره
const ONLINE_MS = 12e3;
const SEEN_EVERY = 10e3;
const IDLE_GAME = 12 * 3600e3; // الكود ينتهي بعد ١٢ ساعة بدون نشاط
const LIVE_MS = 3 * 3600e3;    // لعبة القروب تطلع «شغالة» للأفراد إذا تحركت آخر ٣ ساعات
/* الألعاب السريعة: عد تنازلي ← لعب ← عرض الإجابات ← الجولة الجاية (لحالها) */
const COUNT_MS = 3500;
const KINDS = {
  race: { rounds: [5, 10, 15], dr: 10, times: [15, 20, 30], dt: 20, reveal: 7000 },
  emoji: { rounds: [5, 10, 15], dr: 10, times: [20, 30, 45], dt: 30, reveal: 6000 },
  word: { rounds: [1, 3, 5], dr: 3, times: [120, 180, 300], dt: 180, reveal: 10000 }
};
const kindOf = (g) => (g && KINDS[g.kind] ? g.kind : 'harf');

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    // DEV_ORIGIN للتجربة المحلية فقط (wrangler dev --var) — غير موجود في السيرفر الحقيقي
    const allow = ORIGINS.includes(origin) || /^https:\/\/([a-z0-9-]+\.)?wamdarc\.com$/.test(origin) || (env.DEV_ORIGIN && origin === env.DEV_ORIGIN) ? origin : ORIGINS[0];
    const cors = {
      'Access-Control-Allow-Origin': allow,
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Admin-Key',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

    try {
      await ensureSchema(env);
      const url = new URL(req.url);
      const p = url.pathname.replace(/\/+$/, '');
      const q = url.searchParams;
      const now = Date.now();
      const ip = req.headers.get('CF-Connecting-IP') || 'local';

      if (p === '' || p === '/health') return json({ ok: true, app: 'harf', service: 'harf-api', now });

      /* لوحة الإدارة */
      if (p === '/stats' && req.method === 'GET') {
        const gate = await adminGate(req, env.DB, () => isAdmin(req, env));
        if (gate !== 'ok') return json({ error: gate === 'locked' ? 'locked' : 'unauthorized' }, gate === 'locked' ? 429 : 401);
        return json(await stats(env, now));
      }

      /* إنشاء لعبة */
      if (p === '/create' && req.method === 'POST') {
        const b = await body(req);
        if (!(await bump(env, 'c:' + ip, 40, 3600e3, now))) return json({ error: 'wait' }, 429);
        const me = cleanPlayer(b.player);
        if (!me.name) return json({ error: 'name' }, 400);
        const kind = KINDS[b.kind] ? b.kind : 'harf';
        const st = cleanSettings(b.settings, kind);
        let code = null;
        for (let i = 0; i < 10 && !code; i++) {
          const c = code6();
          const x = await env.DB.prepare("SELECT id FROM games WHERE code = ? AND status <> 'done' AND updated > ?").bind(c, now - IDLE_GAME).first();
          if (!x) code = c;
        }
        if (!code) return json({ error: 'busy' }, 503);
        const pid = rnd(10), tok = rnd(24);
        const name = clip(b.name, 40);
        const prof = await profByTok(env, b.ptok);
        const grp = prof && prof.grp && b.group ? prof.grp : null;
        const ins = await env.DB.prepare("INSERT INTO games (code, name, host, status, settings, created, updated, grp, kind) VALUES (?, ?, ?, 'lobby', ?, ?, ?, ?, ?)")
          .bind(code, name || 'لعبة', pid, JSON.stringify(st), now, now, grp, kind).run();
        const gid = ins.meta.last_row_id;
        const w = [env.DB.prepare('INSERT INTO players (id, game, token, name, color, joined, seen, ord, prof) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)').bind(pid, gid, tok, me.name, me.color, now, now, prof ? prof.id : null)];
        if (prof) w.push(env.DB.prepare('INSERT OR IGNORE INTO pgames (prof, game, player, token) VALUES (?, ?, ?, ?)').bind(prof.id, gid, pid, tok));
        if (!name) w.push(env.DB.prepare('UPDATE games SET name = ? WHERE id = ?').bind('لعبة ' + gid, gid));
        await env.DB.batch(w);
        await daily(env, now, 'games');
        const g = await auth(env, gid, tok);
        return json({ ok: 1, g: gid, t: tok, me: pid, state: await fullState(env, g, now) });
      }

      /* الدخول بالكود */
      if (p === '/join' && req.method === 'POST') {
        const b = await body(req);
        if (await blocked(env, 'j:' + ip, 12, now)) return json({ error: 'wait' }, 429);
        const code = String(b.code || '').replace(/[^0-9٠-٩]/g, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
        const g0 = code.length === 6 ? await env.DB.prepare("SELECT * FROM games WHERE code = ? AND status <> 'done' AND updated > ? ORDER BY id DESC LIMIT 1").bind(code, now - IDLE_GAME).first() : null;
        if (!g0) { await bump(env, 'j:' + ip, 12, 600e3, now); return json({ error: 'notfound' }, 404); }
        if (b.check) return json({ ok: 1, g: g0.id, name: g0.name, status: g0.status, locked: !!g0.locked, kind: kindOf(g0) });
        if (g0.locked) return json({ error: 'locked' }, 403);
        const me = cleanPlayer(b.player);
        if (!me.name) return json({ error: 'name' }, 400);
        const cnt = await env.DB.prepare('SELECT COUNT(*) n, COALESCE(MAX(ord), 0) o FROM players WHERE game = ? AND gone = 0').bind(g0.id).first();
        if (cnt.n >= MAX_PLAYERS) return json({ error: 'full' }, 403);
        const pid = rnd(10), tok = rnd(24);
        const prof = await profByTok(env, b.ptok);
        const w = [
          env.DB.prepare('INSERT INTO players (id, game, token, name, color, joined, seen, ord, prof) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(pid, g0.id, tok, me.name, me.color, now, now, cnt.o + 1, prof ? prof.id : null),
          env.DB.prepare('UPDATE games SET rev = rev + 1, updated = ? WHERE id = ?').bind(now, g0.id)
        ];
        if (prof) w.push(env.DB.prepare('INSERT OR IGNORE INTO pgames (prof, game, player, token) VALUES (?, ?, ?, ?)').bind(prof.id, g0.id, pid, tok));
        await env.DB.batch(w);
        const g = await auth(env, g0.id, tok);
        return json({ ok: 1, g: g0.id, t: tok, me: pid, state: await fullState(env, g, now) });
      }

      /* حالة اللعبة (يسأل عنها الجهاز كل ثانية تقريباً) */
      if (p === '/state' && req.method === 'GET') {
        const gid = +q.get('g') || 0, tok = q.get('t') || '', rev = +q.get('rev') || 0;
        let g = await auth(env, gid, tok);
        if (!g) return json({ error: 'auth' }, 401);
        if (g.pgone === 2) return json({ kicked: 1, now });
        let changed = false;
        const w = [];
        if (now - (g.pseen || 0) > SEEN_EVERY) w.push(env.DB.prepare('UPDATE players SET seen = ? WHERE id = ?').bind(now, g.pid));
        // المضيف طلع أو غاب: الإدارة تنتقل للي يسأل الحين (موجود أكيد)
        if (g.status !== 'done' && !g.pgone && g.host !== g.pid && (g.hgone || now - (g.hseen || 0) > HOST_IDLE)) {
          w.push(env.DB.prepare('UPDATE games SET host = ?, rev = rev + 1, updated = ? WHERE id = ? AND host = ?').bind(g.pid, now, g.id, g.host));
          changed = true;
        }
        if (w.length) await env.DB.batch(w);
        if ((g.status === 'play' || g.status === 'reveal') && await closeCheck(env, g, now)) changed = true;
        if (changed) g = await auth(env, gid, tok);
        if (rev && rev === g.rev) return json({ same: 1, now, rev: g.rev });
        return json(await fullState(env, g, now));
      }

      /* تفاصيل لعبة للسجل (كل الجولات والإجابات) */
      if (p === '/game' && req.method === 'GET') {
        const gid = +q.get('g') || 0;
        let g = q.get('t') ? await auth(env, gid, q.get('t')) : null;
        if (!g && q.get('ptok')) {
          const prof = await profByTok(env, q.get('ptok'));
          const row = prof && await env.DB.prepare('SELECT g.*, (SELECT player FROM pgames WHERE prof = ?1 AND game = g.id LIMIT 1) AS pid FROM games g WHERE g.id = ?2').bind(prof.id, gid).first();
          if (row && (row.pid || (row.grp && row.grp === prof.grp))) { g = row; g.pid = row.pid || ''; g.pgone = 0; }
        }
        if (!g) return json({ error: 'auth' }, 401);
        const st = await fullState(env, g, now);
        if (kindOf(g) !== 'harf') {
          // الجولة الشغالة ما تطلع (فيها محاولات الباقين)
          st.moves = ((await env.DB.prepare('SELECT round, player, n, txt, res, t FROM moves WHERE game = ? AND (round < ? OR ? = \'done\') ORDER BY round, t').bind(g.id, g.round, g.status).all()).results || []);
          return json(st);
        }
        const rows = (await env.DB.prepare('SELECT round, player, txt, res FROM answers WHERE game = ? ORDER BY round').bind(g.id).all()).results || [];
        st.answers = rows.map((r) => ({ round: r.round, player: r.player, txt: parse(r.txt, []), res: parse(r.res, null) }));
        return json(st);
      }

      /* ===== ملفي ===== */
      if (p === '/me') {
        if (req.method === 'GET') {
          const prof = await profByTok(env, q.get('tok'));
          if (!prof) return json({ error: 'auth' }, 401);
          return json(await meData(env, prof, now));
        }
        const b = await body(req);
        if (b.a === 'new') {
          if (!(await bump(env, 'p:' + ip, 30, 3600e3, now))) return json({ error: 'wait' }, 429);
          const me = cleanPlayer({ name: b.name, color: b.color });
          const code = await newCode(env), tok = rnd(32), handle = await newHandle(env);
          const ins = await env.DB.prepare('INSERT INTO profiles (code, tok, name, color, created, seen, handle) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(code, tok, me.name, me.color, now, now, handle).run();
          return json({ ok: 1, id: ins.meta.last_row_id, tok, code, handle });
        }
        let prof = await profByTok(env, b.tok);
        if (!prof) return json({ error: 'auth' }, 401);
        if (b.a === 'me') {
          const me = cleanPlayer({ name: b.name, color: b.color });
          await env.DB.prepare('UPDATE profiles SET name = ?, color = ? WHERE id = ?').bind(me.name || prof.name, me.color, prof.id).run();
        }
        if (b.a === 'sync') await syncProfile(env, prof, b, now);
        if (b.a === 'pinset') {   // 1.7: يضبطه صاحب الحساب من جهازه (الداخل على حسابه) فقط
          const P = cleanPin(b.k, b.pin);
          if (!P) return json({ error: 'pinfmt' }, 400);
          const salt = rnd(12);
          await env.DB.prepare('UPDATE profiles SET pin = ?, pinf = 0, pinu = 0 WHERE id = ?').bind(P.k + ':' + salt + ':' + (await sha256hex(salt + ':' + P.k + ':' + P.pin)), prof.id).run();
        }
        if (b.a === 'paperdel') await env.DB.batch([
          env.DB.prepare('DELETE FROM ppaper WHERE prof = ? AND pid = ?').bind(prof.id, clip(b.pid, 40)),
          env.DB.prepare('DELETE FROM pstars WHERE prof = ? AND k = ?').bind(prof.id, 's:' + clip(b.pid, 40))
        ]);
        if (b.a === 'hide') await env.DB.prepare('DELETE FROM pgames WHERE prof = ? AND game = ?').bind(prof.id, +b.g || 0).run();
        /* نقاطي: الصدارة، وإضافة أحد برمزه */
        if (b.a === 'board') return json(await boardData(env, prof, now));
        if (b.a === 'friend') {
          const h = String(b.handle || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
          const m = /^(?:HARF)?([A-Z]{2})(\d{4})$/.exec(h);
          if (!m) return json({ error: 'handle' }, 400);
          if (await blocked(env, 'f:' + ip, 20, now)) return json({ error: 'wait' }, 429);
          const fr = await env.DB.prepare('SELECT id FROM profiles WHERE handle = ?').bind('HARF-' + m[1] + '-' + m[2]).first();
          if (!fr) { await bump(env, 'f:' + ip, 20, 600e3, now); return json({ error: 'nohandle' }, 404); }
          if (fr.id === prof.id) return json({ error: 'selfhandle' }, 400);
          await env.DB.batch([
            env.DB.prepare('INSERT OR IGNORE INTO pfriends (prof, friend, created) VALUES (?, ?, ?)').bind(prof.id, fr.id, now),
            env.DB.prepare('INSERT OR IGNORE INTO pfriends (prof, friend, created) VALUES (?, ?, ?)').bind(fr.id, prof.id, now)
          ]);
          return json(Object.assign({ ok: 1, added: fr.id }, await boardData(env, prof, now)));
        }
        if (b.a === 'unfriend') {
          await env.DB.prepare('DELETE FROM pfriends WHERE (prof = ?1 AND friend = ?2) OR (prof = ?2 AND friend = ?1)').bind(prof.id, +b.id || 0).run();
          return json(await boardData(env, prof, now));
        }
        prof = await profByTok(env, b.tok);
        return json(await meData(env, prof, now));
      }

      /* 1.7: الدخول بيوزرك ورمزك السري (على جهاز جديد أو لاعب آخر على نفس الجهاز) — بلا دمج */
      if (p === '/login' && req.method === 'POST') {
        const b = await body(req);
        if (!(await bump(env, 'lg:' + ip, 60, 3600e3, now))) return json({ error: 'wait' }, 429);
        const h = String(b.handle || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const m = /^(?:HARF)?([A-Z]{2})(\d{4})$/.exec(h);
        if (!m) return json({ error: 'handle' }, 400);
        const prof = await env.DB.prepare('SELECT * FROM profiles WHERE handle = ?').bind('HARF-' + m[1] + '-' + m[2]).first();
        if (!prof) return json({ error: 'nohandle' }, 404);
        if (!prof.pin) return json({ error: 'nopin' }, 403);
        const [k, salt, hh] = String(prof.pin).split(':');
        if (!b.pin) return json({ ok: 1, k, name: prof.name, color: prof.color });   // الخطوة الأولى: نوع الرمز فقط
        if ((prof.pinu || 0) > now) return json({ error: 'locked', wait: Math.ceil((prof.pinu - now) / 60e3) }, 429);
        const P = cleanPin(k, b.pin);
        if (!P || (await sha256hex(salt + ':' + k + ':' + P.pin)) !== hh) {
          const f = (prof.pinf || 0) + 1;
          if (f >= 5) {
            await env.DB.prepare('UPDATE profiles SET pinf = 0, pinu = ? WHERE id = ?').bind(now + 15 * 60e3, prof.id).run();
            return json({ error: 'locked', wait: 15 }, 429);
          }
          await env.DB.prepare('UPDATE profiles SET pinf = ? WHERE id = ?').bind(f, prof.id).run();
          return json({ error: 'pin', left: 5 - f }, 403);
        }
        await env.DB.prepare('UPDATE profiles SET pinf = 0, pinu = 0, seen = ? WHERE id = ?').bind(now, prof.id).run();
        return json(Object.assign({ ok: 1, tok: prof.tok }, await meData(env, prof, now)));
      }

      /* استرجاع الملف برمزه (ويندمج فيه ملف هالجهاز) */
      if (p === '/restore' && req.method === 'POST') {
        const b = await body(req);
        if (await blocked(env, 'r:' + ip, 12, now)) return json({ error: 'wait' }, 429);
        const code = digits(b.code);
        const target = code.length === 8 ? await env.DB.prepare('SELECT * FROM profiles WHERE code = ?').bind(code).first() : null;
        if (!target) {
          await bump(env, 'r:' + ip, 12, 600e3, now);
          const isGroup = code.length === 8 && await env.DB.prepare('SELECT id FROM pgroups WHERE code = ?').bind(code).first();
          return json({ error: isGroup ? 'isgroup' : 'nocode' }, 404);
        }
        const cur = await profByTok(env, b.tok);
        if (cur && cur.id !== target.id && !b.nomerge) await mergeProfiles(env, cur, target);
        const fresh = await env.DB.prepare('SELECT * FROM profiles WHERE id = ?').bind(target.id).first();
        await tagGroupGames(env, fresh.grp);
        return json(Object.assign({ ok: 1, tok: target.tok }, await meData(env, fresh, now)));
      }

      /* ===== قروب اللعب ===== */
      if (p === '/group' && req.method === 'POST') {
        const b = await body(req);
        let prof = await profByTok(env, b.tok);
        if (!prof) return json({ error: 'auth' }, 401);
        const DB = env.DB;
        if (b.a === 'create') {
          const name = clip(b.name, 30);
          if (!name) return json({ error: 'gname' }, 400);
          if (!(await bump(env, 'gc:' + ip, 10, 3600e3, now))) return json({ error: 'wait' }, 429);
          const code = await newCode(env);
          const ins = await DB.prepare('INSERT INTO pgroups (code, name, owner, created) VALUES (?, ?, ?, ?)').bind(code, name, prof.id, now).run();
          await DB.prepare('UPDATE profiles SET grp = ? WHERE id = ?').bind(ins.meta.last_row_id, prof.id).run();
        } else if (b.a === 'join') {
          if (await blocked(env, 'r:' + ip, 12, now)) return json({ error: 'wait' }, 429);
          const code = digits(b.code);
          const gr = code.length === 8 ? await DB.prepare('SELECT * FROM pgroups WHERE code = ?').bind(code).first() : null;
          if (!gr) {
            await bump(env, 'r:' + ip, 12, 600e3, now);
            const isProf = code.length === 8 && await DB.prepare('SELECT id FROM profiles WHERE code = ?').bind(code).first();
            return json({ error: isProf ? 'isprofile' : 'nogroup' }, 404);
          }
          if (b.check) return json({ ok: 1, name: gr.name, members: (await DB.prepare('SELECT COUNT(*) n FROM profiles WHERE grp = ?').bind(gr.id).first()).n });
          await DB.prepare('UPDATE profiles SET grp = ? WHERE id = ?').bind(gr.id, prof.id).run();
          await tagGroupGames(env, gr.id);
        } else if (b.a === 'leave') {
          const gid = prof.grp;
          await DB.prepare('UPDATE profiles SET grp = NULL WHERE id = ?').bind(prof.id).run();
          if (gid) {   // صاحب القروب طلع: تنتقل لأقدم واحد باقي
            const gr = await DB.prepare('SELECT owner FROM pgroups WHERE id = ?').bind(gid).first();
            if (gr && gr.owner === prof.id) {
              const nx = await DB.prepare('SELECT id FROM profiles WHERE grp = ? ORDER BY created LIMIT 1').bind(gid).first();
              await DB.prepare('UPDATE pgroups SET owner = ? WHERE id = ?').bind(nx ? nx.id : null, gid).run();
            }
          }
        } else if (b.a === 'kick' || b.a === 'rename' || b.a === 'newcode') {
          const gr = prof.grp && await DB.prepare('SELECT * FROM pgroups WHERE id = ?').bind(prof.grp).first();
          if (!gr || gr.owner !== prof.id) return json({ error: 'owner' }, 403);
          if (b.a === 'kick' && +b.prof !== prof.id) await DB.prepare('UPDATE profiles SET grp = NULL WHERE id = ? AND grp = ?').bind(+b.prof || 0, gr.id).run();
          if (b.a === 'rename') { const name = clip(b.name, 30); if (name) await DB.prepare('UPDATE pgroups SET name = ? WHERE id = ?').bind(name, gr.id).run(); }
          if (b.a === 'newcode') await DB.prepare('UPDATE pgroups SET code = ? WHERE id = ?').bind(await newCode(env), gr.id).run();
        } else if (b.a === 'voices' || b.a === 'voice' || b.a === 'voicedel') {   // 1.6: الحروف بصوت الوالدين
          if (!prof.grp) return json({ error: 'nogroup' }, 400);
          if (b.a === 'voices') {
            const r = await DB.prepare('SELECT MAX(t) t, COUNT(*) n FROM gvoice WHERE grp = ?').bind(prof.grp).first();
            const rev = ((r && r.t) || 0) + '-' + ((r && r.n) || 0);
            if (String(b.rev || '') === rev) return json({ same: 1, rev });
            const rows = (await DB.prepare('SELECT l, d FROM gvoice WHERE grp = ?').bind(prof.grp).all()).results || [];
            const v = {}; for (const x of rows) v[x.l] = x.d;
            return json({ rev, v });
          }
          const l = String(b.l || '');
          if (!VOICE_L.includes(l) || l.length !== 1) return json({ error: 'letter' }, 400);
          if (!(await bump(env, 'gv:' + ip, 200, 3600e3, now))) return json({ error: 'wait' }, 429);
          if (b.a === 'voicedel') await DB.prepare('DELETE FROM gvoice WHERE grp = ? AND l = ?').bind(prof.grp, l).run();
          else {
            const d = String(b.d || '');
            if (!/^data:audio\/[a-z0-9.+-]+(;[^,]*)?;base64,/i.test(d) || d.length > 90000) return json({ error: 'audio' }, 400);
            await DB.prepare('INSERT OR REPLACE INTO gvoice (grp, l, d, t) VALUES (?, ?, ?, ?)').bind(prof.grp, l, d, now).run();
          }
          return json({ ok: 1 });
        } else return json({ error: 'action' }, 400);
        prof = await profByTok(env, b.tok);
        return json(await meData(env, prof, now));
      }

      /* ألعاب القروب الشغالة (الرئيسية تسأل عنها كل شوي) */
      if (p === '/live' && req.method === 'GET') {
        const prof = await profByTok(env, q.get('tok'));
        if (!prof) return json({ error: 'auth' }, 401);
        if (now - (prof.seen || 0) > 60e3) await env.DB.prepare('UPDATE profiles SET seen = ? WHERE id = ?').bind(now, prof.id).run();
        return json({ now, live: await liveGames(env, prof, now) });
      }

      /* الأفعال */
      if (p === '/act' && req.method === 'POST') {
        const b = await body(req);
        let g = await auth(env, +b.g || 0, String(b.t || ''));
        if (!g) return json({ error: 'auth' }, 401);
        if (g.pgone === 2) return json({ kicked: 1, now });
        const r = await act(env, g, b, now);
        if (r && r.error) return json(r, r.code || 400);
        g = await auth(env, g.id, String(b.t));
        if (kindOf(g) !== 'harf' && (g.status === 'play' || g.status === 'reveal') && await tick(env, g, now)) g = await auth(env, g.id, String(b.t));
        return json(await fullState(env, g, now));
      }

      return json({ error: 'notfound' }, 404);
    } catch (e) {
      return json({ error: 'server', detail: String(e && e.message || e).slice(0, 200) }, 500);
    }
  }
};

/* ===================== الأفعال ===================== */
async function act(env, g, b, now) {
  const st = parse(g.settings, {});
  const isHost = g.host === g.pid;
  const DB = env.DB;
  const bumpRev = (extra = '', ...args) => DB.prepare('UPDATE games SET rev = rev + 1, updated = ?' + extra + ' WHERE id = ?').bind(now, ...args, g.id);
  const hostOnly = () => (isHost ? null : { error: 'host', code: 403 });

  if (g.pgone === 1 && b.a !== 'back') return { error: 'left', code: 403 };
  if (kindOf(g) !== 'harf') { const k = await actKind(env, g, b, now, st, isHost, bumpRev); if (k !== undefined) return k; }

  switch (b.a) {
    case 'back': {   // رجع بعد ما طلع
      await DB.batch([DB.prepare('UPDATE players SET gone = 0, seen = ? WHERE id = ?').bind(now, g.pid), bumpRev()]);
      return null;
    }
    case 'me': {     // تعديل اسمي ولوني
      const me = cleanPlayer(b.player);
      if (!me.name) return { error: 'name' };
      await DB.batch([DB.prepare('UPDATE players SET name = ?, color = ? WHERE id = ?').bind(me.name, me.color, g.pid), bumpRev()]);
      return null;
    }
    case 'rename': {
      if (!isHost) return hostOnly();
      const name = clip(b.name, 40);
      if (!name) return { error: 'name' };
      await DB.batch([bumpRev(', name = ?', name)]);
      return null;
    }
    case 'settings': {
      if (!isHost) return hostOnly();
      if (g.status !== 'lobby' && g.status !== 'score') return { error: 'status' };
      const s2 = cleanSettings(b.settings, kindOf(g));
      if (g.status === 'score') s2.rounds = Math.max(s2.rounds, g.round);
      await DB.batch([bumpRev(', settings = ?', JSON.stringify(s2))]);
      return null;
    }
    case 'lock': {
      if (!isHost) return hostOnly();
      await DB.batch([bumpRev(', locked = ?', b.v ? 1 : 0)]);
      return null;
    }
    case 'extra': {
      if (!isHost) return hostOnly();
      const v = EXTRAS.includes(+b.v) ? +b.v : 0;
      await DB.batch([DB.prepare('UPDATE players SET extra = ? WHERE id = ? AND game = ?').bind(v, String(b.player || ''), g.id), bumpRev()]);
      return null;
    }
    case 'kick': {
      if (!isHost) return hostOnly();
      if (b.player === g.pid) return { error: 'self' };
      await DB.batch([DB.prepare('UPDATE players SET gone = 2 WHERE id = ? AND game = ?').bind(String(b.player || ''), g.id), bumpRev()]);
      if (g.status === 'play') await closeCheck(env, await authById(env, g.id, g.pid), now);
      return null;
    }
    case 'leave': {
      const w = [DB.prepare('UPDATE players SET gone = 1 WHERE id = ?').bind(g.pid)];
      if (isHost && g.status !== 'done') {
        const nx = await DB.prepare('SELECT id FROM players WHERE game = ? AND gone = 0 AND id <> ? ORDER BY seen DESC LIMIT 1').bind(g.id, g.pid).first();
        if (nx) w.push(DB.prepare('UPDATE games SET host = ? WHERE id = ?').bind(nx.id, g.id));
      }
      w.push(bumpRev());
      await DB.batch(w);
      if (g.status === 'play') await closeCheck(env, g, now);
      return null;
    }
    case 'start': {
      if (!isHost) return hostOnly();
      if (g.status !== 'lobby') return { error: 'status' };
      await startRound(env, g, st, now);
      return null;
    }
    case 'save':
    case 'done':
    case 'stop': {
      if (g.status !== 'play' || +b.round !== g.round) return { error: 'closed', code: 409 };
      const me = await DB.prepare('SELECT extra, done FROM players WHERE id = ?').bind(g.pid).first();
      const base = g.stop_at ? Math.min(g.ends_at, g.stop_at + STOP_MS) : g.ends_at;
      if (now < g.starts_at - 1500) return { error: 'early', code: 409 };
      if (now > base + (me.extra || 0) * 1000 + GRACE_MS) return { error: 'closed', code: 409 };
      const cats = st.cats || [];
      const txt = cats.map((_, i) => clip(Array.isArray(b.answers) ? b.answers[i] : '', 30));
      const w = [DB.prepare('INSERT INTO answers (game, round, player, txt) VALUES (?, ?, ?, ?) ON CONFLICT(game, round, player) DO UPDATE SET txt = excluded.txt').bind(g.id, g.round, g.pid, JSON.stringify(txt))];
      if (b.a === 'stop') {
        if (st.mode !== 'stop') return { error: 'mode' };
        const L = norm(g.letter);
        if (txt.some((x) => { const n = norm(x); return !n || n[0] !== L; })) return { error: 'incomplete' };
        w.push(DB.prepare('UPDATE players SET done = 1 WHERE id = ?').bind(g.pid));
        if (!g.stop_at) w.push(DB.prepare('UPDATE games SET stop_by = ?, stop_at = ?, rev = rev + 1, updated = ? WHERE id = ? AND stop_at IS NULL').bind(g.pid, now, now, g.id));
        else w.push(bumpRev());
      } else if (b.a === 'done') {
        w.push(DB.prepare('UPDATE players SET done = 1 WHERE id = ?').bind(g.pid), bumpRev());
      }
      await DB.batch(w);
      if (b.a !== 'save') await maybeClose(env, await authById(env, g.id, g.pid), now);
      return null;
    }
    case 'vote':
    case 'decide': {
      if (g.status !== 'review') return { error: 'status' };
      if (b.a === 'decide' && !isHost) return hostOnly();
      const target = String(b.player || ''), cat = +b.cat;
      if (!(cat >= 0 && cat < (st.cats || []).length)) return { error: 'cat' };
      if (b.a === 'vote' && target === g.pid) return { error: 'self' };
      const voter = b.a === 'decide' ? '#' : g.pid;
      const v = b.v === 1 || b.v === 0 ? b.v : null;
      const w = [v === null
        ? DB.prepare('DELETE FROM votes WHERE game = ? AND round = ? AND player = ? AND cat = ? AND voter = ?').bind(g.id, g.round, target, cat, voter)
        : DB.prepare('INSERT INTO votes (game, round, player, cat, voter, v) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(game, round, player, cat, voter) DO UPDATE SET v = excluded.v').bind(g.id, g.round, target, cat, voter, v)];
      w.push(bumpRev());
      await DB.batch(w);
      return null;
    }
    case 'cat': {     // المضيف يتنقل بين الفئات وقت التصحيح
      if (!isHost) return hostOnly();
      if (g.status !== 'review') return { error: 'status' };
      const c = Math.max(0, Math.min((st.cats || []).length - 1, +b.cat || 0));
      await DB.batch([bumpRev(', rcat = ?', c)]);
      return null;
    }
    case 'next': {
      if (!isHost) return hostOnly();
      if (g.status === 'review') {
        if (g.rcat < (st.cats || []).length - 1 && !b.finish) { await DB.batch([bumpRev(', rcat = rcat + 1')]); return null; }
        await finalizeRound(env, g, st, now);
        return null;
      }
      if (g.status === 'score') {
        if (g.round >= (st.rounds || 5)) await finishGame(env, g, now);
        else await startRound(env, g, st, now);
        return null;
      }
      return { error: 'status' };
    }
    case 'end': {
      if (!isHost) return hostOnly();
      if (g.status === 'done') return null;
      if (g.status === 'review') { await finalizeRound(env, g, st, now); g = await authById(env, g.id, g.pid); }
      await finishGame(env, g, now);
      return null;
    }
  }
  return { error: 'action' };
}

/* ===================== الألعاب السريعة: سباق الحروف، الإيموجي، كلمة السر ===================== */
async function closeCheck(env, g, now) { return kindOf(g) === 'harf' ? (g.status === 'play' ? maybeClose(env, g, now) : false) : tick(env, g, now); }

async function actKind(env, g, b, now, st, isHost, bumpRev) {
  const DB = env.DB, kind = kindOf(g), pr = parse(g.prompt, {});
  const hostOnly = () => (isHost ? null : { error: 'host', code: 403 });
  switch (b.a) {
    case 'start': {
      if (!isHost) return hostOnly();
      if (g.status !== 'lobby') return { error: 'status' };
      await startKindRound(env, g, st, now);
      return null;
    }
    case 'ans': {          // سباق الحروف والإيموجي: إجابة
      if (kind === 'word') return { error: 'action' };
      if (g.status !== 'play' || +b.round !== g.round) return { error: 'closed', code: 409 };
      if (now < g.starts_at - 400) return { error: 'early', code: 409 };
      if (now > g.ends_at + 1500) return { error: 'closed', code: 409 };
      const txt = clip(b.txt, 40), n = norm(txt);
      if (!n) return { error: 'empty' };
      let res = '1';
      if (kind === 'race') {
        if (n[0] !== norm(pr.l)) return { error: 'letter' };
        res = HD.known(pr.c, txt) ? '1' : '0';
      } else {
        const E = HD.EMOJI[pr.i];
        if (!E || !HD.match(txt, E.slice(2))) return { error: 'wrong' };
      }
      const t = Math.max(0, now - g.starts_at);
      await DB.batch([
        DB.prepare('INSERT OR IGNORE INTO moves (game, round, player, n, txt, res, t) VALUES (?, ?, ?, 0, ?, ?, ?)').bind(g.id, g.round, g.pid, txt, res, t),
        DB.prepare('UPDATE players SET done = 1 WHERE id = ?').bind(g.pid), bumpRev()
      ]);
      return null;
    }
    case 'guess': {        // كلمة السر: محاولة
      if (kind !== 'word') return { error: 'action' };
      if (g.status !== 'play' || +b.round !== g.round) return { error: 'closed', code: 409 };
      if (now < g.starts_at - 400) return { error: 'early', code: 409 };
      if (now > g.ends_at + 1500) return { error: 'closed', code: 409 };
      const w = HD.wnorm(b.w);
      if (w.length !== 4) return { error: 'len' };
      const me = await DB.prepare('SELECT done, (SELECT COUNT(*) FROM moves WHERE game = ?1 AND round = ?2 AND player = ?3) n FROM players WHERE id = ?3').bind(g.id, g.round, g.pid).first();
      if (!me || me.done || me.n >= 6) return { error: 'done' };
      const pat = HD.wpat(w, pr.w), n = me.n + 1;
      const r = await DB.prepare('INSERT OR IGNORE INTO moves (game, round, player, n, txt, res, t) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(g.id, g.round, g.pid, n, w, pat, Math.max(0, now - g.starts_at)).run();
      if (!r.meta.changes) return { error: 'busy', code: 409 };
      const w2 = [bumpRev()];
      if (pat === '2222' || n >= 6) w2.push(DB.prepare('UPDATE players SET done = 1 WHERE id = ?').bind(g.pid));
      await DB.batch(w2);
      return null;
    }
    case 'rej': {          // سباق الحروف: «مو صحيحة» على كلمة مو في القاموس (وقت عرض الإجابات)
      if (kind !== 'race') return { error: 'action' };
      if (g.status !== 'reveal') return { error: 'status' };
      const target = String(b.player || '');
      if (target === g.pid) return { error: 'self' };
      await DB.batch([b.v
        ? DB.prepare('INSERT OR IGNORE INTO votes (game, round, player, cat, voter, v) VALUES (?, ?, ?, 0, ?, 0)').bind(g.id, g.round, target, g.pid)
        : DB.prepare('DELETE FROM votes WHERE game = ? AND round = ? AND player = ? AND voter = ?').bind(g.id, g.round, target, g.pid), bumpRev()]);
      return null;
    }
    case 'next': {         // المضيف: الجولة الجاية الحين بدل الانتظار
      if (!isHost) return hostOnly();
      if (g.status !== 'reveal') return { error: 'status' };
      await advanceKind(env, g, st, now);
      return null;
    }
    case 'end': {
      if (!isHost) return hostOnly();
      if (g.status === 'done') return null;
      // الجولة الشغالة تنحسب لو فيها إجابات (ما تضيع على اللي جاوبوا)
      const any = g.status === 'play' && await DB.prepare('SELECT 1 FROM moves WHERE game = ? AND round = ? LIMIT 1').bind(g.id, g.round).first();
      if (g.status === 'reveal' || any) await saveKindRound(env, g);
      await finishGame(env, g, now);
      return null;
    }
  }
  return undefined;   // باقي الأفعال (الاسم، القفل، الطرد، الخروج...) نفس اللعبة الكلاسيكية
}

/* جولة جديدة: نختار شي ما انلعب في هاللعبة */
async function startKindRound(env, g, st, now) {
  const kind = kindOf(g), used = String(g.used || '').split(',').filter(Boolean);
  let prompt, key, label;
  if (kind === 'race') {
    const all = HD.combos().filter(([l, c]) => !used.includes(l + c));
    const usedL = used.map((u) => u[0]);
    const fresh = all.filter(([l]) => !usedL.includes(l));
    const pool = fresh.length ? fresh : all.length ? all : HD.combos();
    const [l, c] = pool[rndInt(pool.length)];
    prompt = { l, c }; key = l + c; label = l + '|' + c;
  } else if (kind === 'emoji') {
    let pool = HD.EMOJI.map((_, i) => i).filter((i) => !used.includes(String(i)));
    if (!pool.length) pool = HD.EMOJI.map((_, i) => i);
    const i = pool[rndInt(pool.length)];
    prompt = { i }; key = String(i); label = HD.EMOJI[i][0] + '|' + HD.EMOJI[i][2];
  } else {
    let pool = HD.w4().filter((w) => !used.includes(w));
    if (!pool.length) pool = HD.w4();
    const w = pool[rndInt(pool.length)];
    prompt = { w }; key = w; label = HD.wshow(w);
  }
  const starts = now + COUNT_MS, ends = starts + (st.time || KINDS[kind].dt) * 1000;
  const r = await env.DB.prepare("UPDATE games SET status = 'play', round = round + 1, prompt = ?, letter = ?, used = ?, starts_at = ?, ends_at = ?, rend = NULL, rev = rev + 1, updated = ? WHERE id = ? AND status = ? AND round = ?")
    .bind(JSON.stringify(prompt), label, used.concat(key).join(','), starts, ends, now, g.id, g.status, g.round).run();
  if (r.meta.changes) await env.DB.prepare('UPDATE players SET done = 0 WHERE game = ?').bind(g.id).run();
}

/* تحولات تلقائية: اللعب يخلص (الكل جاوب أو خلص الوقت) ← عرض الإجابات ← الجولة الجاية */
async function tick(env, g, now) {
  if (!g) return false;
  if (g.status === 'play') {
    if (now < g.starts_at) return false;
    const ps = (await env.DB.prepare('SELECT done FROM players WHERE game = ? AND gone = 0').bind(g.id).all()).results || [];
    const all = ps.length > 0 && ps.every((p) => p.done);
    if (!all && now <= g.ends_at + 800) {
      // الإيموجي: نص الوقت يطلع أول حرف للكل (نغيّر rev عشان يوصل للأجهزة، وrend وقت اللعب = علامة إن التلميح طلع)
      if (kindOf(g) === 'emoji' && !g.rend && now >= g.starts_at + (g.ends_at - g.starts_at) / 2) {
        const r = await env.DB.prepare("UPDATE games SET rend = 1, rev = rev + 1 WHERE id = ? AND status = 'play' AND round = ? AND rend IS NULL").bind(g.id, g.round).run();
        return r.meta.changes > 0;
      }
      return false;
    }
    const r = await env.DB.prepare("UPDATE games SET status = 'reveal', rend = ?, rev = rev + 1, updated = ? WHERE id = ? AND status = 'play' AND round = ?")
      .bind(now + KINDS[kindOf(g)].reveal, now, g.id, g.round).run();
    return r.meta.changes > 0;
  }
  if (g.status === 'reveal' && now >= (g.rend || 0)) {
    await advanceKind(env, g, parse(g.settings, {}), now);
    return true;
  }
  return false;
}
async function advanceKind(env, g, st, now) {
  await saveKindRound(env, g);
  if (g.round >= (st.rounds || KINDS[kindOf(g)].dr)) await finishGame(env, g, now);
  else await startKindRound(env, g, st, now);
}
/* نقاط الجولة تنحفظ مرة وحدة (rounds)، ومجموع كل لاعب ينحسب من الجولات (ما يتكرر لو طلبين وصلوا مع بعض) */
async function saveKindRound(env, g) {
  const { scores } = await kindRound(env, g);
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO rounds (game, round, letter, scores) VALUES (?, ?, ?, ?)').bind(g.id, g.round, g.letter, JSON.stringify(scores)),
    env.DB.prepare('UPDATE players SET score = (SELECT COALESCE(SUM(json_extract(r.scores, \'$."\' || players.id || \'"\')), 0) FROM rounds r WHERE r.game = players.game) WHERE game = ?').bind(g.id)
  ]);
}
/* الجولة الحالية: الإجابات ونقاطها
   سباق الحروف والإيموجي: أول إجابة صحيحة ٣، الثانية ٢، والباقي ١.
   كلمة السر: الحل بمحاولة وحدة ٦ نقاط، وتنقص نقطة مع كل محاولة، وأسرع واحد حلّها +١. */
async function kindRound(env, g) {
  const kind = kindOf(g);
  const [ps, mv, vt] = await Promise.all([
    env.DB.prepare('SELECT id, gone FROM players WHERE game = ? AND gone <> 2 ORDER BY ord').bind(g.id).all(),
    env.DB.prepare('SELECT player, n, txt, res, t FROM moves WHERE game = ? AND round = ? ORDER BY t, n').bind(g.id, g.round).all(),
    env.DB.prepare('SELECT player, voter FROM votes WHERE game = ? AND round = ? AND cat = 0 AND v = 0').bind(g.id, g.round).all()
  ]);
  const players = ps.results || [], moves = mv.results || [], votes = vt.results || [];
  const active = players.filter((p) => !p.gone).length;
  const scores = {}; players.forEach((p) => { scores[p.id] = 0; });
  if (kind === 'word') {
    const by = {};
    for (const m of moves) (by[m.player] = by[m.player] || []).push(m);
    const res = Object.keys(by).map((pid) => {
      const rows = by[pid].sort((a, b) => a.n - b.n), win = rows.find((m) => m.res === '2222');
      return { pid, rows, solved: !!win, tries: win ? win.n : rows.length, t: win ? win.t : null, pts: win ? 7 - win.n : 0 };
    });
    const solved = res.filter((r) => r.solved).sort((a, b) => a.t - b.t);
    if (solved[0]) { solved[0].pts += 1; solved[0].fast = true; }
    res.forEach((r) => { scores[r.pid] = r.pts; });
    return { kind, scores, word: res, moves };
  }
  const rej = {};
  for (const v of votes) (rej[v.player] = rej[v.player] || []).push(v.voter);
  // كلمة مو في القاموس تنحسب إلا إذا رفضها نص اللاعبين الثانيين أو أكثر
  const need = Math.max(1, Math.ceil((Math.max(2, active) - 1) / 2));
  let place = 0;
  const answers = moves.filter((m) => m.n === 0).map((m) => {
    const r = rej[m.player] || [], valid = m.res === '1' || r.length < need;
    const pts = valid ? Math.max(1, 3 - place++) : 0;
    scores[m.player] = pts;
    return { pid: m.player, txt: m.txt, ok: m.res === '1', t: m.t, pts, rej: r.length, need, valid, voters: r };
  });
  return { kind, scores, answers, moves };
}
/* اللي يشوفه اللاعب من الجولة (بدون الحل وقت اللعب) */
function publicPrompt(g, now) {
  const kind = kindOf(g), pr = parse(g.prompt, null), reveal = g.status === 'reveal' || g.status === 'done';
  if (!pr) return null;
  if (kind === 'race') return { l: pr.l, c: pr.c };
  if (kind === 'emoji') {
    const E = HD.EMOJI[pr.i] || ['❓', '', ''];
    const half = now >= g.starts_at + (g.ends_at - g.starts_at) / 2;
    return { e: E[0], c: E[1], lens: HD.lens(E[2]), h: half || reveal ? String(E[2]).trim()[0] : null, a: reveal ? E[2] : null };
  }
  return { n: 4, a: reveal ? HD.wshow(pr.w) : null };
}
async function kindState(env, g, now, out) {
  const kind = kindOf(g);
  out.game.prompt = publicPrompt(g, now);
  out.game.rend = g.status === 'reveal' ? g.rend : null;
  if (g.status !== 'play' && g.status !== 'reveal') return;
  const kr = await kindRound(env, g);
  if (kind === 'word') {
    const mine = kr.moves.filter((m) => m.player === g.pid).sort((a, b) => a.n - b.n);
    out.mine = mine.map((m) => ({ w: m.txt, p: m.res }));
    // الباقين: الألوان بس، بدون الحروف (إلا بعد ما تخلص الجولة)
    const prog = {};
    for (const m of kr.moves.slice().sort((a, b) => a.n - b.n)) (prog[m.player] = prog[m.player] || []).push(g.status === 'reveal' ? { p: m.res, w: m.txt } : { p: m.res });
    out.prog = prog;
    if (g.status === 'reveal') out.reveal = { word: kr.word.map((r) => ({ pid: r.pid, solved: r.solved, tries: r.tries, pts: r.pts, fast: !!r.fast })) };
    return;
  }
  const mine = kr.moves.find((m) => m.player === g.pid && m.n === 0);
  out.mine = mine ? { txt: mine.txt, ok: mine.res === '1', t: mine.t } : null;
  if (g.status === 'reveal') {
    const pr = parse(g.prompt, {});
    let ex = [];
    if (kind === 'race') {
      const said = new Set(kr.answers.map((a) => norm(a.txt)));
      ex = HD.words(pr.c, pr.l).filter((w) => !said.has(norm(w)));
      for (let i = ex.length - 1; i > 0; i--) { const j = rndInt(i + 1); [ex[i], ex[j]] = [ex[j], ex[i]]; }
      ex = ex.slice(0, 4);
    }
    out.reveal = { answers: kr.answers.map((a) => ({ pid: a.pid, txt: a.txt, ok: a.ok, t: a.t, pts: a.pts, rej: a.rej, need: a.need, valid: a.valid, mine: a.voters.includes(g.pid) })), examples: ex };
  }
}

async function startRound(env, g, st, now) {
  const used = g.used || '';
  const pool = (EASY + (st.hard ? HARD : '')).split('').filter((ch) => !used.includes(ch));
  if (!pool.length) return finishGame(env, g, now);
  const letter = pool[rndInt(pool.length)];
  const starts = now + SPIN_MS, ends = starts + (st.time || 90) * 1000;
  const r = await env.DB.prepare("UPDATE games SET status = 'play', round = round + 1, letter = ?, used = used || ?, starts_at = ?, ends_at = ?, stop_by = NULL, stop_at = NULL, rcat = 0, rev = rev + 1, updated = ? WHERE id = ? AND status = ? AND round = ?")
    .bind(letter, letter, starts, ends, now, g.id, g.status, g.round).run();
  if (r.meta.changes) await env.DB.prepare('UPDATE players SET done = 0 WHERE game = ?').bind(g.id).run();
}

/* إغلاق الكتابة: خلص الوقت (مع وقت الصغار الإضافي) أو الكل سلّم */
async function maybeClose(env, g, now) {
  if (!g || g.status !== 'play') return false;
  const ps = (await env.DB.prepare('SELECT extra, done FROM players WHERE game = ? AND gone = 0').bind(g.id).all()).results || [];
  const base = g.stop_at ? Math.min(g.ends_at, g.stop_at + STOP_MS) : g.ends_at;
  const last = ps.reduce((m, p) => Math.max(m, base + (p.extra || 0) * 1000), base);
  // كل لاعب يا سلّم يا خلص وقته
  const allDone = ps.length > 0 && ps.every((p) => p.done || now > base + (p.extra || 0) * 1000 + GRACE_MS);
  if (!allDone && now <= last + GRACE_MS) return false;
  const r = await env.DB.prepare("UPDATE games SET status = 'review', rcat = 0, rev = rev + 1, updated = ? WHERE id = ? AND status = 'play' AND round = ?").bind(now, g.id, g.round).run();
  return r.meta.changes > 0;
}

/* اعتماد نتيجة الجولة: تنحفظ نقاط كل إجابة ومجموع كل لاعب */
async function finalizeRound(env, g, st, now) {
  const DB = env.DB;
  const r = await DB.prepare("UPDATE games SET status = 'score', rev = rev + 1, updated = ? WHERE id = ? AND status = 'review' AND round = ?").bind(now, g.id, g.round).run();
  if (!r.meta.changes) return;
  const { ps, ans, votes } = await roundData(env, g);
  const sc = scoreRound(g.letter, st.cats || [], ps, ans, votes);
  const w = [DB.prepare('INSERT OR REPLACE INTO rounds (game, round, letter, scores) VALUES (?, ?, ?, ?)').bind(g.id, g.round, g.letter, JSON.stringify(sc.totals))];
  for (const pid in sc.totals) if (sc.totals[pid]) w.push(DB.prepare('UPDATE players SET score = score + ? WHERE id = ?').bind(sc.totals[pid], pid));
  for (const a of ans) {
    const per = sc.per[a.player];
    if (per) w.push(DB.prepare('UPDATE answers SET res = ? WHERE game = ? AND round = ? AND player = ?').bind(JSON.stringify(per.map((e) => [e.st, e.pts])), g.id, g.round, a.player));
  }
  await DB.batch(w);
}

async function finishGame(env, g, now) {
  const ps = (await env.DB.prepare('SELECT id, name, color, score, gone FROM players WHERE game = ? AND gone <> 2 ORDER BY score DESC, ord').bind(g.id).all()).results || [];
  let rank = 0, prev = null;
  const players = ps.map((p, i) => { if (p.score !== prev) { rank = i + 1; prev = p.score; } return { id: p.id, name: p.name, color: p.color, score: p.score, rank }; });
  const rounds = await env.DB.prepare('SELECT COUNT(*) n FROM rounds WHERE game = ?').bind(g.id).first();
  const results = { players, rounds: rounds.n, winners: players.filter((p) => p.rank === 1 && p.score > 0).map((p) => p.name) };
  await env.DB.prepare("UPDATE games SET status = 'done', finished = ?, results = ?, rev = rev + 1, updated = ? WHERE id = ? AND status <> 'done'")
    .bind(now, JSON.stringify(results), now, g.id).run();
  await env.DB.prepare('UPDATE games SET grp = (SELECT f.grp FROM players p JOIN profiles f ON f.id = p.prof WHERE p.game = ?1 AND f.grp IS NOT NULL GROUP BY f.grp HAVING COUNT(DISTINCT f.id) >= 2 LIMIT 1) WHERE id = ?1 AND grp IS NULL').bind(g.id).run();
  await starsForGame(env, g.id, now);
}

/* ===================== نقاطي: النجوم ⭐ ورمز اللاعب ===================== */
const HL = 'ABCDEFGHJKLMNPQRSTUVWXYZ';   // بدون I و O عشان ما تلخبط مع ١ و٠
async function newHandle(env) {   // رمز اللاعب العام مثل HARF-AC-2641 (مو للاسترجاع)
  for (let i = 0; i < 30; i++) {
    const h = 'HARF-' + HL[rndInt(HL.length)] + HL[rndInt(HL.length)] + '-' + String(1000 + rndInt(9000));
    if (!(await env.DB.prepare('SELECT id FROM profiles WHERE handle = ?').bind(h).first())) return h;
  }
  throw new Error('handle');
}
async function ensureHandle(env, prof) {
  if (prof.handle) return prof.handle;
  const h = await newHandle(env);
  await env.DB.prepare('UPDATE profiles SET handle = ? WHERE id = ? AND handle IS NULL').bind(h, prof.id).run();
  const r = await env.DB.prepare('SELECT handle FROM profiles WHERE id = ?').bind(prof.id).first();
  prof.handle = r && r.handle;
  return prof.handle;
}
/* نجوم لعبة جماعية خلصت: لكل لاعب مربوط بملف، حسب ترتيبه */
async function starsForGame(env, gid, now) {
  const g = await env.DB.prepare('SELECT id, status, finished, results FROM games WHERE id = ?').bind(gid).first();
  if (!g || g.status !== 'done') return;
  const res = parse(g.results, null);
  if (!res || !res.rounds) return;
  const ps = (await env.DB.prepare('SELECT id, score, prof FROM players WHERE game = ? AND gone <> 2').bind(gid).all()).results || [];
  const top = Math.max(0, ...ps.map((p) => p.score)), seen = new Set(), w = [];
  for (const p of ps) {
    if (!p.prof || seen.has(p.prof)) continue;
    seen.add(p.prof);
    const rank = 1 + ps.filter((x) => x.score > p.score).length;
    w.push(env.DB.prepare('INSERT OR REPLACE INTO pstars (prof, k, stars, t) VALUES (?, ?, ?, ?)').bind(p.prof, 'g:' + gid, HD.rankStars(rank, ps.length, top), g.finished || now));
  }
  if (w.length) await env.DB.batch(w);
}
/* نجوم اللعب لحالك وكلمة اليوم (من اللي يرفعه الجهاز في ملفه) */
function paperStars(DB, prof, pid, data, now) {
  let d; try { d = JSON.parse(data); } catch (e) { return []; }
  const w = [];
  if (pid === 'wstats') {
    for (const [day, tries] of Object.entries((d && d.days) || {}).slice(-400)) {
      const n = HD.wordStars(tries), dn = +day;
      if (n && dn > 20000 && dn < 40000) w.push(DB.prepare('INSERT OR REPLACE INTO pstars (prof, k, stars, t) VALUES (?, ?, ?, ?)').bind(prof, 'd:' + dn, n, dn * 864e5 + 9 * 3600e3));
    }
  } else if (d && d.solo && (d.kind === 'snake' || d.kind === 'rocket')) {
    w.push(DB.prepare('INSERT OR REPLACE INTO pstars (prof, k, stars, t) VALUES (?, ?, ?, ?)').bind(prof, 's:' + pid, HD.snakeStars(d.wordsN), +d.finished || now));
  } else if (d && d.solo && d.kind === 'badge' && HD.BADGES[d.b] && pid === 'b-' + d.b) {
    w.push(DB.prepare('INSERT OR REPLACE INTO pstars (prof, k, stars, t) VALUES (?, ?, ?, ?)').bind(prof, 's:' + pid, HD.BADGES[d.b], +d.finished || now));
  } else if (d && d.solo && HD.KIDK[d.kind]) {
    const n = HD.kidStars(d.kind, d.done, d.miss);
    if (n) w.push(DB.prepare('INSERT OR REPLACE INTO pstars (prof, k, stars, t) VALUES (?, ?, ?, ?)').bind(prof, 's:' + pid, n, +d.finished || now));
  } else if (d && d.solo && Array.isArray(d.players)) {
    const me = d.players.find((p) => !p.bot), bot = d.players.find((p) => p.bot);
    if (me && bot) w.push(DB.prepare('INSERT OR REPLACE INTO pstars (prof, k, stars, t) VALUES (?, ?, ?, ?)').bind(prof, 's:' + pid, HD.soloStars(d.lv, +me.score || 0, +bot.score || 0), +d.finished || now));
  }
  return w;
}
/* الصدارة: أنا + اللي لعبت معهم + أفراد قروبي + اللي أضفتهم برمزهم */
async function boardData(env, prof, now) {
  const DB = env.DB, rel = {};
  const handle = await ensureHandle(env, prof);
  const [co, gr, fr] = await Promise.all([
    DB.prepare('SELECT DISTINCT p2.prof id FROM players p1 JOIN players p2 ON p2.game = p1.game WHERE p1.prof = ?1 AND p2.prof IS NOT NULL AND p2.prof <> ?1 LIMIT 60').bind(prof.id).all(),
    prof.grp ? DB.prepare('SELECT id FROM profiles WHERE grp = ? AND id <> ?').bind(prof.grp, prof.id).all() : Promise.resolve({ results: [] }),
    DB.prepare('SELECT friend id FROM pfriends WHERE prof = ? LIMIT 60').bind(prof.id).all()
  ]);
  for (const r of co.results || []) rel[r.id] = 'played';
  for (const r of fr.results || []) if (!rel[r.id]) rel[r.id] = 'friend';
  for (const r of gr.results || []) rel[r.id] = 'group';
  const friends = new Set((fr.results || []).map((r) => r.id));
  const ids = [prof.id].concat(Object.keys(rel).map(Number)).slice(0, 90);
  const rows = (await DB.prepare('SELECT p.id, p.name, p.color, p.handle, COALESCE(SUM(s.stars), 0) stars, COALESCE(SUM(CASE WHEN s.t >= ? THEN s.stars ELSE 0 END), 0) week, COUNT(s.k) n FROM profiles p LEFT JOIN pstars s ON s.prof = p.id WHERE p.id IN (' + ids.map(() => '?').join(',') + ') GROUP BY p.id')
    .bind(now - 7 * 864e5, ...ids).all()).results || [];
  return {
    now, handle,
    board: rows.map((r) => ({ id: r.id, name: r.name || '؟', color: r.color || 0, handle: r.handle || '', stars: r.stars, week: r.week, n: r.n, me: r.id === prof.id, rel: rel[r.id] || null, friend: friends.has(r.id) }))
      .sort((a, b) => b.stars - a.stars)
  };
}

/* ===================== ملفي وقروب اللعب ===================== */
async function profByTok(env, tok) {
  tok = String(tok || '');
  if (tok.length < 20) return null;
  return env.DB.prepare('SELECT * FROM profiles WHERE tok = ?').bind(tok).first();
}
const digits = (s) => String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g, '');
async function newCode(env) {   // ٨ أرقام، ما تتكرر بين الملفات والقروبات
  for (let i = 0; i < 20; i++) {
    const c = String(10000000 + rndInt(90000000));
    const a = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM profiles WHERE code = ?1) + (SELECT COUNT(*) FROM pgroups WHERE code = ?1) n').bind(c).first();
    if (!a.n) return c;
  }
  throw new Error('code');
}
/* يرفع الجهاز ألعابه القديمة (بمفتاح اللاعب كإثبات) وألعاب الورقة */
async function syncProfile(env, prof, b, now) {
  const DB = env.DB, w = [];
  const games = (Array.isArray(b.games) ? b.games : []).slice(0, 300);
  for (const x of games) {
    const r = await DB.prepare('SELECT id FROM players WHERE game = ? AND token = ?').bind(+x.g || 0, String(x.t || '')).first();
    if (!r) continue;
    w.push(DB.prepare('INSERT OR IGNORE INTO pgames (prof, game, player, token) VALUES (?, ?, ?, ?)').bind(prof.id, +x.g, r.id, String(x.t)));
    w.push(DB.prepare('UPDATE players SET prof = ? WHERE id = ? AND prof IS NULL').bind(prof.id, r.id));
  }
  for (const x of (Array.isArray(b.paper) ? b.paper : []).slice(0, 300)) {
    const pid = clip(x.pid, 40), data = String(x.data || '');
    if (!pid || data.length > 20000) continue;
    w.push(DB.prepare('INSERT INTO ppaper (prof, pid, data, updated) VALUES (?, ?, ?, ?) ON CONFLICT(prof, pid) DO UPDATE SET data = excluded.data, updated = excluded.updated').bind(prof.id, pid, data, now));
    w.push(...paperStars(DB, prof.id, pid, data, now));
  }
  const me = cleanPlayer({ name: b.name, color: b.color });
  // جهاز دخل للتو ولم يستلم اسمه بعد: لا يغيّر الاسم ولا اللون (الشخصية مضمّنة في اللون)
  w.push(DB.prepare('UPDATE profiles SET seen = ?, name = COALESCE(NULLIF(?, \'\'), name), color = CASE WHEN ? = \'\' THEN color ELSE ? END WHERE id = ?').bind(now, me.name, me.name || '', me.color, prof.id));
  for (let i = 0; i < w.length; i += 90) await DB.batch(w.slice(i, i + 90));
  if (prof.grp) await tagGroupGames(env, prof.grp);
  // نجوم الألعاب اللي انربطت الحين وما انحسبت لهالملف
  const gids = games.map((x) => +x.g).filter(Boolean);
  if (gids.length) {
    const todo = (await DB.prepare("SELECT p.game FROM players p JOIN games g ON g.id = p.game WHERE p.prof = ? AND g.status = 'done' AND NOT EXISTS (SELECT 1 FROM pstars s WHERE s.prof = p.prof AND s.k = 'g:' || p.game) LIMIT 60").bind(prof.id).all()).results || [];
    for (const r of todo) await starsForGame(env, r.game, now);
  }
}
/* استرجاع: ملف هالجهاز يندمج في الملف اللي رمزه انكتب، والقديم ينحذف */
async function mergeProfiles(env, from, to) {
  const DB = env.DB;
  await DB.batch([
    DB.prepare('INSERT OR IGNORE INTO pgames (prof, game, player, token) SELECT ?, game, player, token FROM pgames WHERE prof = ?').bind(to.id, from.id),
    DB.prepare('DELETE FROM pgames WHERE prof = ?').bind(from.id),
    DB.prepare('INSERT OR IGNORE INTO ppaper (prof, pid, data, updated) SELECT ?, pid, data, updated FROM ppaper WHERE prof = ?').bind(to.id, from.id),
    DB.prepare('DELETE FROM ppaper WHERE prof = ?').bind(from.id),
    DB.prepare('UPDATE players SET prof = ? WHERE prof = ?').bind(to.id, from.id),
    DB.prepare('INSERT OR REPLACE INTO pstars (prof, k, stars, t) SELECT ?, k, stars, t FROM pstars WHERE prof = ?').bind(to.id, from.id),
    DB.prepare('DELETE FROM pstars WHERE prof = ?').bind(from.id),
    DB.prepare('INSERT OR IGNORE INTO pfriends (prof, friend, created) SELECT ?, friend, created FROM pfriends WHERE prof = ? AND friend <> ?').bind(to.id, from.id, to.id),
    DB.prepare('INSERT OR IGNORE INTO pfriends (prof, friend, created) SELECT prof, ?, created FROM pfriends WHERE friend = ? AND prof <> ?').bind(to.id, from.id, to.id),
    DB.prepare('DELETE FROM pfriends WHERE prof = ?1 OR friend = ?1').bind(from.id),
    DB.prepare('UPDATE profiles SET grp = COALESCE(grp, ?) WHERE id = ?').bind(from.grp, to.id),
    DB.prepare('UPDATE pgroups SET owner = ? WHERE owner = ?').bind(to.id, from.id),
    DB.prepare('DELETE FROM profiles WHERE id = ?').bind(from.id)
  ]);
}
/* الألعاب اللي لعبها اثنين أو أكثر من أفراد القروب تنضاف لسجله */
async function tagGroupGames(env, grp) {
  if (!grp) return;
  await env.DB.prepare('UPDATE games SET grp = ?1 WHERE grp IS NULL AND id IN (SELECT p.game FROM players p JOIN profiles f ON f.id = p.prof WHERE f.grp = ?1 GROUP BY p.game HAVING COUNT(DISTINCT f.id) >= 2)').bind(grp).run();
}
async function liveGames(env, prof, now) {
  if (!prof.grp) return [];
  const rows = (await env.DB.prepare("SELECT g.id, g.name, g.code, g.status, g.round, g.settings, g.locked, g.kind, (SELECT COUNT(*) FROM players p WHERE p.game = g.id AND p.gone = 0) players, (SELECT player FROM pgames WHERE prof = ?1 AND game = g.id LIMIT 1) mine, (SELECT name FROM players p WHERE p.id = g.host) hostname FROM games g WHERE g.grp = ?2 AND g.status <> 'done' AND g.updated > ?3 ORDER BY g.id DESC LIMIT 5")
    .bind(prof.id, prof.grp, now - LIVE_MS).all()).results || [];
  return rows.map((r) => ({ id: r.id, name: r.name, code: r.code, status: r.status, round: r.round, rounds: parse(r.settings, {}).rounds, players: r.players, mine: r.mine || null, host: r.hostname, locked: !!r.locked, kind: KINDS[r.kind] ? r.kind : 'harf' }));
}
/* كل بيانات «ملفي»: ألعابي وألعاب القروب والورقة والقروب نفسه */
async function meData(env, prof, now) {
  const DB = env.DB;
  const sel = 'FROM games g WHERE g.id IN (SELECT game FROM pgames WHERE prof = ?1) OR (?2 IS NOT NULL AND g.grp = ?2)';
  const cols = 'SELECT g.id, g.name, g.status, g.round, g.letter, g.created, g.updated, g.finished, g.results, g.settings, g.grp, g.host, g.code, g.used, g.kind ';
  let rows = (await DB.prepare(cols + sel + ' ORDER BY g.id DESC LIMIT 300').bind(prof.id, prof.grp).all()).results || [];
  // ألعاب وقفت أكثر من ١٢ ساعة بدون ما تكمل: تنقفل وتنحسب نتيجتها على الجولات اللي خلصت
  const idle = rows.filter((r) => r.status !== 'done' && (r.updated || 0) < now - IDLE_GAME).slice(0, 10);
  for (const r of idle) {
    const full = await DB.prepare('SELECT *, NULL AS pid FROM games WHERE id = ?').bind(r.id).first();
    if (full.status === 'review') await finalizeRound(env, full, parse(full.settings, {}), now);
    if (full.status === 'reveal') await saveKindRound(env, full);
    await finishGame(env, await DB.prepare('SELECT * FROM games WHERE id = ?').bind(r.id).first(), now);
  }
  if (idle.length) rows = (await DB.prepare(cols + sel + ' ORDER BY g.id DESC LIMIT 300').bind(prof.id, prof.grp).all()).results || [];
  const [links, pls, paper] = await Promise.all([
    DB.prepare('SELECT game, player, token FROM pgames WHERE prof = ?').bind(prof.id).all(),
    DB.prepare('SELECT p.game, p.id, p.name, p.color, p.score, p.prof FROM players p WHERE p.gone <> 2 AND p.game IN (SELECT g.id ' + sel + ')').bind(prof.id, prof.grp).all(),
    DB.prepare('SELECT pid, data FROM ppaper WHERE prof = ? ORDER BY updated DESC LIMIT 300').bind(prof.id).all()
  ]);
  const lk = {}; for (const l of links.results || []) lk[l.game] = l;
  const pg = {}; for (const p of pls.results || []) (pg[p.game] = pg[p.game] || []).push({ id: p.id, name: p.name, color: p.color, score: p.score, prof: p.prof });
  const games = rows.map((r) => {
    const res = parse(r.results, null), st = parse(r.settings, {});
    return {
      g: r.id, t: lk[r.id] ? lk[r.id].token : null, me: lk[r.id] ? lk[r.id].player : null, name: r.name, status: r.status, round: r.round,
      rounds: res ? res.rounds : r.round, created: r.created, finished: r.finished, updated: r.updated, grp: r.grp, letters: KINDS[r.kind] ? '' : r.used || '', kind: KINDS[r.kind] ? r.kind : 'harf',
      host: !!(lk[r.id] && lk[r.id].player === r.host), winners: res ? res.winners : [], settings: st, code: r.status === 'done' ? null : r.code,
      players: pg[r.id] || []
    };
  });
  let group = null;
  if (prof.grp) {
    const gr = await DB.prepare('SELECT * FROM pgroups WHERE id = ?').bind(prof.grp).first();
    const mem = (await DB.prepare('SELECT id, name, color, seen, handle FROM profiles WHERE grp = ? ORDER BY created').bind(prof.grp).all()).results || [];
    if (gr) {
      // بطل القروب: عدد مرات الفوز لكل فرد في ألعاب القروب اللي كملت
      const champ = {};
      for (const m of mem) champ[m.id] = { prof: m.id, name: m.name, color: m.color, wins: 0, games: 0, points: 0 };
      for (const gm of games) {
        if (gm.grp !== gr.id || gm.status !== 'done') continue;
        const top = Math.max(0, ...gm.players.map((x) => x.score));
        const seen = new Set();
        for (const pl of gm.players) {
          const c = champ[pl.prof]; if (!c || seen.has(pl.prof)) continue;
          seen.add(pl.prof); c.games++; c.points += pl.score; if (top > 0 && pl.score === top) c.wins++;
        }
      }
      group = { id: gr.id, name: gr.name, code: gr.code, owner: gr.owner === prof.id, created: gr.created,
        members: mem.map((m) => ({ id: m.id, name: m.name, color: m.color, handle: m.handle || '', me: m.id === prof.id, on: now - (m.seen || 0) < 5 * 60e3, owner: m.id === gr.owner })),
        champ: Object.values(champ).sort((a, b) => b.wins - a.wins || b.points - a.points) };
    }
  }
  return {
    now, profile: { id: prof.id, code: prof.code, name: prof.name, color: prof.color, handle: await ensureHandle(env, prof), pin: prof.pin ? String(prof.pin).split(':')[0] : '' }, group, games,
    paper: (paper.results || []).map((x) => ({ pid: x.pid, data: x.data })), live: await liveGames(env, prof, now)
  };
}

/* ===================== الحالة الكاملة ===================== */
async function fullState(env, g, now) {
  const st = parse(g.settings, {});
  const ps = (await env.DB.prepare('SELECT id, name, color, extra, score, gone, done, seen FROM players WHERE game = ? ORDER BY ord').bind(g.id).all()).results || [];
  const out = {
    now, rev: g.rev, me: g.pid, left: g.pgone === 1,
    game: {
      id: g.id, name: g.name, code: g.status === 'done' ? null : g.code, status: g.status, settings: st, round: g.round, letter: g.letter, used: g.used || '',
      starts_at: g.starts_at, ends_at: g.ends_at, stop_by: g.stop_by, stop_at: g.stop_at, stop_ms: STOP_MS, rcat: g.rcat, host: g.host, locked: !!g.locked,
      created: g.created, finished: g.finished, kind: kindOf(g)
    },
    players: ps.map((p) => ({ id: p.id, name: p.name, color: p.color, extra: p.extra, score: p.score, gone: p.gone, done: p.done, on: now - (p.seen || 0) < ONLINE_MS }))
  };
  if (kindOf(g) !== 'harf') {
    out.game.letter = null; out.game.used = '';   // فيها الحل (الإيموجي وكلمة السر)، ما تطلع للأجهزة
    await kindState(env, g, now, out);
    if (g.status === 'reveal' || g.status === 'done') {
      out.rounds = ((await env.DB.prepare('SELECT round, letter, scores FROM rounds WHERE game = ? ORDER BY round').bind(g.id).all()).results || [])
        .map((r) => ({ round: r.round, letter: r.letter, scores: parse(r.scores, {}) }));
    }
    if (g.status === 'done') out.results = parse(g.results, null);
    return out;
  }
  if (g.status === 'play') {
    const a = await env.DB.prepare('SELECT txt FROM answers WHERE game = ? AND round = ? AND player = ?').bind(g.id, g.round, g.pid).first();
    out.mine = a ? parse(a.txt, []) : [];
  }
  if (g.status === 'review' || g.status === 'score') {
    const { ps: rp, ans, votes } = await roundData(env, g);
    const sc = scoreRound(g.letter, st.cats || [], rp, ans, votes);
    const mv = {};
    for (const v of votes) if (v.voter === g.pid) mv[v.player + '|' + v.cat] = v.v;
    for (const pid in sc.per) sc.per[pid].forEach((e) => { delete e.n; });
    out.review = sc.per; out.roundTotals = sc.totals; out.myVotes = mv;
  }
  if (g.status === 'score' || g.status === 'done') {
    out.rounds = ((await env.DB.prepare('SELECT round, letter, scores FROM rounds WHERE game = ? ORDER BY round').bind(g.id).all()).results || [])
      .map((r) => ({ round: r.round, letter: r.letter, scores: parse(r.scores, {}) }));
  }
  if (g.status === 'done') out.results = parse(g.results, null);
  return out;
}

async function roundData(env, g) {
  const [ps, ans, votes] = await Promise.all([
    env.DB.prepare('SELECT id, gone FROM players WHERE game = ? AND gone <> 2 ORDER BY ord').bind(g.id).all(),
    env.DB.prepare('SELECT player, txt FROM answers WHERE game = ? AND round = ?').bind(g.id, g.round).all(),
    env.DB.prepare('SELECT player, cat, voter, v FROM votes WHERE game = ? AND round = ?').bind(g.id, g.round).all()
  ]);
  const a = (ans.results || []).map((r) => ({ player: r.player, txt: parse(r.txt, []) }));
  const has = new Set(a.map((x) => x.player));
  return { ps: (ps.results || []).filter((p) => !p.gone || has.has(p.id)), ans: a, votes: votes.results || [] };
}

/* ===================== التصحيح والنقاط =====================
   فريدة ١٠ · مكررة ٥ · فاضية أو غلط صفر.
   الإجابة مقبولة إلا إذا اللي رفضوها أكثر من اللي قبلوها، وقرار المضيف يحسم أي شي. */
function scoreRound(letter, cats, ps, ans, votes) {
  const L = norm(letter || '');
  const vmap = {};
  for (const v of votes) (vmap[v.player + '|' + v.cat] = vmap[v.player + '|' + v.cat] || []).push(v);
  const per = {}, totals = {};
  for (const p of ps) { per[p.id] = cats.map(() => ({ t: '', st: 'empty', pts: 0, acc: 0, rej: 0, ovr: null, tie: false })); totals[p.id] = 0; }
  for (const a of ans) if (per[a.player]) per[a.player].forEach((e, i) => { e.t = String(a.txt[i] || ''); });
  for (let c = 0; c < cats.length; c++) {
    const groups = {};
    for (const pid in per) {
      const e = per[pid][c];
      e.n = norm(e.t);
      for (const v of vmap[pid + '|' + c] || []) { if (v.voter === '#') e.ovr = v.v; else if (v.v) e.acc++; else e.rej++; }
      if (!e.n) { e.st = 'empty'; continue; }
      const right = e.n[0] === L;
      let ok;
      if (e.ovr !== null) ok = !!e.ovr;
      else if (!right) ok = false;
      else ok = !(e.rej > e.acc);
      e.tie = right && e.ovr === null && e.rej > 0 && e.rej === e.acc;
      if (!ok) { e.st = !right && e.ovr === null ? 'bad' : 'rej'; continue; }
      (groups[e.n] = groups[e.n] || []).push(e);
    }
    for (const k in groups) for (const e of groups[k]) { e.st = groups[k].length > 1 ? 'dup' : 'uniq'; e.pts = groups[k].length > 1 ? 5 : 10; }
    for (const pid in per) totals[pid] += per[pid][c].pts;
  }
  return { per, totals };
}

/* «الأسد» = «اسد» = «أسد»، و«ة» = «ه»، و«ى» = «ي»، بدون تشكيل */
function norm(s) { return HD.norm(s); }   // «ال» التعريف تنشال، و«أل» من أصل الكلمة تبقى (ألمانيا)

/* ===================== لوحة الإدارة ===================== */
async function stats(env, now) {
  const DAY = 864e5, today0 = Date.parse(new Date(now + 3 * 3600e3).toISOString().slice(0, 10) + 'T00:00:00+03:00');
  const one = (sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const [g, p, live, online, rounds, recent, days, pr] = await Promise.all([
    one("SELECT COUNT(*) total, SUM(created >= ?) today, SUM(created >= ?) week, SUM(status = 'done') done FROM games", today0, now - 7 * DAY),
    one('SELECT COUNT(*) total, SUM(joined >= ?) today FROM players WHERE gone <> 2', today0),
    one("SELECT COUNT(*) n FROM games WHERE status <> 'done' AND updated > ?", now - 10 * 60e3),
    one('SELECT COUNT(*) n FROM players WHERE gone = 0 AND seen > ?', now - ONLINE_MS),
    one('SELECT COUNT(*) n FROM rounds'),
    env.DB.prepare('SELECT g.id, g.name, g.status, g.round, g.created, g.updated, (SELECT COUNT(*) FROM players p WHERE p.game = g.id AND p.gone <> 2) players FROM games g ORDER BY g.id DESC LIMIT 12').all(),
    env.DB.prepare("SELECT day, n FROM daily WHERE k = 'games' ORDER BY day DESC LIMIT 30").all(),
    one('SELECT (SELECT COUNT(*) FROM profiles) profiles, (SELECT COUNT(*) FROM pgroups) groups, (SELECT COUNT(*) FROM profiles WHERE grp IS NOT NULL) inGroups, (SELECT COUNT(*) FROM ppaper) paper')
  ]);
  const kinds = {};
  for (const r of ((await env.DB.prepare("SELECT COALESCE(kind, 'harf') k, COUNT(*) n FROM games GROUP BY k").all()).results || [])) kinds[r.k] = r.n;
  const total = g.total || 0, players = p.total || 0;
  return {
    subs: 0, games: total, gamesToday: g.today || 0, gamesWeek: g.week || 0, finished: g.done || 0, liveGames: live.n || 0,
    players, playersToday: p.today || 0, online: online.n || 0, rounds: rounds.n || 0, avgPlayers: total ? Math.round(players / total * 10) / 10 : 0,
    recent: recent.results || [], daily: days.results || [],
    profiles: pr.profiles || 0, groups: pr.groups || 0, inGroups: pr.inGroups || 0, paper: pr.paper || 0, kinds
  };
}

/* مفتاح الإدارة: ADMIN_KEY هنا إن وُجد، وإلا نتأكد منه عند siraj-api (نفس المفتاح لكل خوادم ومض آرك) */
const normKey = (k) => String(k || '').replace(/[٠-٩]/g, (x) => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[۰-۹]/g, (x) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(x)).replace(/\s+/g, '');
const adminOk = new Map();
async function isAdmin(req, env) {
  let k = req.headers.get('X-Admin-Key') || (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  try { k = decodeURIComponent(k); } catch (e) {}
  const a = normKey(k);
  if (!a) return false;
  if (env.ADMIN_KEY) {
    const b = normKey(env.ADMIN_KEY);
    if (a.length !== b.length) return false;
    let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return r === 0;
  }
  const h = await sha('adm:' + a), hit = adminOk.get(h);
  if (hit && hit > Date.now()) return true;
  try {
    // Cloudflare يمنع خادم يكلّم خادم ثاني على workers.dev بـ fetch العادي، فنستخدم الربط المباشر SIRAJ
    const r = env.SIRAJ ? await env.SIRAJ.fetch('https://siraj-api/stats', { headers: { Authorization: 'Bearer ' + encodeURIComponent(a) } }) : null;
    if (r && r.ok) { adminOk.set(h, Date.now() + 10 * 60e3); return true; }
  } catch (e) {}
  return false;
}
/* قفل مؤقت بعد محاولات خاطئة كثيرة (مثل نَبْض) */
const AF = { ipMax: 20, ipLock: 30 * 60e3, allMax: 100, allLock: 15 * 60e3, win: 36e5 };
async function adminGate(req, db, check) {
  const now = Date.now();
  const raw = (req.headers.get('X-Admin-Key') || req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!raw) return 'bad';
  const ip = (await sha('af:' + (req.headers.get('CF-Connecting-IP') || 'local'))).slice(0, 24);
  await db.prepare('CREATE TABLE IF NOT EXISTS afail (ip TEXT PRIMARY KEY, n INTEGER, last INTEGER, lock INTEGER)').run();
  const rows = (await db.prepare("SELECT ip, n, last, lock FROM afail WHERE ip IN (?, '*')").bind(ip).all()).results || [];
  if (rows.some((r) => r.lock > now)) return 'locked';
  if (await check()) {
    if (rows.some((r) => r.ip === ip)) await db.prepare('DELETE FROM afail WHERE ip = ?').bind(ip).run();
    return 'ok';
  }
  const st = [];
  for (const [k, max, lock] of [[ip, AF.ipMax, AF.ipLock], ['*', AF.allMax, AF.allLock]]) {
    const r = rows.find((x) => x.ip === k);
    const n = (r && r.last > now - AF.win ? r.n : 0) + 1;
    st.push(db.prepare('INSERT INTO afail (ip, n, last, lock) VALUES (?, ?, ?, ?) ON CONFLICT(ip) DO UPDATE SET n = excluded.n, last = excluded.last, lock = excluded.lock')
      .bind(k, n >= max ? 0 : n, now, n >= max ? now + lock : 0));
  }
  await db.batch(st);
  return 'bad';
}
async function sha(s) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ===================== أدوات ===================== */
async function auth(env, gid, tok) {
  if (!gid || !tok) return null;
  return env.DB.prepare('SELECT g.*, p.id AS pid, p.seen AS pseen, p.gone AS pgone, h.seen AS hseen, h.gone AS hgone FROM games g JOIN players p ON p.game = g.id AND p.token = ?1 LEFT JOIN players h ON h.id = g.host WHERE g.id = ?2')
    .bind(tok, gid).first();
}
async function authById(env, gid, pid) {
  return env.DB.prepare('SELECT g.*, p.id AS pid, p.seen AS pseen, p.gone AS pgone, h.seen AS hseen, h.gone AS hgone FROM games g JOIN players p ON p.game = g.id AND p.id = ?1 LEFT JOIN players h ON h.id = g.host WHERE g.id = ?2')
    .bind(pid, gid).first();
}

function cleanSettings(s, kind) {
  s = s || {};
  if (KINDS[kind]) {
    const k = KINDS[kind];
    return { rounds: k.rounds.includes(+s.rounds) ? +s.rounds : k.dr, time: k.times.includes(+s.time) ? +s.time : k.dt };
  }
  let cats = Array.isArray(s.cats) ? s.cats.map((c) => clip(c, 20)).filter(Boolean) : [];
  cats = cats.filter((c, i) => cats.indexOf(c) === i).slice(0, 8);
  if (cats.length < 3) cats = ['اسم', 'حيوان', 'نبات', 'جماد', 'بلاد'];
  return {
    cats,
    rounds: ROUNDS.includes(+s.rounds) ? +s.rounds : 5,
    time: TIMES.includes(+s.time) ? +s.time : 90,
    mode: s.mode === 'time' ? 'time' : 'stop',
    hard: !!s.hard
  };
}
function cleanPlayer(p) {
  p = p || {};
  const c = +p.color;
  // اللون (0–11) + الشخصية والإكسسوار مضمّنة فيه: لون + 12×(حيوان + 16×إكسسوار) — النسخ القديمة تقرأ اللون بباقي القسمة على 12
  return { name: clip(p.name, 20), color: c >= 0 && c < 3072 ? Math.floor(c) : 0 };
}

let schemaReady = false;
const VOICE_L = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
async function sha256hex(s) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
// الرمز السري: ٤ أرقام (n) أو ٤ صور من ١٢ (p) مثل 3,7,0,11
function cleanPin(k, pin) {
  k = k === 'p' ? 'p' : 'n'; pin = String(pin == null ? '' : pin);
  if (k === 'n') return /^\d{4}$/.test(pin) ? { k, pin } : null;
  return /^(?:1[01]|\d)(?:,(?:1[01]|\d)){3}$/.test(pin) ? { k, pin } : null;
}
async function ensureSchema(env) {
  if (schemaReady) return;
  const hadStars = !!(await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'pstars'").first());
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS games (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, name TEXT NOT NULL, host TEXT, status TEXT NOT NULL, settings TEXT NOT NULL, round INTEGER DEFAULT 0, letter TEXT, used TEXT DEFAULT '', starts_at INTEGER, ends_at INTEGER, stop_by TEXT, stop_at INTEGER, rcat INTEGER DEFAULT 0, locked INTEGER DEFAULT 0, rev INTEGER DEFAULT 1, created INTEGER NOT NULL, updated INTEGER, finished INTEGER, results TEXT)"),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS games_code ON games (code)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, game INTEGER NOT NULL, token TEXT NOT NULL, name TEXT NOT NULL, color INTEGER DEFAULT 0, extra INTEGER DEFAULT 0, score INTEGER DEFAULT 0, joined INTEGER, seen INTEGER, gone INTEGER DEFAULT 0, done INTEGER DEFAULT 0, ord INTEGER DEFAULT 0)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS players_game ON players (game)'),
    env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS players_tok ON players (game, token)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS answers (game INTEGER NOT NULL, round INTEGER NOT NULL, player TEXT NOT NULL, txt TEXT, res TEXT, PRIMARY KEY (game, round, player))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS votes (game INTEGER NOT NULL, round INTEGER NOT NULL, player TEXT NOT NULL, cat INTEGER NOT NULL, voter TEXT NOT NULL, v INTEGER NOT NULL, PRIMARY KEY (game, round, player, cat, voter))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS rounds (game INTEGER NOT NULL, round INTEGER NOT NULL, letter TEXT, scores TEXT, PRIMARY KEY (game, round))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS lim (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS daily (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, k))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS profiles (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE, tok TEXT UNIQUE, name TEXT, color INTEGER DEFAULT 0, grp INTEGER, created INTEGER, seen INTEGER)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS profiles_grp ON profiles (grp)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS pgames (prof INTEGER NOT NULL, game INTEGER NOT NULL, player TEXT NOT NULL, token TEXT NOT NULL, PRIMARY KEY (prof, game, player))'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS pgames_game ON pgames (game)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ppaper (prof INTEGER NOT NULL, pid TEXT NOT NULL, data TEXT, updated INTEGER, PRIMARY KEY (prof, pid))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS pgroups (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE, name TEXT NOT NULL, owner INTEGER, created INTEGER)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS moves (game INTEGER NOT NULL, round INTEGER NOT NULL, player TEXT NOT NULL, n INTEGER NOT NULL, txt TEXT, res TEXT, t INTEGER, PRIMARY KEY (game, round, player, n))'),
    // 1.4: النجوم والأصحاب
    env.DB.prepare('CREATE TABLE IF NOT EXISTS pstars (prof INTEGER NOT NULL, k TEXT NOT NULL, stars INTEGER NOT NULL, t INTEGER, PRIMARY KEY (prof, k))'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS pstars_t ON pstars (prof, t)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS pfriends (prof INTEGER NOT NULL, friend INTEGER NOT NULL, created INTEGER, PRIMARY KEY (prof, friend))'),
    // 1.6: أصوات الحروف بصوت الوالدين (لكل مجموعة)
    env.DB.prepare('CREATE TABLE IF NOT EXISTS gvoice (grp INTEGER NOT NULL, l TEXT NOT NULL, d TEXT, t INTEGER, PRIMARY KEY (grp, l))')
  ]);
  // أعمدة جديدة على جداول قديمة (تنضاف مرة وحدة)
  const cols = async (t) => ((await env.DB.prepare('PRAGMA table_info(' + t + ')').all()).results || []).map((c) => c.name);
  if (!(await cols('players')).includes('prof')) await env.DB.prepare('ALTER TABLE players ADD COLUMN prof INTEGER').run();
  const gc = await cols('games');
  if (!gc.includes('grp')) await env.DB.prepare('ALTER TABLE games ADD COLUMN grp INTEGER').run();
  // 1.3: أنواع الألعاب
  if (!gc.includes('kind')) await env.DB.prepare("ALTER TABLE games ADD COLUMN kind TEXT DEFAULT 'harf'").run();
  if (!gc.includes('prompt')) await env.DB.prepare('ALTER TABLE games ADD COLUMN prompt TEXT').run();
  if (!gc.includes('rend')) await env.DB.prepare('ALTER TABLE games ADD COLUMN rend INTEGER').run();
  const pc = await cols('profiles');
  if (!pc.includes('handle')) await env.DB.prepare('ALTER TABLE profiles ADD COLUMN handle TEXT').run();
  // 1.7: الرمز السري (نوعه:ملح:بصمة) وعدد المحاولات الخاطئة ووقت فك القفل
  if (!pc.includes('pin')) await env.DB.prepare('ALTER TABLE profiles ADD COLUMN pin TEXT').run();
  if (!pc.includes('pinf')) await env.DB.prepare('ALTER TABLE profiles ADD COLUMN pinf INTEGER DEFAULT 0').run();
  if (!pc.includes('pinu')) await env.DB.prepare('ALTER TABLE profiles ADD COLUMN pinu INTEGER DEFAULT 0').run();
  await env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS profiles_handle ON profiles (handle)').run();
  // أول مرة: نحسب نجوم كل اللي انلعب قبل (الألعاب الجماعية اللي خلصت، واللعب لحالك وكلمة اليوم)
  if (!hadStars) {
    const now = Date.now();
    const gs = (await env.DB.prepare("SELECT DISTINCT p.game FROM players p JOIN games g ON g.id = p.game WHERE p.prof IS NOT NULL AND g.status = 'done'").all()).results || [];
    for (const r of gs) await starsForGame(env, r.game, now);
    const pp = (await env.DB.prepare('SELECT prof, pid, data FROM ppaper').all()).results || [];
    const w = []; for (const r of pp) w.push(...paperStars(env.DB, r.prof, r.pid, r.data, now));
    for (let i = 0; i < w.length; i += 90) await env.DB.batch(w.slice(i, i + 90));
  }
  await env.DB.batch([
    env.DB.prepare('CREATE INDEX IF NOT EXISTS players_prof ON players (prof)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS games_grp ON games (grp)')
  ]);
  schemaReady = true;
}

async function bump(env, k, max, win, now) {
  const r = await env.DB.prepare('SELECT n, until FROM lim WHERE k = ?').bind(k).first();
  if (r && r.until > now) {
    if (r.n >= max) return false;
    await env.DB.prepare('UPDATE lim SET n = n + 1 WHERE k = ?').bind(k).run();
    return true;
  }
  await env.DB.prepare('INSERT INTO lim (k, n, until) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = 1, until = excluded.until').bind(k, now + win).run();
  return true;
}
async function blocked(env, k, max, now) {
  const r = await env.DB.prepare('SELECT n, until FROM lim WHERE k = ?').bind(k).first();
  return !!(r && r.until > now && r.n >= max);
}
async function daily(env, now, k) {
  const day = new Date(now + 3 * 3600e3).toISOString().slice(0, 10);
  await env.DB.prepare('INSERT INTO daily (day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1').bind(day, k).run();
}

async function body(req) { try { return await req.json(); } catch (e) { return {}; } }
function parse(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }
function clip(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }
function rndInt(n) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
function rnd(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, (b) => (b % 36).toString(36)).join(''); }
function code6() { return String(100000 + rndInt(900000)); }

