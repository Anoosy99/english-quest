// Help button: knows where the player is (map, phone, conversation) and gives hints step by step.
// Each press on the same moment gives more help. Big hints (examples, starters) slightly cap that answer's score.
const PLACES = {
  office: { x: 9 * T + 8, y: 22 * T, en: 'the Business Tower (the tall glass building, south-west)', ar: 'برج الأعمال (المبنى الزجاجي الطويل، جنوب غرب)' },
  university: { x: 39 * T + 8, y: 12 * T, en: 'the University (north-east, blue door)', ar: 'الجامعة (شمال شرق، الباب الأزرق)' },
  airport: { x: 45 * T + 8, y: 16 * T, en: 'the Airport (far east, at the end of the main road)', ar: 'المطار (أقصى الشرق، آخر الطريق الرئيسي)' },
  home: { x: 13 * T + 8, y: 13 * T, en: 'your apartment (the house with the green door)', ar: 'شقتك (البيت اللي بابه أخضر)' },
};
const Help = {
  level: 0, target: null, until: 0,
  reset() { this.level = 0; this.hide(); },
  hide() { ['help', 'sc-hint', 'ph-hint'].forEach(id => { const e = $(id); if (e) e.hidden = true; }); },
  ctx() {
    if (!$('scene').hidden && Scene.cur) return 'scene';
    if (!$('phone').hidden) return 'phone';
    if (!$('dialog').hidden) return 'dialog';
    return 'world';
  },
  open() {
    if (!Game.state || !Game.state.life) return;
    SFX.blip(); Game.mistake('help:' + this.ctx());
    const h = this[this.ctx()](this.level);
    this.level++;
    const arOn = Game.state.arHelp, ctx = this.ctx(), box = $(ctx === 'scene' ? 'sc-hint' : ctx === 'phone' ? 'ph-hint' : 'help');
    this.hide();
    box.innerHTML = `<b class="h-tag">Help</b><div>${h.en}</div>${arOn && h.ar ? `<p class="ar-help">${ga(h.ar)}</p>` : ''}${h.extra || ''}
      <div class="row">${h.more ? '<button class="btn small primary h-more">More help</button>' : ''}<button class="btn small h-close">Got it</button></div>`;
    box.hidden = false;
    box.querySelectorAll('.h-more').forEach(b => b.onclick = e => { e.stopPropagation(); this.open(); });
    box.querySelectorAll('.h-close').forEach(b => b.onclick = e => { e.stopPropagation(); box.hidden = true; });
    h.after && h.after();
  },
  world() {
    const s = Life.step(), L = Life.L;
    if (L.done) return { en: esc(Life.goal()) + ' Meanwhile, explore the city, buy a coffee, or drive around.', ar: 'خلصت الفصل. {استكشف|استكشفي} المدينة أو {اشرب|اشربي} قهوة.' };
    if (['mail', 'reply', 'chat'].includes(s.k)) return { en: 'Your next step is on your phone. Tap the <b>Phone</b> button at the top (or press M).', ar: 'خطوتك الجاية في الجوال. {اضغط|اضغطي} زر Phone فوق (أو M).', after: () => { $('btn-phone').classList.add('pulse'); setTimeout(() => $('btn-phone').classList.remove('pulse'), 4000); } };
    if (s.k === 'meet') {
      const p = PLACES[s.place], when = L.day < L.meetDay ? ` It is on <b>${dayName(L.meetDay)}</b>, so sleep at your apartment first.` : ` Be there by <b>${clockStr(s.start)}</b>. It is ${clockStr(L.min)} now.`;
      return { en: `Go to ${p.en}.${when} Walk or drive there, face the door and press <b>Space</b>. Follow the yellow arrow.`, ar: `{روح|روحي} ${p.ar}. {امش|امشي} أو {سوق|سوقي} لين توصل، {قابل|قابلي} الباب و{اضغط|اضغطي} Space. {اتبع|اتبعي} السهم الأصفر.`,
        after: () => this.guide(L.day < L.meetDay ? 'home' : s.place) };
    }
    if (s.k === 'result') return { en: 'The result comes tomorrow morning. Go to your apartment and sleep. Follow the yellow arrow.', ar: 'النتيجة توصل بكرة الصبح. {روح|روحي} شقتك و{نام|نامي}.', after: () => this.guide('home') };
    return { en: esc(Life.goal()) };
  },
  guide(place) { this.target = PLACES[place]; this.until = performance.now() + 15000; },
  dialog() {
    const L = Game.cur || {};
    return { en: 'Tap the box to continue. Tap <b>Hear it</b> to listen again.' + (L.choices ? ' Then choose one of the answers.' : ''), ar: '{اضغط|اضغطي} على الصندوق عشان {تكمل|تكملين}. {اضغط|اضغطي} Hear it عشان {تسمع|تسمعين} مرة ثانية.' };
  },
  phone(lv) {
    const v = Phone.view, L = Life.L, s = Life.step();
    if (v === 'read') {
      const m = L.inbox[Phone.arg];
      if (m.form && !m.formDone) {
        if (lv === 0) return { more: true, en: 'Read the email and find the answers for the boxes: look for days, times and numbers.', ar: '{اقرأ|اقرئي} الإيميل و{دوّر|دوّري} على الأجوبة: الأيام، الأوقات، والأرقام.' };
        return { en: 'I highlighted the important parts in yellow.', ar: 'ظلّلت لك الأماكن المهمة بالأصفر.', after: () => this.highlight(m) };
      }
      if (s && s.k === 'reply' && s.mail === m.id && !m.replied) return { en: 'Tap <b>Reply</b> to answer this email.', ar: '{اضغط|اضغطي} Reply عشان {ترد|تردين}.' };
      return { en: 'Go back and check your other apps.', ar: '{ارجع|ارجعي} {وشوف|وشوفي} باقي التطبيقات.' };
    }
    if ((v === 'compose' || (v === 'chat' && $('cp-text'))) && s && s.need) {
      const need = s.need(Game.state);
      if (lv === 0) return { more: true, en: 'Your message should include:<ul class="fb">' + need.map(n => `<li class="tip">• ${esc(n.en)}</li>`).join('') + '</ul>', ar: 'رسالتك لازم يكون فيها النقاط هذي.' };
      const sample = s.chips(Game.state).join(' ');
      return { en: `Example:<div class="model">${esc(sample)}</div>`, ar: 'هذا مثال. {عدّل|عدّلي} عليه بكلامك.', extra: '<button class="btn small" id="help-use">Use as a start</button>',
        after: () => { $('help-use').onclick = () => { $('cp-text').value = sample; s._helped = true; this.hide(); }; } };
    }
    return { en: esc(Life.goal()), ar: '' };
  },
  scene(lv) {
    const c = Scene.cur, t = c.t;
    if (t.listen) {
      if (lv === 0) return { more: true, en: esc(t.simple || 'Listen again carefully.') + ' I will play it again, slower.', ar: t.ar, after: () => Voice.say(c.text, { who: Scene.def.who, rate: 0.75 }) };
      return { en: 'Here is the text with the answers highlighted.', ar: 'هذا النص، والأجوبة مظللة.', after: () => { c.peek = true; const el = $('sc-text'); el.classList.remove('blur'); el.innerHTML = this.mark(c.text, t.notes.fields); } };
    }
    if (lv === 0) return { more: true, en: `In simple words: <b>${esc(t.simple || t.tip || '')}</b>`, ar: t.ar, after: () => Voice.say(c.text, { who: Scene.def.who, rate: 0.75 }) };
    if (lv === 1) return { more: true, en: `Start like this:<div class="model">${esc(t.starter || '')}</div>Fill the blanks with your own words.`, ar: '{ابدأ|ابدئي} كذا، و{عبّ|عبّي} الفراغات بكلامك.', after: () => { c.helped = true; } };
    return { en: 'Here is the question as text.', ar: 'هذا السؤال مكتوب.', after: () => { $('sc-text').classList.remove('blur'); } };
  },
  mark(text, fields) {
    let h = esc(text);
    fields.forEach(f => [...(f.a || []), ...(f.num || []).map(String)].forEach(a => {
      if (String(a).length < 2 && !/^\d$/.test(a)) return;
      const re = new RegExp('(' + String(a).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/(\d)(?=\d)/g, '$1[: ]?') + ')', 'i');
      h = h.replace(re, '<mark>$1</mark>');
    }));
    return h;
  },
  highlight(m) { const p = document.querySelector('#ph-screen .mail p'); if (p) p.innerHTML = this.mark(m.body, m.form.fields).replace(/\n/g, '<br>'); Life.L.inbox[Phone.arg].helped = true; },
  drawArrow(c, cam, time) {
    if (!this.target || time > this.until) return;
    const x = this.target.x - cam.x, y = this.target.y - cam.y - 10 + Math.sin(time / 150) * 3, W = c.canvas.width, H = c.canvas.height;
    c.fillStyle = '#f2b43c'; c.strokeStyle = '#1b1430'; c.lineWidth = 1;
    if (x > 8 && x < W - 8 && y > 8 && y < H - 8) { c.beginPath(); c.moveTo(x - 7, y - 10); c.lineTo(x + 7, y - 10); c.lineTo(x, y); c.closePath(); c.fill(); c.stroke(); return; }
    const cx = W / 2, cy = H / 2, a = Math.atan2(y - cy, x - cx), ex = cx + Math.cos(a) * (W / 2 - 14), ey = cy + Math.sin(a) * (H / 2 - 14);
    c.save(); c.translate(ex, ey); c.rotate(a); c.beginPath(); c.moveTo(10, 0); c.lineTo(-6, -8); c.lineTo(-6, 8); c.closePath(); c.fill(); c.stroke(); c.restore();
  },
};
