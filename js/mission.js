// Mission 1 — "The First Order" (A1). Listen → Read → Speak → Write, all at the café.
const STEPS = ['listen', 'read', 'speak', 'write', 'done'];
const Mission = {
  el: null, body: null, m: null,
  open() {
    const S = Game.state;
    if (!S.m1 || S.m1.finished) S.m1 = { step: 0, order: newOrder(), scores: {}, plays: 0, tries: {}, finished: false };
    this.m = S.m1; this.el = document.getElementById('mission'); this.body = document.getElementById('m-body');
    this.el.hidden = false; Game.pause = true; SFX.open(); this.render();
  },
  close() { Voice.stop(); Speech.stop(); this.el.hidden = true; Game.pause = false; Game.save(); Game.updateHUD(); },
  steps() {
    const box = document.getElementById('m-steps'); box.innerHTML = '';
    STEPS.slice(0, 4).forEach((s, i) => {
      const d = document.createElement('div'); d.className = 'step' + (i < this.m.step ? ' done' : '') + (i === this.m.step ? ' on t-' + s : '');
      d.textContent = (i + 1) + '. ' + t(s); box.appendChild(d);
    });
  },
  ar(txt) { return Game.state.arHelp ? `<div class="ar-help">${ga(txt)}</div>` : ''; },
  next() { this.m.step++; Game.save(); this.render(); },
  render() { this.steps(); this[STEPS[this.m.step]](); this.body.scrollTop = 0; },

  // ---------- 1. LISTEN ----------
  listen() {
    const o = this.m.order, cart = this.m.cart || (this.m.cart = {});
    const msg = `Hi, it's Anas! I'm a bit late. Please order for me: ${orderPhrase(o)}. Thank you!`;
    this.body.innerHTML = `
      <span class="tag t-listen">LISTEN</span>
      <div class="m-title">A voice message from Anas</div>
      <p class="m-text">Listen to Anas. Put his order on the tray.</p>
      ${this.ar('أنس أرسل رسالة صوتية. {اسمعها وحط|اسمعيها وحطي} طلبه في الصينية: كم وايش.')}
      <div class="row"><button class="btn primary" id="l-play">▶ Play message</button><button class="btn" id="l-slow">▶ Slow</button><span id="l-count" class="note"></span></div>
      <div class="items" id="l-items"></div>
      <div class="row"><button class="btn primary" id="l-check">Check tray</button><span id="l-res"></span></div>
      <div id="l-script" class="note"></div>`;
    const count = () => { document.getElementById('l-count').textContent = `Played: ${this.m.plays}`; };
    const play = rate => { this.m.plays++; count(); if (!Voice.say(msg, { kind: 'm', rate, pitch: 1.0 })) document.getElementById('l-script').textContent = 'Your browser has no voice. Message: ' + msg; };
    document.getElementById('l-play').onclick = () => play(0.92);
    document.getElementById('l-slow').onclick = () => play(0.65);
    count();
    const grid = document.getElementById('l-items');
    Object.keys(MENU).forEach(k => {
      const it = document.createElement('div'); it.className = 'item';
      it.appendChild(itemCanvas(k));
      it.insertAdjacentHTML('beforeend', `<div class="nm">${MENU[k].en}</div><div class="qty"><button data-d="-1">−</button><b>0</b><button data-d="1">+</button></div>`);
      const b = it.querySelector('b'), upd = () => { b.textContent = cart[k] || 0; it.classList.toggle('has', !!cart[k]); };
      it.querySelectorAll('button').forEach(btn => btn.onclick = () => { cart[k] = Math.max(0, Math.min(5, (cart[k] || 0) + +btn.dataset.d)); SFX.blip(); upd(); });
      upd(); grid.appendChild(it);
    });
    document.getElementById('l-check').onclick = () => {
      const tries = this.m.tries.listen = (this.m.tries.listen || 0) + 1;
      const ok = Object.keys(MENU).every(k => (cart[k] || 0) === (k === o.drink ? o.dq : k === o.food ? o.fq : 0));
      const res = document.getElementById('l-res');
      if (ok) {
        const sc = Math.max(40, 100 - (tries - 1) * 20 - Math.max(0, this.m.plays - 2) * 5);
        this.m.scores.listen = sc; SFX.ok();
        res.innerHTML = `<b class="ok">Correct! Listening score: ${sc}</b>`;
        Game.learn([MENU[o.drink].one, MENU[o.food].one, NUMW[o.dq], NUMW[o.fq]]);
        Game.achieve('good_ear', sc === 100);
        setTimeout(() => this.next(), 1100);
      } else {
        SFX.bad(); Game.mistake('listen:numbers-items');
        res.innerHTML = `<b class="no">Not quite. Listen again.</b>`;
        if (tries >= 3) document.getElementById('l-script').innerHTML = `<b>Message:</b> "${msg}"`;
      }
    };
  },

  // ---------- 2. READ ----------
  read() {
    const o = this.m.order;
    const lines = Object.keys(MENU).map(k => `<div class="line"><span>${MENU[k].en}</span><span>${MENU[k].price} SAR</span></div>`).join('');
    const qs = [
      { id: 'q1', q: `How much is one ${MENU[o.food].one.replace(/^(plate|piece) of /, '$1 of ')}?`, a: unitPrice(o.food) },
      { id: 'q2', q: `How much do you pay for Anas's order? (${orderPhrase(o)})`, a: orderTotal(o) },
      { id: 'q3', q: 'What time does the café close?', a: 11, alt: 23 },
    ];
    this.body.innerHTML = `
      <span class="tag t-read">READ</span>
      <div class="m-title">The menu board</div>
      <p class="m-text">Read the menu. Answer with numbers.</p>
      ${this.ar('{اقرأ|اقرئي} المنيو زين، {وانتبه|وانتبهي} للعرض الخاص. {جاوب|جاوبي} بالأرقام.')}
      <div class="board"><h3>ABU SAAD CAFÉ</h3>${lines}
        <div class="special">★ TODAY ONLY: all juices are half price! ★</div>
        <div class="hours">Open every day: 7 am – 11 pm</div></div>
      ${qs.map(q => `<div class="q"><label>${q.q}</label><input id="${q.id}" inputmode="decimal" autocomplete="off"><div class="res" id="${q.id}-r"></div></div>`).join('')}
      <div class="row"><button class="btn primary" id="r-check">Check answers</button><span id="r-res"></span></div>`;
    document.getElementById('r-check').onclick = () => {
      const tries = this.m.tries.read = (this.m.tries.read || 0) + 1;
      let right = 0;
      qs.forEach(q => {
        const v = parseNumber(document.getElementById(q.id).value), r = document.getElementById(q.id + '-r');
        const ok = v !== null && (Math.abs(v - q.a) < 0.01 || (q.alt && Math.abs(v - q.alt) < 0.01));
        if (ok) { right++; r.innerHTML = '<span class="ok">✓ Correct</span>'; }
        else { r.innerHTML = '<span class="no">✗ Read again' + (tries >= 2 ? ` — answer: ${q.a}` : '') + '</span>'; Game.mistake('read:' + q.id); }
      });
      const res = document.getElementById('r-res');
      if (right === 3 || tries >= 2) {
        const sc = Math.round(right / 3 * 100) - (tries > 1 && right === 3 ? 15 : 0);
        this.m.scores.read = Math.max(this.m.scores.read || 0, sc); right === 3 ? SFX.ok() : SFX.bad();
        res.innerHTML = `<b>Reading score: ${sc}</b> <button class="btn" id="r-next">Next ▶</button>`;
        document.getElementById('r-next').onclick = () => this.next();
        Game.learn(['price', 'half price', 'open', 'close']);
      } else { SFX.bad(); res.innerHTML = `<b class="no">${right}/3 — try once more.</b>`; }
    };
  },

  // ---------- 3. SPEAK ----------
  speak() {
    const o = this.m.order, model = `Can I have ${orderPhrase(o)}, please?`;
    this.body.innerHTML = `
      <span class="tag t-speak">SPEAK</span>
      <div class="m-title">Order from Abu Saad</div>
      <div class="bubble"><div class="from">ABU SAAD</div>Welcome, welcome! What would you like?</div>
      <p class="m-text">Press the mic and say your order out loud.</p>
      ${this.ar('{اضغط|اضغطي} المايك {وقول|وقولي} الطلب بصوتك. ما يهم اللهجة، المهم يفهمك.')}
      <div class="model" id="s-model">${model}</div>
      <div class="row"><button class="btn mic" id="s-mic" aria-label="Speak"><span class="mic-ico"></span></button>
        <div><div class="transcript" id="s-tr"></div><div id="s-res"></div></div></div>
      <ul class="fb" id="s-fb"></ul>
      <div class="row" id="s-actions"></div>
      <div class="note">Accent doesn't matter. We check if Abu Saad can understand you.</div>`;
    Voice.say('Welcome, welcome! What would you like?', { kind: 'm', rate: 0.9, pitch: 0.85 });
    const mic = document.getElementById('s-mic'), tr = document.getElementById('s-tr'), res = document.getElementById('s-res');
    const actions = document.getElementById('s-actions');
    const showNext = () => { actions.innerHTML = '<button class="btn primary" id="s-next">Next ▶</button>'; document.getElementById('s-next').onclick = () => this.next(); };
    if (!Speech.supported) {
      tr.innerHTML = '<span class="no">This browser can\'t use the microphone for speech. Try Chrome, Edge or Safari.</span>';
      mic.disabled = true;
      actions.innerHTML = '<button class="btn" id="s-skip">Skip for now (no speaking score)</button>';
      document.getElementById('s-skip').onclick = () => this.next();
      return;
    }
    mic.onclick = () => {
      if (Speech.active) { Speech.stop(); return; }
      SFX.blip(); Voice.stop(); mic.classList.add('rec'); tr.textContent = 'Listening…'; res.textContent = '';
      Speech.listen({
        onresult: (alts) => {
          mic.classList.remove('rec');
          let best = null; alts.forEach(a => { const s = scoreSpeech(a.text, o, a.conf); if (!best || s.score > best.score) best = { ...s, text: a.text }; });
          const tries = this.m.tries.speak = (this.m.tries.speak || 0) + 1;
          tr.innerHTML = '“' + best.text.split(/\s+/).map(w => best.hits.some(h => w.toLowerCase().replace(/[^a-z]/g, '').startsWith(h)) ? `<span class="hit">${w}</span>` : w).join(' ') + '”';
          document.getElementById('s-fb').innerHTML = best.parts.map(p => `<li class="${p.ok ? 'ok' : p.half ? 'tip' : 'no'}">${p.ok ? '✓' : p.half ? '½' : '✗'} ${p.en}${p.half ? ' — say the number too' : ''}</li>`).join('');
          this.m.scores.speak = Math.max(this.m.scores.speak || 0, best.score);
          if (best.score >= 60) {
            SFX.ok(); res.innerHTML = `<b class="ok">Abu Saad understood you! Speaking: ${best.score}</b>`;
            Game.achieve('brave_voice', true);
            setTimeout(() => Voice.say(`Sure! That's ${orderTotal(o)} riyals. Coming right up!`, { kind: 'm', rate: 0.9, pitch: 0.85 }), 400);
            showNext();
          } else {
            SFX.bad(); Game.mistake('speak:' + (best.parts.find(p => !p.ok) || {}).k);
            res.innerHTML = `<b class="no">Abu Saad looks confused. Try again! (${best.score})</b>`;
            Voice.say('Sorry, can you say that again?', { kind: 'm', rate: 0.9, pitch: 0.85 });
            if (tries >= 3) showNext();
          }
        },
        onerror: (e) => {
          mic.classList.remove('rec');
          tr.innerHTML = `<span class="no">${e === 'not-allowed' ? 'Microphone blocked. Allow the mic in your browser and try again.' : e === 'no-speech' ? 'I didn\'t hear anything. Try again, a bit louder.' : 'Mic problem: ' + e}</span>`;
          if (e === 'not-allowed') { actions.innerHTML = '<button class="btn" id="s-skip">Skip for now (no speaking score)</button>'; document.getElementById('s-skip').onclick = () => this.next(); }
        },
        onend: () => mic.classList.remove('rec'),
      });
    };
  },

  // ---------- 4. WRITE ----------
  write() {
    const o = this.m.order;
    this.body.innerHTML = `
      <span class="tag t-write">WRITE</span>
      <div class="m-title">Reply to Anas</div>
      <div class="bubble"><div class="from">ANAS</div>Thanks!! I'm almost there. Where are you sitting? And what did you get for me?</div>
      <p class="m-text">Write a reply. Answer both questions.</p>
      ${this.ar('{اكتب|اكتبي} ردّ: وين {جالس|جالسة}؟ وايش {طلبت|طلبتي} له؟ جملتين على الأقل.')}
      <div class="chips-help">${['I am sitting', 'near the window', 'next to the door', 'outside', 'I ordered', 'for you', 'See you soon!'].map(c => `<button class="chip" data-c="${c}">${c}</button>`).join('')}</div>
      <textarea id="w-text" placeholder="Hi Anas! ..." spellcheck="false" dir="ltr">${this.m.draft || ''}</textarea>
      <div class="row"><button class="btn primary" id="w-check">Check my message</button><span id="w-res"></span></div>
      <ul class="fb" id="w-fb"></ul>
      <div class="row" id="w-actions"></div>
      <div class="note">Prototype checker: simple rules for grammar, spelling and meaning. The full version will use AI feedback.</div>`;
    const ta = document.getElementById('w-text');
    ta.oninput = () => { this.m.draft = ta.value; };
    this.body.querySelectorAll('.chip').forEach(ch => ch.onclick = () => {
      const s = ta.selectionStart, v = ta.value, ins = (s && !/\s$/.test(v.slice(0, s)) ? ' ' : '') + ch.dataset.c;
      ta.value = v.slice(0, s) + ins + v.slice(ta.selectionEnd); ta.focus(); ta.selectionStart = ta.selectionEnd = s + ins.length; this.m.draft = ta.value; SFX.blip();
    });
    document.getElementById('w-check').onclick = () => {
      if (ta.value.trim().length < 3) { SFX.bad(); return; }
      const r = checkWriting(ta.value, o), tries = this.m.tries.write = (this.m.tries.write || 0) + 1;
      document.getElementById('w-fb').innerHTML = r.fb.map(f => `<li class="${f.c}">${f.c === 'ok' ? '✓' : f.c === 'tip' ? '•' : '✗'} ${f.en}${Game.state.arHelp && f.c !== 'ok' ? `<br><span dir="rtl" style="font-family:var(--font-ar);color:#5a4a6e">${ga(f.ar)}</span>` : ''}</li>`).join('');
      r.mistakes.forEach(x => Game.mistake('write:' + x));
      this.m.scores.write = Math.max(this.m.scores.write || 0, r.score);
      document.getElementById('w-res').innerHTML = `<b class="${r.score >= 70 ? 'ok' : 'no'}">Writing: ${r.score}</b>`;
      r.score >= 70 ? SFX.ok() : SFX.bad();
      const a = document.getElementById('w-actions');
      if (r.score >= 70 || tries >= 3) {
        a.innerHTML = `<button class="btn primary" id="w-send">Send to Anas ▶</button>${r.score < 90 ? ' <span class="note">or fix it and check again</span>' : ''}`;
        document.getElementById('w-send').onclick = () => { Game.achieve('writer', r.score >= 70); Game.learn(['sitting', 'near', 'next to', 'ordered']); this.next(); };
      } else a.innerHTML = '<span class="note">Fix the ✗ points and check again.</span>';
    };
  },

  // ---------- RESULTS ----------
  done() {
    const sc = this.m.scores, S = Game.state;
    let gainXP = 0;
    ['listen', 'read', 'speak', 'write'].forEach(k => { gainXP += Math.round((sc[k] || 0) / 2); });
    const gainDates = 10 + Math.round(gainXP / 10);
    if (!this.m.finished) {
      this.m.finished = true;
      ['listen', 'read', 'speak', 'write'].forEach(k => { if (sc[k] !== undefined) S.skills[k] = Math.max(S.skills[k] || 0, sc[k]); });
      S.history.push({ at: Date.now(), m: 'm1', scores: { ...sc } });
      S.missions.m1 = (S.missions.m1 || 0) + 1;
      Game.addXP(gainXP); Game.addDates(gainDates); Game.achieve('first_order', true);
      S.questStep = Math.max(S.questStep, 2);
      Game.save(); Game.updateHUD();
    }
    const cell = k => `<div><span class="tag t-${k}" style="margin:0">${t(k)}</span><b>${sc[k] ?? '—'}</b></div>`;
    this.body.innerHTML = `
      <div class="m-title">Mission complete: The First Order</div>
      <p class="m-text">Anas arrives and finds his ${MENU[this.m.order.drink].one} waiting. "Wow, you did it all in English!"</p>
      <div class="big-score">${['listen', 'read', 'speak', 'write'].map(cell).join('')}</div>
      <p class="m-text">+${gainXP} XP &nbsp; +${gainDates} dates</p>
      ${this.ar('خلصت المهمة! درجاتك في المهارات الأربع تنحفظ في ملفك. الإكس بي للعبة، والدرجات لمستواك الحقيقي في الإنجليزي.')}
      <div class="row"><button class="btn primary" id="d-ok">Back to the village</button><button class="btn" id="d-again">Play again (new order)</button></div>`;
    document.getElementById('d-ok').onclick = () => { this.close(); Game.dialog([{ who: 'Anas', en: 'Thank you! Now show the guard at the east gate how good your English is.', ar: 'شكراً! الحين {روح ورّ|روحي ورّي} الحارس عند البوابة الشرقية مستواك.' }]); S.questStep = Math.max(S.questStep, 3); Game.updateHUD(); };
    document.getElementById('d-again').onclick = () => { S.m1 = null; this.open(); };
  },
};

// Web Speech recognition wrapper.
const Speech = {
  supported: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
  rec: null, active: false,
  listen({ onresult, onerror, onend }) {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = this.rec = new R(); rec.lang = 'en-US'; rec.interimResults = false; rec.maxAlternatives = 4; rec.continuous = false;
    let got = false; this.active = true;
    rec.onresult = e => { got = true; const r = e.results[0]; const alts = []; for (let i = 0; i < r.length; i++) alts.push({ text: r[i].transcript, conf: r[i].confidence || 0.7 }); onresult(alts); };
    rec.onerror = e => { got = true; onerror && onerror(e.error); };
    rec.onend = () => { this.active = false; if (!got) onerror && onerror('no-speech'); onend && onend(); };
    try { rec.start(); } catch (e) { this.active = false; onerror && onerror(e.message); }
  },
  stop() { if (this.rec && this.active) try { this.rec.stop(); } catch (e) { } this.active = false; },
};
