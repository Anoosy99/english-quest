// Game core: state, input, loop, title, character creation, dialog, HUD, dashboard.
const $ = id => document.getElementById(id);
const ACH = [
  { id: 'first_steps', en: 'First steps', ar: 'أول خطوة', d: 'Walk around the village' },
  { id: 'first_words', en: 'First words', ar: 'أول كلمة', d: 'Talk to someone' },
  { id: 'reader', en: 'Sign reader', ar: 'قارئ اللوحات', d: 'Read all 4 signs' },
  { id: 'good_ear', en: 'Good ear', ar: 'أذن ذهبية', d: 'Perfect listening score' },
  { id: 'brave_voice', en: 'Brave voice', ar: 'صوت شجاع', d: 'Be understood by speaking' },
  { id: 'writer', en: 'Clear writer', ar: 'كاتب واضح', d: 'Writing score 70+' },
  { id: 'first_order', en: 'The First Order', ar: 'الطلب الأول', d: 'Finish mission 1' },
  { id: 'gatekeeper', en: 'Ready for Town', ar: 'جاهز للمدينة', d: 'All 4 skills at 60+' },
  { id: 'driver', en: 'Road trip', ar: 'مشوار', d: 'Drive your car' },
];
const Game = {
  state: null, pause: true, keys: {}, player: null, cam: { x: 0, y: 0 }, scale: 3, vw: 320, vh: 180, mode: 'title', lastStep: 0, walked: 0,
  fresh() {
    return { v: 1, name: 'Player', gender: 'm', look: { skin: 1, outfit: OUTFITS[0], head: 'shemagh', headColor: HEADC[0], gender: 'm' }, x: 13 * T + 8, y: 15 * T + 12, dir: 0,
      car: { x: 15 * T + 2, y: 15 * T + 2, dir: 0, col: CAR_COLORS[0] }, inCar: false,
      xp: 0, dates: 0, skills: { listen: 0, read: 0, speak: 0, write: 0 }, questStep: 0, missions: {}, m1: null, ach: {}, signsRead: {},
      mistakes: {}, vocab: {}, history: [], arHelp: true, created: Date.now() };
  },
  load() { try { const s = JSON.parse(localStorage.getItem('eq_save')); if (s && s.v === 1) { if (!s.car) s.car = this.fresh().car; return s; } } catch (e) { } return null; },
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
    const a = ACH.find(x => x.id === id); this.toast('★ ' + (LANG === 'ar' ? a.ar : a.en)); this.addDates(5); this.save(); this.updateHUD();
  },
  mistake(k) { const m = this.state.mistakes; m[k] = (m[k] || 0) + 1; },
  learn(words) { // simple Leitner boxes: review after 1, 3, 7 days
    const now = Date.now(); words.forEach(w => { const v = this.state.vocab[w] || { box: 0 }; v.box = Math.min(3, v.box + 1); v.next = now + [1, 1, 3, 7][v.box] * 864e5; this.state.vocab[w] = v; });
  },
  toast(msg) { const d = document.createElement('div'); d.textContent = msg; $('toast').appendChild(d); setTimeout(() => d.remove(), 2700); },

  // ---------- HUD ----------
  updateHUD() {
    const S = this.state; if (!S) return;
    $('hud-name').textContent = S.name; $('hud-level').textContent = this.level(); $('hud-dates').textContent = S.dates;
    $('hud-xp').style.width = (S.xp % 100) + '%';
    $('quest-text').textContent = t('q' + Math.min(3, S.questStep));
    $('btn-sound').style.opacity = SFX.on ? 1 : 0.45;
    const a = $('hud-avatar').getContext('2d'); a.clearRect(0, 0, 16, 16); drawChar(a, 8, 17, S.look, 0, 0);
  },

  // ---------- dialog ----------
  dq: [], dcb: null, typing: null,
  dialog(lines, cb) { this.dq = lines.slice(); this.dcb = cb || null; this.pause = true; $('dialog').hidden = false; this.nextLine(); },
  nextLine() {
    const L = this.dq.shift();
    if (!L) { $('dialog').hidden = true; Voice.stop(); this.pause = !!(document.querySelector('#mission:not([hidden]),#dash:not([hidden])')); const cb = this.dcb; this.dcb = null; cb && cb(); return; }
    this.cur = L; $('dlg-who').textContent = L.who; $('dlg-ar').textContent = (!this.state || this.state.arHelp) ? ga(L.ar || '') : '';
    if (L.voice) Voice.say(L.en.replace(/^New message from \w+: /, ''), { kind: L.voice, rate: 0.92, pitch: L.voice === 'm' ? 0.85 : 1.05 });
    const en = $('dlg-en'); en.textContent = ''; let i = 0; clearInterval(this.typing);
    this.typing = setInterval(() => { en.textContent = L.en.slice(0, ++i); if (i % 2) SFX.blip(); if (i >= L.en.length) { clearInterval(this.typing); this.typing = null; } }, 22);
  },
  advance() {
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
    if (sign) {
      this.state.signsRead[sign.id] = 1; this.achieve('reader', Object.keys(this.state.signsRead).length >= 4);
      return this.dialog([{ who: 'Sign', en: sign.en, ar: sign.ar }]);
    }
    if (Math.hypot(S.car.x - p.x, S.car.y - p.y) < 22) return this.enterCar();
    const b = World.buildingAt(fx, fy);
    if (b) {
      if (b.id === 'cafe') return this.talk(World.npcs.find(n => n.id === 'abusaad'));
      if (b.id === 'home') return this.dialog([{ who: 'Home', en: 'This is your house. Mum is cooking kabsa. It smells great!', ar: 'هذا بيتكم. أمك تطبخ كبسة، ريحتها تجنن!' }]);
      if (b.id === 'school') return this.dialog([{ who: 'School', en: 'The door is locked. A note says: "Opening soon."', ar: 'الباب مقفل. فيه ورقة مكتوب: "نفتح قريب".' }]);
      if (b.id === 'gate') return this.talk(World.npcs.find(n => n.id === 'guard'));
      if (b.id === 'well') return this.dialog([{ who: 'Well', en: 'An old well. The water is very cold.', ar: 'بير قديم. مويته باردة مرة.' }]);
      if (b.type === 'stall') return this.talk(World.npcs.find(n => n.id === 'umkhalid'));
    }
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
    const S = this.state, q = S.questStep;
    if (n.id === 'anas') {
      if (q === 0) return this.dialog([
        { who: 'Anas', en: `Hey ${S.name}! Welcome to the village.`, ar: `هلا ${S.name}! أهلاً {فيك|فيكِ} في القرية.` },
        { who: 'Anas', en: 'People here speak English. It\'s the key to everything!', ar: 'الناس هنا يتكلمون إنجليزي. هو المفتاح لكل شي!' },
        { who: 'Anas', en: 'Can you do me a favour? Go to the café and order for me.', ar: '{تقدر تسوي|تقدرين تسوين} لي خدمة؟ {روح|روحي} المقهى {واطلب|واطلبي} لي.' },
        { who: 'Anas', en: 'I will send you a voice message with my order. The café is east. Go!', ar: 'بأرسل لك رسالة صوتية فيها طلبي. المقهى جهة الشرق. يلا!' },
      ], () => { S.questStep = 1; this.save(); this.updateHUD(); SFX.ok(); });
      if (q === 1) return this.dialog([{ who: 'Anas', en: 'The café is east, on the main road. Talk to Abu Saad!', ar: 'المقهى شرق، على الطريق الرئيسي. {كلّم|كلّمي} أبو سعد!' }]);
      return this.dialog([{ who: 'Anas', en: 'You were amazing at the café. Want to practise again? Abu Saad is always there.', ar: '{كنت رهيب|كنتِ رهيبة} في المقهى. {تبي تتدرب|تبين تتدربين} مرة ثانية؟ أبو سعد دايم موجود.' }]);
    }
    if (n.id === 'abusaad') {
      if (q === 0) return this.dialog([{ who: 'Abu Saad', en: 'Hello, young one! The café is busy. Come back later.', ar: 'هلا يا {ولدي|بنتي}! المقهى زحمة، {تعال|تعالي} بعدين.' }, { who: 'Abu Saad', en: 'Maybe your friend Anas needs you?', ar: 'يمكن صديقك أنس يحتاجك؟' }]);
      return this.dialog([{ who: 'Abu Saad', en: 'Welcome to my café! Ready to order in English?', ar: 'أهلاً في مقهاي! {جاهز تطلب|جاهزة تطلبين} بالإنجليزي؟' }], () => Mission.open());
    }
    if (n.id === 'guard') {
      const sk = S.skills, ready = ['listen', 'read', 'speak', 'write'].every(k => (sk[k] || 0) >= 60);
      if (ready) { this.achieve('gatekeeper', true); return this.dialog([{ who: 'Guard Majed', en: 'All four skills are strong. You are ready for the Town!', ar: 'مهاراتك الأربع قوية. {أنت جاهز|أنتِ جاهزة} للمدينة!' }, { who: 'Guard Majed', en: 'The road is still being built. Come back in the next update.', ar: 'الطريق للحين ينبنى. {ارجع|ارجعي} في التحديث الجاي.' }]); }
      const weak = ['listen', 'read', 'speak', 'write'].filter(k => (sk[k] || 0) < 60).map(k => t(k)).join(', ');
      return this.dialog([{ who: 'Guard Majed', en: 'Stop! The Town is for people with strong English.', ar: '{وقف|وقفي}! المدينة للناس اللي إنجليزيهم قوي.' }, { who: 'Guard Majed', en: 'XP is not enough. I need to see all four skills at 60 or more.', ar: 'الخبرة ما تكفي. لازم أشوف المهارات الأربع ٦٠ أو أكثر.' }, { who: 'Guard Majed', en: `Still weak: ${weak}.`, ar: `{للحين ضعيف|للحين ضعيفة} في: ${weak}.` }]);
    }
    if (n.id === 'saleh') {
      const due = Object.entries(S.vocab).filter(([, v]) => v.next < Date.now()).map(([w]) => w);
      return this.dialog([{ who: 'Grandpa Saleh', en: 'When I was young, I learned English from old radio shows.', ar: 'لما كنت صغير، تعلمت الإنجليزي من برامج الراديو القديمة.' },
        { who: 'Grandpa Saleh', en: due.length ? `Do you remember these words? ${due.slice(0, 4).join(', ')}.` : 'Every word you learn opens a new door. Keep going!', ar: due.length ? '{تتذكر|تتذكرين} هالكلمات؟ {راجعها|راجعيها}.' : 'كل كلمة {تتعلمها|تتعلمينها} تفتح لك باب جديد. {كمّل|كمّلي}!' }], () => { if (due.length) this.learn(due.slice(0, 4)); });
    }
    if (n.id === 'umkhalid') return this.dialog([{ who: 'Um Khalid', en: 'Fresh dates! Spices! Oranges! Everything is cheap today.', ar: 'تمر طازج! بهارات! برتقال! كل شي رخيص اليوم.' }, { who: 'Um Khalid', en: 'The souq opens in the next update, habibi. Come back soon!', ar: 'السوق يفتح في التحديث الجاي يا {حبيبي|حبيبتي}. {ارجع|ارجعي} قريب!' }]);
  },

  // ---------- dashboard ----------
  openDash() {
    const S = this.state, sk = S.skills, keys = ['listen', 'read', 'speak', 'write'];
    const col = { listen: 'var(--listen)', read: 'var(--read)', speak: 'var(--speak)', write: 'var(--write)' };
    const played = Object.keys(S.missions).length > 0;
    const sorted = keys.slice().sort((a, b) => (sk[b] || 0) - (sk[a] || 0));
    const mist = Object.entries(S.mistakes).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const prettyM = k => ({ 'write:capital-i': 'Writing "I" as a capital', 'write:capitals': 'Capital letters at sentence start', 'write:punctuation': 'Full stop at the end', 'write:where': 'Saying where you are', 'write:what': 'Saying what you ordered', 'listen:numbers-items': 'Hearing numbers and items', 'read:q1': 'Finding prices on a menu', 'read:q2': 'Adding up a bill', 'read:q3': 'Reading opening hours', 'speak:polite': 'Polite requests (Can I have…)', 'speak:please': 'Saying "please"', 'speak:drink': 'Saying the drink clearly', 'speak:food': 'Saying the food clearly' })[k] || k.replace(/^(\w+):(grammar:|spell:)?/, (m, a, b) => b === 'spell:' ? 'Spelling: ' : b ? 'Grammar: ' : '');
    const vocab = Object.keys(S.vocab), due = vocab.filter(w => S.vocab[w].next < Date.now());
    const cefr = keys.every(k => (sk[k] || 0) >= 60) ? 'A1 ✓' : 'A1';
    $('dash-body').innerHTML = `
      <div class="dash-cols">
        <div class="card">
          <h3>${t('english')}</h3>
          <div class="cefr">${cefr} <span style="font-size:15px;color:var(--ink)">The Village</span></div>
          <div style="font-size:13px;margin:4px 0 8px">${t('gateNote')}</div>
          ${keys.map(k => `<div class="skill"><span>${t(k)}</span><div class="track"><i style="width:${sk[k] || 0}%;background:${col[k]}"></i><span class="gate"></span></div><b>${sk[k] || 0}</b></div>`).join('')}
          ${played ? `<p style="font-size:14px;margin-top:8px"><b>${t('strengths')}:</b> ${t(sorted[0])} &nbsp; <b>${t('practise')}:</b> ${t(sorted[3])}</p>` : ''}
          <h3 style="margin-top:12px">${t('mistakes')}</h3>
          <ul class="list">${mist.length ? mist.map(([k, n]) => `<li>• ${prettyM(k)} <span style="opacity:.6">×${n}</span></li>`).join('') : `<li>${t('none')}</li>`}</ul>
          <h3 style="margin-top:12px">${t('words')}: ${vocab.length} <span style="font-size:13px;font-weight:400">${due.length} ${t('due')}</span></h3>
          <div style="font-size:13px;line-height:1.5">${vocab.slice(-14).join(' · ') || t('none')}</div>
        </div>
        <div class="card">
          <h3>${t('game')}</h3>
          <div class="skill"><span>${t('level')}</span><div class="track"><i style="width:${S.xp % 100}%;background:var(--gold)"></i></div><b>${this.level()}</b></div>
          <p style="font-size:14px;margin:6px 0">${t('xp')}: <b>${S.xp}</b> · ${t('dates')}: <b>${S.dates}</b> · ${t('missions')}: <b>${Object.values(S.missions).reduce((a, b) => a + b, 0)}</b></p>
          <h3 style="margin-top:10px">${t('worlds')}</h3>
          <div class="worlds">${[['A1', 'The Village', 1], ['A2', 'The Town', 0], ['B1', 'The City', 0], ['B2', 'The Metropolis', 0], ['C1', 'The Capital', 0], ['C2', 'The Final World', 0]].map(([l, n, o]) => `<div class="${o ? '' : 'lock'}"><span><b>${l}</b> ${n}</span><span>${o ? t('open') : t('locked')}</span></div>`).join('')}</div>
          <h3 style="margin-top:10px">${t('ach')}</h3>
          <div class="ach">${ACH.map(a => `<div class="${S.ach[a.id] ? 'got' : ''}"><b>${LANG === 'ar' ? a.ar : a.en}</b>${a.d}</div>`).join('')}</div>
          <h3 style="margin-top:12px">${t('settings')}</h3>
          <div class="row"><span>${t('arHelp')}</span><button class="btn small" id="set-ar">${S.arHelp ? t('on') : t('off')}</button>
            <button class="btn small" id="set-reset" style="margin-inline-start:auto">${t('reset')}</button></div>
        </div>
      </div>`;
    $('set-ar').onclick = () => { S.arHelp = !S.arHelp; this.save(); this.openDash(); };
    $('set-reset').onclick = () => { if (confirm(t('resetQ'))) { localStorage.removeItem('eq_save'); location.reload(); } };
    $('dash').hidden = false; this.pause = true; SFX.open();
  },
  closeDash() { $('dash').hidden = true; this.pause = !$('dialog').hidden || !$('mission').hidden; },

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
        const val = key === 'skin' ? i : v; b.onclick = () => { draft.look[key] = val; SFX.blip(); sync(); };
        b.dataset.v = val; el.appendChild(b);
      });
    };
    const sync = () => { $('sw-gender').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === draft.gender)); ['sw-skin', 'sw-outfit', 'sw-head', 'sw-headc'].forEach((id, j) => { const key = ['skin', 'outfit', 'head', 'headColor'][j]; $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', String(draft.look[key]) === b.dataset.v)); }); };
    const headsFor = g => g === 'f' ? ['hijab', 'hair'] : ['shemagh', 'ghutra', 'cap', 'hair'];
    const gbox = $('sw-gender'); gbox.innerHTML = '';
    ['m', 'f'].forEach(g => { const b = document.createElement('button'); b.className = 'chip'; b.dataset.v = g; b.textContent = t(g === 'm' ? 'male' : 'female');
      b.onclick = () => { if (draft.gender === g) return; draft.gender = g; draft.look.gender = g; SFX.blip();
        Object.assign(draft.look, g === 'f' ? { head: 'hijab', headColor: HEADC[2], outfit: OUTFITS[3] } : { head: 'shemagh', headColor: HEADC[0], outfit: OUTFITS[0] });
        sw('sw-head', headsFor(g), 'head', false); applyLang(); sync(); };
      gbox.appendChild(b); });
    sw('sw-skin', SKINS, 'skin', true); sw('sw-outfit', OUTFITS, 'outfit', true); sw('sw-head', headsFor(draft.gender), 'head', false); sw('sw-headc', HEADC, 'headColor', true); sync();
    const carBox_ = $('sw-car'); carBox_.innerHTML = '';
    CAR_COLORS.forEach(col => { const b = document.createElement('button'); b.className = 'sw' + (draft.car.col === col ? ' on' : ''); b.style.background = col;
      b.onclick = () => { draft.car.col = col; SFX.horn(); carBox_.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x === b)); }; carBox_.appendChild(b); });
    const pv = $('create-preview').getContext('2d'); let f = 0;
    clearInterval(this.pvTimer);
    this.pvTimer = setInterval(() => { f++; pv.setTransform(1, 0, 0, 1, 0, 0); pv.clearRect(0, 0, 96, 112); pv.setTransform(3, 0, 0, 3, 0, 0); drawCarTop(pv, 16, 19, 3, draft.car.col); drawChar(pv, 16, 35, draft.look, [0, 3, 1, 2][(f / 8 | 0) % 4], 1 + (f % 2)); }, 160);
  },
  begin(state) {
    clearInterval(this.pvTimer);
    this.state = state; this.player = { x: state.x, y: state.y, dir: state.dir || 0, look: state.look, moving: false, inCar: !!state.inCar, sp: 0 };
    if (state.inCar) { this.player.x = state.car.x; this.player.y = state.car.y; this.player.dir = state.car.dir; }
    this.cam.x = Math.max(0, Math.min(MW * T - this.vw, state.x - this.vw / 2)); this.cam.y = Math.max(0, Math.min(MH * T - this.vh, state.y - this.vh / 2));
    $('screen-create').hidden = true; $('screen-title').hidden = true; $('hud').hidden = false; this.mode = 'play'; this.pause = false;
    SFX.init(); SFX.music(); if (this.player.inCar) SFX.engineStart(); this.updateHUD(); this.save();
    if (state.questStep === 0 && !state.introSeen) {
      state.introSeen = true;
      this.dialog([{ who: 'Welcome', en: `Welcome, ${state.name}! Walk with the arrow keys. Press Space to talk.`, ar: '{امشِ|امشي} بالأسهم، {واضغط|واضغطي} Space عشان {تتكلم|تتكلمين} مع الناس.' }, { who: 'Welcome', en: 'Your uncle parked the car by your house. Stand next to it and press Space to drive.', ar: 'عمك وقّف السيارة جنب البيت. {وقف|وقفي} جنبها {واضغط|واضغطي} Space عشان {تسوق|تسوقين}.' }, { who: 'Welcome', en: 'Look for the yellow ! — someone needs your help.', ar: '{دوّر|دوّري} على علامة ! الصفراء — فيه أحد يحتاجك.' }]);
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
    if (this.mode === 'title' || this.mode === 'create') { // slow pan for the title screen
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
    const q = this.state ? this.state.questStep : -1;
    return q === 0 ? ['anas'] : q === 1 ? ['abusaad'] : q >= 3 ? ['guard'] : [];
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
    }
    // warm late-afternoon tint
    c.fillStyle = 'rgba(255,170,90,.06)'; c.fillRect(0, 0, this.vw, this.vh);
    requestAnimationFrame(t2 => this.frame(t2));
  },

  init() {
    applyLang(); World.build(); Traffic.init(); this.resize(); addEventListener('resize', () => this.resize());
    const map = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
    addEventListener('keydown', e => {
      if (e.target.matches('input,textarea')) return;
      if (map[e.code]) { this.keys[map[e.code]] = true; e.preventDefault(); }
      if (['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); this.action(); }
      if (e.code === 'Escape') { if (!$('dash').hidden) this.closeDash(); else if (!$('mission').hidden) Mission.close(); }
      if (e.code === 'KeyP' && this.mode === 'play' && $('dialog').hidden && $('mission').hidden) $('dash').hidden ? this.openDash() : this.closeDash();
    });
    addEventListener('keyup', e => { if (map[e.code]) this.keys[map[e.code]] = false; });
    addEventListener('blur', () => { this.keys = {}; });
    // touch pad
    if (matchMedia('(pointer:coarse)').matches) $('pad').hidden = false;
    document.querySelectorAll('#pad [data-k]').forEach(b => {
      const k = b.dataset.k;
      const down = e => { e.preventDefault(); SFX.init(); if (k === 'act') this.action(); else this.keys[k] = true; };
      const up = e => { e.preventDefault(); if (k !== 'act') this.keys[k] = false; };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    });
    $('dialog').onclick = e => { if (e.target.closest('#dlg-say')) return; this.advance(); };
    $('dlg-say').onclick = () => { if (this.cur) Voice.say(this.cur.en, { kind: this.cur.voice || (/um khalid/i.test(this.cur.who) ? 'f' : 'm'), rate: 0.9 }); };
    $('btn-new').onclick = () => { SFX.init(); $('screen-title').hidden = true; Intro.start(() => this.startCreate()); };
    $('btn-skip').onclick = () => Intro.finish();
    $('btn-continue').onclick = () => { SFX.init(); this.begin(this.load()); };
    $('btn-go').onclick = () => { const n = $('in-name').value.trim(); this.draft.name = n ? n.slice(0, 12) : 'Player'; this.begin(this.draft); };
    $('in-name').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-go').click(); });
    [$('btn-lang'), $('btn-lang-title')].forEach(b => b.onclick = () => { toggleLang(); this.updateHUD(); if (this.mode === 'create') this.startCreate(); if (!$('dash').hidden) this.openDash(); });
    $('btn-sound').onclick = () => { SFX.init(); SFX.toggle(); this.updateHUD(); };
    $('btn-dash').onclick = () => this.openDash();
    $('dash-close').onclick = () => this.closeDash();
    $('m-close').onclick = () => Mission.close();
    addEventListener('beforeunload', () => this.save());
    setInterval(() => this.mode === 'play' && this.save(), 10000);
    this.showTitle();
    requestAnimationFrame(t2 => this.frame(t2));
  },
  action() {
    if (this.mode === 'title' || this.mode === 'create') return;
    if (!$('dialog').hidden) return this.advance();
    if (this.mode !== 'play') return;
    if (this.pause) return;
    this.interact();
  },
};
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load('10px "Pixelify Sans"'), document.fonts.load('10px "Readex Pro"', 'أهلا'), document.fonts.ready]).catch(() => { }) : Promise.resolve())
  .then(() => Game.init());
