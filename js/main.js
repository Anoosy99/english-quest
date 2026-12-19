// Game core: state, input, loop, title, character creation, dialog, HUD, dashboard.
const $ = id => document.getElementById(id);
const ACH = [
  { id: 'first_steps', en: 'First steps', ar: 'أول خطوة', d: 'Walk around the city' },
  { id: 'first_words', en: 'First words', ar: 'أول كلمة', d: 'Talk to someone' },
  { id: 'reader', en: 'Sign reader', ar: 'قارئ اللوحات', d: 'Read all 4 signs' },
  { id: 'first_mail', en: 'Inbox zero', ar: 'أول إيميل', d: 'Read your first email' },
  { id: 'brave_voice', en: 'Brave voice', ar: 'صوت شجاع', d: 'Be understood by speaking' },
  { id: 'writer', en: 'Clear writer', ar: 'كاتب واضح', d: 'Writing score 70+' },
  { id: 'hired', en: 'Hired!', ar: 'توظفت!', d: 'Get your first job offer' },
  { id: 'presenter', en: 'Good student', ar: 'طالب مميز', d: 'Pass your first class' },
  { id: 'traveller', en: 'Passport ready', ar: 'جاهز للسفر', d: 'Check in for your flight' },
  { id: 'driver', en: 'Road trip', ar: 'مشوار', d: 'Drive your car' },
];
const Game = {
  state: null, pause: true, keys: {}, player: null, cam: { x: 0, y: 0 }, scale: 3, vw: 320, vh: 180, mode: 'title', lastStep: 0, walked: 0,
  fresh() {
    return { v: 2, life: null, name: 'Player', gender: 'm', look: { skin: 1, outfit: OUTFITS[0], head: 'shemagh', headColor: HEADC[0], gender: 'm' }, x: 13 * T + 8, y: 15 * T + 12, dir: 0,
      car: { x: 15 * T + 2, y: 15 * T + 2, dir: 0, col: CAR_COLORS[0] }, inCar: false,
      xp: 0, dates: 0, skills: { listen: 0, read: 0, speak: 0, write: 0 }, questStep: 0, missions: {}, m1: null, ach: {}, signsRead: {},
      mistakes: {}, vocab: {}, history: [], arHelp: true, created: Date.now() };
  },
  load() { try { const s = JSON.parse(localStorage.getItem('eq_save')); if (s && s.v === 2 && s.life) { if (!s.car) s.car = this.fresh().car; return s; } } catch (e) { } return null; },
  save() {
    if (!this.state || !this.player) return; const p = this.player, S = this.state;
    S.x = p.x; S.y = p.y; S.dir = p.dir; S.inCar = !!p.inCar; if (p.inCar) { S.car.x = p.x; S.car.y = p.y; S.car.dir = p.dir; }
    localStorage.setItem('eq_save', JSON.stringify(S));
  },

  // ---------- progress ----------
  addXP(n) { this.state.xp += n; this.toast(`+${n} XP`); },
  addDates(n) { this.state.dates += n; SFX.coin(); },
  level() { return Math.floor(this.state.xp / 100) + 1; },
  achieve(id, cond) {
    if (!cond || this.state.ach[id]) return; this.state.ach[id] = Date.now();
    const a = ACH.find(x => x.id === id); this.toast('★ ' + (LANG === 'ar' ? a.ar : a.en)); SFX.coin(); this.save(); this.updateHUD();
  },
  mistake(k) { const m = this.state.mistakes; m[k] = (m[k] || 0) + 1; },
  learn(words) { // simple Leitner boxes: review after 1, 3, 7 days
    const now = Date.now(); words.forEach(w => { const v = this.state.vocab[w] || { box: 0 }; v.box = Math.min(3, v.box + 1); v.next = now + [1, 1, 3, 7][v.box] * 864e5; this.state.vocab[w] = v; });
  },
  toast(msg) { const d = document.createElement('div'); d.textContent = msg; $('toast').appendChild(d); setTimeout(() => d.remove(), 2700); },

  // ---------- HUD ----------
  updateHUD() {
    const S = this.state; if (!S) return;
    $('hud-name').textContent = S.name; $('hud-level').textContent = this.level();
    if (S.life) { const L = S.life; $('hud-clock').textContent = `${dayName(L.day).slice(0, 3)} ${clockStr(L.min)}`; $('hud-dates').textContent = 'SAR ' + L.money.toLocaleString('en'); const u = Life.unread(); $('ph-badge').textContent = u; $('ph-badge').hidden = !u; }
    $('hud-xp').style.width = (S.xp % 100) + '%';
    $('quest-text').textContent = S.life ? Life.goal() : '';
    $('btn-sound').style.opacity = SFX.on ? 1 : 0.45;
    const a = $('hud-avatar').getContext('2d'); a.clearRect(0, 0, 16, 16); drawChar(a, 8, 17, S.look, 0, 0);
  },

  // ---------- dialog ----------
  dq: [], dcb: null, typing: null,
  dialog(lines, cb) { this.dq = lines.slice(); this.dcb = cb || null; this.pause = true; $('dialog').hidden = false; this.nextLine(); },
  nextLine() {
    const L = this.dq.shift();
    if (!L) { $('dialog').hidden = true; Voice.stop(); this.pause = !!(document.querySelector('#phone:not([hidden]),#dash:not([hidden]),#scene:not([hidden])')); const cb = this.dcb; this.dcb = null; cb && cb(); return; }
    $('dlg-choices').innerHTML = (L.choices || []).map((c, i) => `<button class="btn small" data-i="${i}">${esc(c.en)}</button>`).join('');
    $('dlg-choices').querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); const c = L.choices[+b.dataset.i]; this.dq = []; this.dcb = null; $('dialog').hidden = true; Voice.stop(); this.pause = false; SFX.blip(); c.fn(); });
    this.cur = L; $('dlg-who').textContent = L.who; $('dlg-ar').textContent = (!this.state || this.state.arHelp) ? ga(L.ar || '') : '';
    if (L.voice) Voice.say(L.en.replace(/^New message from \w+: /, ''), { kind: L.voice, who: L.who });
    const en = $('dlg-en'); en.textContent = ''; let i = 0; clearInterval(this.typing);
    this.typing = setInterval(() => { en.textContent = L.en.slice(0, ++i); if (i % 2) SFX.blip(); if (i >= L.en.length) { clearInterval(this.typing); this.typing = null; } }, 22);
  },
  advance() {
    if (!this.typing && this.cur && this.cur.choices) return;
    if (this.typing) { clearInterval(this.typing); this.typing = null; $('dlg-en').textContent = this.cur.en; return; }
    this.nextLine();
  },

  // ---------- interactions ----------
  interact() {
    const p = this.player, S = this.state;
    if (p.inCar) return this.exitCar();
    const dv = [[0, 1], [0, -1], [-1, 0], [1, 0]][p.dir];
    const fx = p.x + dv[0] * 12, fy = p.y - 3 + dv[1] * 12;
    const npc = World.npcNear(fx, fy, 18) || World.npcNear(p.x, p.y - 3, 16);
    if (npc) { npc.dir = [1, 0, 3, 2][p.dir]; return this.talk(npc); }
    const sign = World.signAt(fx, fy);
    if (sign) { S.signsRead[sign.id] = 1; this.achieve('reader', Object.keys(S.signsRead).length >= 4); return this.dialog([{ who: 'Sign', en: sign.en, ar: sign.ar }]); }
    if (Math.hypot(S.car.x - p.x, S.car.y - p.y) < 22) return this.enterCar();
    const b = World.buildingAt(fx, fy); if (!b) return;
    if (b.id === 'cafe') return this.talk(World.npcs.find(n => n.id === 'barista'));
    if (b.id === 'home') return this.dialog([{ who: 'Your apartment', en: `It's ${clockStr(S.life.min)}. Do you want to sleep?`, ar: '{تبي تنام|تبين تنامين}؟', choices: [{ en: 'Sleep until tomorrow', fn: () => Life.sleep() }, { en: 'Not now', fn: () => { } }] }]);
    if (b.id === 'uni') return Life.enter('university');
    if (b.id === 'office') return Life.enter('office');
    if (b.id === 'gate') return Life.enter('airport');
    if (b.id === 'well') return this.dialog([{ who: 'Old well', en: 'An old well in the middle of the city. People take photos here.', ar: 'بير قديم في وسط المدينة. الناس يتصورون عنده.' }]);
  },
  enterCar() {
    const p = this.player, c = this.state.car;
    p.inCar = true; p.x = c.x; p.y = c.y; p.dir = c.dir; p.sp = 0;
    SFX.engineStart(); SFX.open(); this.achieve('driver', true);
    if (!this.state.droveOnce) { this.state.droveOnce = true; this.toast(LANG === 'ar' ? ga('{تسوق|تسوقين}! {اضغط|اضغطي} Space عشان {تنزل|تنزلين}') : 'You\'re driving! Space to get out'); }
    this.updateHUD();
  },
  exitCar() {
    const p = this.player, c = this.state.car;
    const spots = p.dir >= 2 ? [[0, 12], [0, -14], [-18, 0], [18, 0]] : [[-14, 0], [14, 0], [0, 12], [0, -16]];
    const s = spots.find(([dx, dy]) => this.walkFree(p.x + dx, p.y + dy, true));
    if (!s) { SFX.bad(); return; }
    c.x = p.x; c.y = p.y; c.dir = p.dir; p.inCar = false; p.sp = 0; p.x += s[0]; p.y += s[1];
    SFX.engineStop(); SFX.blip(); this.save(); this.updateHUD();
  },
  walkFree(x, y, ignoreCar) {
    if (World.solidAt(x - 4, y - 3) || World.solidAt(x + 4, y - 3) || World.solidAt(x - 4, y) || World.solidAt(x + 4, y)) return false;
    if (World.npcs.some(n => Math.abs(n.x - x) < 9 && Math.abs(n.y - y) < 6)) return false;
    const me = { l: x - 4, r: x + 4, t: y - 4, b: y };
    if (Traffic.boxes().some(b => boxHit(me, b))) return false;
    if (!ignoreCar && boxHit(me, carBox(this.state.car.x, this.state.car.y, this.state.car.dir))) return false;
    return true;
  },
  talk(n) {
    this.achieve('first_words', true);
    const S = this.state, L = S.life, path = L.path;
    if (n.id === 'anas') {
      const first = !S.metAnas; S.metAnas = true;
      if (first) return this.dialog([
        { who: 'Anas', en: `${S.name}! You made it to the city!`, ar: `${S.name}! {وصلت|وصلتي} المدينة!` },
        { who: 'Anas', en: { job: 'So you are looking for a job? Keep checking your email. Companies reply fast here.', student: 'University starts today, right? Check your email. Professors send everything by email.', abroad: 'You are flying to Manchester soon? Crazy! Check your email for the flight details.' }[path],
          ar: { job: '{تدوّر|تدوّرين} وظيفة؟ {تابع|تابعي} إيميلك، الشركات هنا ترد بسرعة.', student: 'الجامعة تبدأ اليوم صح؟ {شيك|شيكي} إيميلك، الدكاترة يرسلون كل شي بالإيميل.', abroad: '{مسافر|مسافرة} مانشستر قريب؟ {شيك|شيكي} إيميلك عشان تفاصيل الرحلة.' }[path] },
        { who: 'Anas', en: 'Tap the Phone button (or press M) to open your phone.', ar: '{اضغط|اضغطي} زر الجوال (أو M) عشان {تفتح|تفتحين} جوالك.' },
      ], () => this.updateHUD());
      if (L.done) return this.dialog([{ who: 'Anas', en: 'I heard the news. Mabrook! Coffee is on me next time.', ar: 'سمعت الخبر. مبروك! القهوة علي المرة الجاية.' }]);
      return this.dialog([{ who: 'Anas', en: 'How is it going? Check your phone. Your next step is there.', ar: 'وش الأخبار؟ {شيك|شيكي} جوالك، خطوتك الجاية هناك.' }]);
    }
    if (n.id === 'barista') return this.dialog([{ who: 'Faisal', voice: 'm', en: 'Hey, welcome! What can I get you?', ar: 'هلا، أهلاً! وش {تبي|تبين}؟', choices: [
      { en: 'A flat white, please. (SAR 14)', fn: () => this.buy('flat white', 14) }, { en: 'A Spanish latte, please. (SAR 16)', fn: () => this.buy('Spanish latte', 16) }, { en: 'Nothing, thanks.', fn: () => { } }] }]);
    if (n.id === 'guard') return this.dialog([{ who: 'Airport staff', en: 'Hello! Do you have a flight today? Check-in is inside, through the gate.', ar: 'هلا! عندك رحلة اليوم؟ التسجيل جوّا، من البوابة.', choices: [{ en: 'Yes, I have a flight.', fn: () => Life.enter('airport') }, { en: 'No, just looking.', fn: () => { } }] }]);
    if (n.id === 'saleh') {
      const due = Object.entries(S.vocab).filter(([, v]) => v.next < Date.now()).map(([w]) => w);
      return this.dialog([{ who: 'Uncle Saleh', en: 'Good morning, neighbour! In my day, we learned English from the radio. You young people have phones!', ar: 'صباح الخير يا جار! زمان كنا نتعلم الإنجليزي من الراديو. أنتم عندكم جوالات!' },
        { who: 'Uncle Saleh', en: 'Speak English every day, even a little. That is the secret.', ar: '{تكلّم|تكلّمي} إنجليزي كل يوم، ولو شوي. هذا السر.' }], () => { if (due.length) this.learn(due.slice(0, 4)); });
    }
  },
  buy(item, price) {
    const L = this.state.life;
    if (L.money < price) return this.dialog([{ who: 'Faisal', en: 'Sorry, your card was declined.', ar: 'آسف، البطاقة ما مشت.' }]);
    L.money -= price; L.min += 10; SFX.coin(); this.updateHUD();
    this.dialog([{ who: 'Faisal', voice: 'm', en: `One ${item}. That's ${price} riyals. Have a nice day!`, ar: `الحساب ${price} ريال. يومك سعيد!` }]);
  },

  // ---------- dashboard ----------
  openDash() {
    const S = this.state, L = S.life, sk = S.skills, keys = ['listen', 'read', 'speak', 'write'];
    const col = { listen: 'var(--listen)', read: 'var(--read)', speak: 'var(--speak)', write: 'var(--write)' };
    const played = keys.some(k => sk[k]);
    const sorted = keys.slice().sort((a, b) => (sk[b] || 0) - (sk[a] || 0));
    const mist = Object.entries(S.mistakes).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const prettyM = k => ({ 'write:capital-i': 'Writing "I" as a capital', 'write:capitals': 'Capital letters at sentence start', 'write:punctuation': 'Full stop at the end', 'read:details': 'Reading details in emails', 'listen:needed-text': 'Needed the text to understand' })[k] || k.replace(/^(\w+):(content:|grammar:|spell:)?/, (m, a, b) => b === 'spell:' ? 'Spelling: ' : b === 'grammar:' ? 'Grammar: ' : '');
    const vocab = Object.keys(S.vocab), due = vocab.filter(w => S.vocab[w].next < Date.now());
    const cefr = keys.every(k => (sk[k] || 0) >= 60) ? 'A1 ✓' : 'A1';
    $('dash-body').innerHTML = `
      <div class="dash-cols">
        <div class="card">
          <h3>${t('english')}</h3>
          <div class="cefr">${cefr}</div>
          ${keys.map(k => `<div class="skill"><span>${t(k)}</span><div class="track"><i style="width:${sk[k] || 0}%;background:${col[k]}"></i><span class="gate"></span></div><b>${sk[k] || 0}</b></div>`).join('')}
          ${played ? `<p style="font-size:14px;margin-top:8px"><b>${t('strengths')}:</b> ${t(sorted[0])} &nbsp; <b>${t('practise')}:</b> ${t(sorted[3])}</p>` : ''}
          <h3 style="margin-top:12px">${t('mistakes')}</h3>
          <ul class="list">${mist.length ? mist.map(([k, n]) => `<li>• ${esc(prettyM(k))} <span style="opacity:.6">×${n}</span></li>`).join('') : `<li>${t('none')}</li>`}</ul>
        </div>
        <div class="card">
          <h3>${t('game')}</h3>
          <p style="font-size:15px;margin-bottom:6px"><b>${esc(STORIES[L.path].title)}</b> · ${dayName(L.day)} · SAR ${L.money.toLocaleString('en')}${L.job ? ` · ${esc(L.job.title)} at ${esc(L.job.company)}` : ''}</p>
          <div class="skill"><span>${t('level')}</span><div class="track"><i style="width:${S.xp % 100}%;background:var(--gold)"></i></div><b>${this.level()}</b></div>
          <h3 style="margin-top:10px">${t('worlds')}</h3>
          <div class="worlds">${[['A1', 'Arrival', 1], ['A2', 'Settling in', 0], ['B1', 'Getting ahead', 0], ['B2', 'Professional', 0], ['C1', 'Leader', 0], ['C2', 'Global', 0]].map(([l, n, o]) => `<div class="${o ? '' : 'lock'}"><span><b>${l}</b> ${n}</span><span>${o ? t('open') : t('locked')}</span></div>`).join('')}</div>
          <h3 style="margin-top:10px">${t('ach')}</h3>
          <div class="ach">${ACH.map(a => `<div class="${S.ach[a.id] ? 'got' : ''}"><b>${LANG === 'ar' ? a.ar : a.en}</b>${a.d}</div>`).join('')}</div>
          <h3 style="margin-top:12px">${t('settings')}</h3>
          <div class="row"><span>${t('arHelp')}</span><button class="btn small" id="set-ar">${S.arHelp ? t('on') : t('off')}</button>
            <button class="btn small" id="set-reset" style="margin-inline-start:auto">${t('reset')}</button></div>
          ${Voice.list().length ? ['f', 'm'].map(k => `<div class="row"><span style="min-width:90px">${k === 'f' ? 'Women\'s voice' : 'Men\'s voice'}</span><select id="set-v${k}" class="vsel">${Voice.list().map(v => `<option ${Voice.pick(k) && Voice.pick(k).name === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select><button class="btn small" id="test-v${k}">▶</button></div>`).join('') : ''}
        </div>
      </div>`;
    $('set-ar').onclick = () => { S.arHelp = !S.arHelp; this.save(); this.openDash(); };
    $('set-reset').onclick = () => { if (confirm(t('resetQ'))) { localStorage.removeItem('eq_save'); location.reload(); } };
    ['f', 'm'].forEach(k => { if (!$('set-v' + k)) return; $('set-v' + k).onchange = e => { localStorage.setItem('eq_voice_' + k, e.target.value); Voice.say('Hello! Nice to meet you.', { kind: k }); };
      $('test-v' + k).onclick = () => Voice.say(k === 'f' ? 'Good morning! Thank you for coming to the interview.' : 'Welcome, everyone. Let\'s start the class.', { kind: k }); });
    $('dash').hidden = false; this.pause = true; SFX.open();
  },
  closeDash() { $('dash').hidden = true; this.pause = !$('dialog').hidden || !$('phone').hidden || !$('scene').hidden; },

  // ---------- screens ----------
  showTitle() {
    this.mode = 'title'; $('screen-title').hidden = false; $('hud').hidden = true;
    $('btn-continue').hidden = !this.load();
  },
  startCreate() {
    SFX.init(); SFX.blip(); $('screen-title').hidden = true; $('screen-create').hidden = false; this.mode = 'create';
    const draft = this.fresh(); this.draft = draft; $('in-name').value = '';
    const sw = (box, list, key, isColor) => {
      const el = $(box); el.innerHTML = '';
      list.forEach((v, i) => {
        const b = document.createElement('button'); b.className = isColor ? 'sw' : 'chip';
        if (isColor) b.style.background = v; else b.textContent = t('h_' + v);
        const val = key === 'skin' ? i : v; b.onclick = () => { draft.look[key] = val; SFX.blip(); if (key === 'head') colorsFor(); sync(); };
        b.dataset.v = val; el.appendChild(b);
      });
    };
    const sync = () => { $('sw-gender').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === draft.gender)); ['sw-skin', 'sw-outfit', 'sw-head', 'sw-headc'].forEach((id, j) => { const key = ['skin', 'outfit', 'head', 'headColor'][j]; $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', String(draft.look[key]) === b.dataset.v)); }); };
    const headsFor = g => g === 'f' ? ['hijab', 'hair'] : ['shemagh', 'ghutra', 'cap', 'hair'];
    const colorsFor = () => { const list = draft.look.head === 'hair' ? HAIRC : HEADC; if (!list.includes(draft.look.headColor)) draft.look.headColor = list[2]; sw('sw-headc', list, 'headColor', true); };
    const gbox = $('sw-gender'); gbox.innerHTML = '';
    ['m', 'f'].forEach(g => { const b = document.createElement('button'); b.className = 'chip'; b.dataset.v = g; b.textContent = t(g === 'm' ? 'male' : 'female');
      b.onclick = () => { if (draft.gender === g) return; draft.gender = g; draft.look.gender = g; SFX.blip();
        Object.assign(draft.look, g === 'f' ? { head: 'hijab', headColor: HEADC[2], outfit: OUTFITS[3] } : { head: 'shemagh', headColor: HEADC[0], outfit: OUTFITS[0] });
        sw('sw-head', headsFor(g), 'head', false); colorsFor(); applyLang(); sync(); };
      gbox.appendChild(b); });
    sw('sw-skin', SKINS, 'skin', true); sw('sw-outfit', OUTFITS, 'outfit', true); sw('sw-head', headsFor(draft.gender), 'head', false); sw('sw-headc', HEADC, 'headColor', true); sync();
    const carBox_ = $('sw-car'); carBox_.innerHTML = '';
    CAR_COLORS.forEach(col => { const b = document.createElement('button'); b.className = 'sw' + (draft.car.col === col ? ' on' : ''); b.style.background = col;
      b.onclick = () => { draft.car.col = col; SFX.horn(); carBox_.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x === b)); }; carBox_.appendChild(b); });
    const pv = $('create-preview').getContext('2d'); let f = 0;
    clearInterval(this.pvTimer);
    this.pvTimer = setInterval(() => { f++; pv.setTransform(1, 0, 0, 1, 0, 0); pv.clearRect(0, 0, 96, 112); pv.setTransform(3, 0, 0, 3, 0, 0); drawCarTop(pv, 16, 19, 3, draft.car.col); drawChar(pv, 16, 35, draft.look, [0, 3, 1, 2][(f / 8 | 0) % 4], 1 + (f % 2)); }, 160);
  },
  choosePath() {
    clearInterval(this.pvTimer); $('screen-create').hidden = true; $('screen-path').hidden = false; this.mode = 'path';
    $('path-cards').innerHTML = Object.entries(STORIES).map(([k, s]) => `<button class="path-card" data-k="${k}"><b>${esc(s.title)}</b><span dir="rtl">${esc(s.ar)}</span><p>${esc(s.blurb)}</p></button>`).join('');
    $('path-cards').querySelectorAll('.path-card').forEach(b => b.onclick = () => { SFX.ok(); $('screen-path').hidden = true; this.begin(this.draft, b.dataset.k); });
  },
  begin(state, path) {
    clearInterval(this.pvTimer);
    this.state = state; this.player = { x: state.x, y: state.y, dir: state.dir || 0, look: state.look, moving: false, inCar: !!state.inCar, sp: 0 };
    if (state.inCar) { this.player.x = state.car.x; this.player.y = state.car.y; this.player.dir = state.car.dir; }
    this.cam.x = Math.max(0, Math.min(MW * T - this.vw, state.x - this.vw / 2)); this.cam.y = Math.max(0, Math.min(MH * T - this.vh, state.y - this.vh / 2));
    $('screen-create').hidden = true; $('screen-title').hidden = true; $('hud').hidden = false; this.mode = 'play'; this.pause = false;
    if (path) Life.init(path);
    if (this.touch) $('pad').hidden = false;
    SFX.init(); SFX.music(); if (this.player.inCar) SFX.engineStart(); this.updateHUD(); this.save();
    if (!state.introSeen) {
      state.introSeen = true;
      this.dialog([{ who: 'Welcome', en: `Welcome to the city, ${state.name}! Walk with the arrow keys. Press Space to talk.`, ar: '{امشِ|امشي} بالأسهم، {واضغط|واضغطي} Space عشان {تتكلم|تتكلمين} مع الناس.' }, { who: 'Welcome', en: 'Your uncle parked the car by your house. Stand next to it and press Space to drive.', ar: 'عمك وقّف السيارة جنب البيت. {وقف|وقفي} جنبها {واضغط|واضغطي} Space عشان {تسوق|تسوقين}.' }, { who: 'Welcome', en: 'Your friend Anas is waiting near your apartment (look for the yellow !). Your phone is at the top.', ar: 'صديقك أنس ينتظرك جنب شقتك (علامة ! الصفراء). جوالك فوق.' }]);
    }
  },

  // ---------- loop ----------
  resize() {
    const w = innerWidth, h = innerHeight;
    this.scale = Math.max(2, Math.floor(Math.min(w, h) / 190));
    this.vw = Math.ceil(w / this.scale); this.vh = Math.ceil(h / this.scale);
    const cv = $('game'); cv.width = this.vw; cv.height = this.vh; cv.style.width = this.vw * this.scale + 'px'; cv.style.height = this.vh * this.scale + 'px';
    this.ctx = cv.getContext('2d'); this.ctx.imageSmoothingEnabled = false;
  },
  carBlocked(b) { return World.npcs.some(n => boxHit(b, { l: n.x - 5, r: n.x + 5, t: n.y - 6, b: n.y + 1 })) || Traffic.boxes().some(t => boxHit(b, t)); },
  update(dt, time) {
    if (this.mode === 'intro') { Intro.update(dt); return; }
    const pl = this.mode === 'play' ? this.player : null, others = [];
    if (pl) {
      others.push({ box: pl.inCar ? carBox(pl.x, pl.y, pl.dir) : { l: pl.x - 5, r: pl.x + 5, t: pl.y - 6, b: pl.y + 1 }, honk: true });
      if (!pl.inCar) others.push({ box: carBox(this.state.car.x, this.state.car.y, this.state.car.dir) });
    }
    Traffic.update(dt, time, others);
    if (this.mode === 'play' && !this.pause) Life.tick(dt);
    if (this.mode === 'title' || this.mode === 'create' || this.mode === 'path') { // slow pan for the title screen
      const maxX = MW * T - this.vw, maxY = MH * T - this.vh;
      this.cam.x = (Math.sin(time / 9000) * 0.5 + 0.5) * Math.max(0, maxX); this.cam.y = Math.max(0, Math.min(maxY, 8 * T + Math.sin(time / 7000) * 40));
      return;
    }
    const p = this.player, k = this.keys;
    let dx = (k.right ? 1 : 0) - (k.left ? 1 : 0), dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    p.moving = false;
    if (p.inCar) {
      const want = !this.pause && (dx || dy);
      if (want) {
        const nd = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0), nb = carBox(p.x, p.y, nd);
        if (nd !== p.dir && boxFree(nb) && !this.carBlocked(nb)) { p.dir = nd; p.sp *= 0.6; }
      }
      p.sp += ((want ? 135 : 0) - p.sp) * Math.min(1, dt * (want ? 2.2 : 4));
      const v = [[0, 1], [0, -1], [-1, 0], [1, 0]][p.dir], nx = p.x + v[0] * p.sp * dt, ny = p.y + v[1] * p.sp * dt, nb = carBox(nx, ny, p.dir);
      if (boxFree(nb) && !this.carBlocked(nb)) { p.x = nx; p.y = ny; } else { if (p.sp > 50) SFX.bump(); p.sp = 0; }
      SFX.engineSet(p.sp / 135); p.moving = p.sp > 5;
    } else if (!this.pause && (dx || dy)) {
      if (dx && dy) { dx *= 0.707; dy *= 0.707; }
      p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
      const sp = 72 * dt, free = (x, y) => this.walkFree(x, y);
      const nx = p.x + dx * sp, ny = p.y + dy * sp;
      if (free(nx, p.y)) p.x = nx; if (free(p.x, ny)) p.y = ny;
      p.moving = true; this.walked += sp;
      if (time - this.lastStep > 260) { SFX.step(); this.lastStep = time; }
      if (this.walked > 400) this.achieve('first_steps', true);
    }
    const maxX = MW * T - this.vw, maxY = MH * T - this.vh;
    const tx = maxX < 0 ? maxX / 2 : Math.max(0, Math.min(maxX, p.x - this.vw / 2));
    const ty = maxY < 0 ? maxY / 2 : Math.max(0, Math.min(maxY, p.y - 8 - this.vh / 2));
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 8); this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 8);
  },
  marks() {
    return this.state && !this.state.metAnas ? ['anas'] : [];
  },
  frame(time) {
    const dt = Math.min(0.05, (time - (this.lt || time)) / 1000); this.lt = time;
    this.update(dt, time);
    const c = this.ctx; c.fillStyle = '#1b1430'; c.fillRect(0, 0, this.vw, this.vh);
    if (this.mode === 'intro') Intro.draw(c, this.vw, this.vh, time);
    else {
      const play = this.mode === 'play', p = this.player, extra = Traffic.ents(c);
      if (play) {
        const car = p.inCar ? { x: p.x, y: p.y, dir: p.dir } : this.state.car;
        extra.push({ y: car.y, d: () => drawCarTop(c, car.x, car.y, car.dir, this.state.car.col) });
      }
      World.draw(c, this.cam, time, play && !p.inCar ? p : null, play ? this.marks() : [], extra);
      if (play) Help.drawArrow(c, this.cam, time);
    }
    // warm late-afternoon tint
    c.fillStyle = 'rgba(255,170,90,.06)'; c.fillRect(0, 0, this.vw, this.vh);
    requestAnimationFrame(t2 => this.frame(t2));
  },

  lockScreen() {
    const stop = e => e.preventDefault();
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, stop, { passive: false })); // iOS pinch
    document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest('.panel,#ph-screen,.hint,textarea')) e.preventDefault(); }, { passive: false });
    addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false }); // ctrl + wheel / trackpad pinch
    addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].includes(e.key)) e.preventDefault(); });
    document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
  },
  init() {
    this.lockScreen();
    applyLang(); World.build(); Traffic.init(); this.resize(); addEventListener('resize', () => this.resize());
    const map = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
    addEventListener('keydown', e => {
      if (e.target.matches('input,textarea')) return;
      if (map[e.code]) { this.keys[map[e.code]] = true; e.preventDefault(); }
      if (['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); this.action(); }
      if (e.code === 'Escape') { if (!$('dash').hidden) this.closeDash(); else if (!$('phone').hidden) Phone.close(); }
      if (e.code === 'KeyH' && this.mode === 'play') Help.open();
      if (e.code === 'KeyM' && this.mode === 'play' && $('dialog').hidden && $('scene').hidden) $('phone').hidden ? Phone.open() : Phone.close();
      if (e.code === 'KeyP' && this.mode === 'play' && $('dialog').hidden && $('scene').hidden) $('dash').hidden ? this.openDash() : this.closeDash();
    });
    addEventListener('keyup', e => { if (map[e.code]) this.keys[map[e.code]] = false; });
    addEventListener('blur', () => { this.keys = {}; });
    // touch pad
    this.touch = matchMedia('(pointer:coarse)').matches;
    document.querySelectorAll('#pad [data-k]').forEach(b => {
      const k = b.dataset.k;
      const down = e => { e.preventDefault(); SFX.init(); if (k === 'act') this.action(); else this.keys[k] = true; };
      const up = e => { e.preventDefault(); if (k !== 'act') this.keys[k] = false; };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    });
    $('dialog').onclick = e => { if (e.target.closest('#dlg-say')) return; this.advance(); };
    $('dlg-say').onclick = () => { if (this.cur) Voice.say(this.cur.voice ? this.cur.en.replace(/^New message from \w+: /, '') : this.cur.en, { kind: this.cur.voice || 'm', who: this.cur.who }); };
    $('btn-new').onclick = () => { SFX.init(); $('screen-title').hidden = true; Intro.start(() => this.startCreate()); };
    $('btn-skip').onclick = () => Intro.finish();
    $('btn-continue').onclick = () => { SFX.init(); this.begin(this.load()); };
    $('btn-go').onclick = () => { const n = $('in-name').value.trim(); this.draft.name = n ? n.slice(0, 12) : 'Player'; this.choosePath(); };
    $('in-name').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-go').click(); });
    [$('btn-lang'), $('btn-lang-title')].forEach(b => b.onclick = () => { toggleLang(); this.updateHUD(); if (this.mode === 'create') this.startCreate(); if (!$('dash').hidden) this.openDash(); });
    $('btn-sound').onclick = () => { SFX.init(); SFX.toggle(); this.updateHUD(); };
    $('btn-dash').onclick = () => this.openDash();
    $('dash-close').onclick = () => this.closeDash();
    ['btn-help', 'ph-help', 'sc-help'].forEach(id => $(id).onclick = e => { e.stopPropagation(); Help.open(); });
    $('btn-phone').onclick = () => Phone.open(); $('ph-close').onclick = () => Phone.close(); $('ph-home').onclick = () => Phone.show('home');
    addEventListener('beforeunload', () => this.save());
    setInterval(() => this.mode === 'play' && this.save(), 10000);
    this.showTitle();
    requestAnimationFrame(t2 => this.frame(t2));
  },
  action() {
    if (this.mode === 'title' || this.mode === 'create' || this.mode === 'path') return;
    if (!$('dialog').hidden) return this.advance();
    if (this.mode !== 'play') return;
    if (this.pause) return;
    this.interact();
  },
};
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load('10px "Pixelify Sans"'), document.fonts.load('10px "Readex Pro"', 'أهلا'), document.fonts.ready]).catch(() => { }) : Promise.resolve())
  .then(() => Game.init());
