// Life simulation: clock, phone (mail / chats / calendar / bank), story paths, spoken conversations.
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dayName = d => DAYS[(d - 1) % 7];
function clockStr(m) { const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60); return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const PEOPLE = {
  lina: { name: 'Lina Haddad', role: 'HR Manager', look: { skin: 1, outfit: '#2f4a6b', head: 'hijab', headColor: '#d9c7a7', gender: 'f' } },
  hassan: { name: 'Dr. Hassan', role: 'Professor', look: { skin: 2, outfit: '#f4f1ea', head: 'ghutra', headColor: '#f4f1ea' } },
  agent: { name: 'Check-in agent', role: 'Falcon Air', look: { skin: 3, outfit: '#1f3d6b', head: 'hijab', headColor: '#1f3d6b', gender: 'f' } },
};
const COMPANIES = ['Bluefin Tech', 'Dune Logistics', 'Coral Media'];
const QUESTION = { re: /\?|^\s*(what|when|where|how|can|could|is|are|do|does|will|would|who|which)\b/i, en: 'Ask a real question (What…? / When…? / Can I…?)' };
const GREET = { re: /^\s*(dear|hello|hi|hey|good (morning|afternoon|evening))\b/i, en: 'Start with a greeting: "Dear Lina," or "Hello,"' };
const CLOSE = { re: /\b(regards|thank you|thanks|best|sincerely|see you)\b/i, en: 'End politely: "Thank you" / "Best regards,"' };

// ---------- the three paths ----------
const STORIES = {
  job: {
    title: 'Job seeker', ar: 'باحث عن عمل', blurb: 'Fresh graduate. Land your first job: emails, interviews, salary.',
    steps: [
      { k: 'mail', id: 'inv', goal: 'Check your email on your phone.',
        mail: S => { const c = COMPANIES[S.life.try % 3], d = dayName(S.life.planDay); return { from: `Lina Haddad · ${c}`, subject: 'Interview invitation: Junior Assistant',
          body: `Dear ${S.name},\n\nThank you for applying for the Junior Assistant job at ${c}.\n\nWe would like to invite you to an interview on ${d} at 10:00 am. Our office is in the Business Tower (the tall glass building), 3rd floor.\n\nPlease reply to this email to confirm, and bring a copy of your CV.\n\nBest regards,\nLina Haddad\nHR Team`,
          form: { title: 'Add to calendar', fields: [{ l: 'Day', a: [d] }, { l: 'Time', num: [10, 1000] }, { l: 'What to bring', a: ['cv', 'resume'] }] } }; } },
      { k: 'reply', mail: 'inv', goal: 'Reply to Lina and confirm the interview.', formal: true, min: 15,
        need: S => [GREET, { re: /\b(confirm|attend|will be there|see you|i('| wi)ll come|i can come|happy to come|pleased to)\b/i, en: 'Confirm that you will come.' },
          { re: new RegExp('\\b' + dayName(S.life.planDay) + '\\b', 'i'), en: `Mention the day (${dayName(S.life.planDay)}).` }, { re: /\b10\b|\bten\b/i, en: 'Mention the time (10:00 am).' }, CLOSE],
        chips: S => ['Dear Lina,', 'Thank you for the invitation.', `I confirm that I will attend the interview on ${dayName(S.life.planDay)} at 10:00 am.`, 'I will bring my CV.', 'Best regards,'],
        answer: { from: 'Lina Haddad', subject: 'Re: Interview invitation', body: 'Thank you for confirming. See you soon!\n\nLina' } },
      { k: 'meet', place: 'office', scene: 'interview', dayPlus: 1, from: 570, to: 660, start: 600, goal: S => `Go to the Business Tower on ${dayName(S.life.meetDay)} at 10:00 am.` },
      { k: 'result', goal: 'Sleep. The result comes by email tomorrow morning.' },
    ],
  },
  student: {
    title: 'University student', ar: 'طالب جامعي', blurb: 'First week at an English-taught university: classes, group projects, presentations.',
    steps: [
      { k: 'mail', id: 'prof', goal: 'Check your email on your phone.',
        mail: S => ({ from: 'Dr. Hassan · Business English 101', subject: 'Welcome to class!',
          body: `Dear students,\n\nWelcome to Business English 101! Our first class is today, ${dayName(S.life.planDay)}, at 11:00 am in the University building, Room 12.\n\nIn the first class, every student will introduce themselves: your name, where you are from, what you study, and one hobby.\n\nSee you soon,\nDr. Hassan`,
          form: { title: 'Add to calendar', fields: [{ l: 'Time', num: [11, 1100] }, { l: 'Room', num: [12] }, { l: 'Prepare: introduce your…', a: ['name', 'self', 'yourself', 'myself', 'hobby'] }] } }) },
      { k: 'chat', thread: 'group', name: 'BE101 · Group 3', goal: 'Answer your class group chat.', min: 6,
        msgs: [{ f: 'Faisal', t: 'hey everyone, who is in group 3?' }, { f: 'Reem', t: 'me! we need a topic for the project' }, { f: 'Faisal', t: 'any ideas? and say hi lol' }],
        need: () => [{ re: /\b(hi|hello|hey|salam)\b/i, en: 'Say hi.' }, { re: /\b(i am|i'm|me too|me)\b/i, en: 'Say you are in the group: "I\'m in group 3 too."' },
          { re: /\b(how about|what about|maybe|i think|let's|lets|idea|topic|we can)\b/i, en: 'Suggest a topic: "How about social media?"' }],
        chips: () => ['Hi everyone!', "I'm in group 3 too.", 'How about social media?', 'I think', 'sounds good'],
        answer: [{ f: 'Reem', t: 'welcome!! social media is a good idea' }, { f: 'Faisal', t: 'deal. see you in class' }] },
      { k: 'meet', place: 'university', scene: 'lecture', dayPlus: 0, from: 630, to: 720, start: 660, goal: 'Go to the University at 11:00 am for your first class.' },
      { k: 'result', goal: 'Sleep. Dr. Hassan will email your feedback tomorrow.' },
    ],
  },
  abroad: {
    title: 'Moving abroad', ar: 'مسافر للدراسة برا', blurb: 'You got a place for a master\'s in Manchester. Flights, landlords, a new country.',
    steps: [
      { k: 'mail', id: 'flight', goal: 'Check your email on your phone.',
        mail: S => ({ from: 'Falcon Air', subject: 'Your flight to Manchester',
          body: `Dear ${S.name},\n\nThank you for flying with Falcon Air.\n\nFlight: FA 207 to Manchester\nDate: ${dayName(S.life.planDay)}\nDeparture: 3:00 pm\nCheck-in closes: 2:00 pm\n\nYou can take one bag (23 kg). Please arrive at the airport early.\n\nHave a nice trip!`,
          form: { title: 'Trip planner', fields: [{ l: 'Flight number', a: ['fa207', '207'] }, { l: 'Check-in closes at', num: [2, 14, 200, 1400] }, { l: 'Bag limit (kg)', num: [23] }] } }) },
      { k: 'chat', thread: 'landlord', name: 'Mr. Collins (landlord)', goal: 'Answer your new landlord in Manchester.', min: 8, formal: true,
        msgs: [{ f: 'Mr. Collins', t: 'Hello! I am your landlord in Manchester. When do you arrive? I can meet you at the flat with the keys.' }],
        need: S => [GREET, { re: /\b(arrive|land|get there|be there|come)\b/i, en: 'Say when you arrive: "I arrive on…"' },
          { re: new RegExp('\\b(' + dayName(S.life.planDay) + '|tomorrow|evening|night|morning|pm|am|\\d)', 'i'), en: 'Give a day or time.' }, CLOSE],
        chips: S => ['Hello Mr. Collins,', `I arrive on ${dayName(S.life.planDay)}`, 'in the evening.', 'Thank you for your help!'],
        answer: [{ f: 'Mr. Collins', t: 'Perfect, see you then. Safe flight!' }] },
      { k: 'meet', place: 'airport', scene: 'checkin', dayPlus: 1, from: 720, to: 840, start: 750, goal: S => `Go to the Airport on ${dayName(S.life.meetDay)} between 12:00 and 2:00 pm.` },
      { k: 'result', goal: 'Chapter done!' },
    ],
  },
};

// ---------- spoken scenes ----------
const SCENES = {
  interview: { who: 'lina', intro: 'You sit down in a small meeting room on the 3rd floor.', turns: [
    { say: () => 'Good morning! Thank you for coming. Please, tell me a little about yourself.', min: 12, tip: 'Your name, where you are from, what you studied.', simple: 'She wants to know who you are: your name, your city, and what you studied.', ar: 'تبي تعرف مين {أنت|أنتِ}: اسمك، مدينتك، ووش {درست|درستي}.', starter: 'My name is ___. I am from ___. I graduated in ___ from ___ University.',
      need: [{ re: /\b(my name|i am|i'm)\b/i, en: 'Say who you are ("My name is…")' }, { re: /\b(study|studied|graduated|graduate|degree|university|college|major)\b/i, en: 'Say what you studied.' }, { re: /\b(from|live|born)\b/i, en: 'Say where you are from.' }] },
    { say: S => `Nice. Why do you want to work at ${COMPANIES[S.life.try % 3]}?`, min: 9, tip: 'Start with "Because…".', simple: 'Why this company? Give one or two reasons.', ar: 'ليش هالشركة بالذات؟ {اعط|اعطي} سبب أو سببين.', starter: 'I want to work here because ___. I would like to learn ___.',
      need: [{ re: /\bbecause\b/i, en: 'Give a reason with "because".' }, { re: /\b(learn|grow|experience|career|team|company|interested|love|like|good|skills)\b/i, en: 'Say what you like about the job or company.' }] },
    { say: () => 'What are your strengths?', min: 7, tip: '"I am good at…" / "I am hard-working…"', simple: 'What are you good at?', ar: 'وش الأشياء اللي {أنت قوي|أنتِ قوية} فيها؟', starter: 'I am good at ___. I am also ___ and ___.',
      need: [{ re: /\b(good at|strength|hard.?working|organi[sz]ed|team|fast learner|communicat|creative|reliable|i am (a )?(good|great|friendly|patient|honest))/i, en: 'Name a strength ("I am good at…").' }] },
    { say: () => 'Let me tell you about the job. We work from Sunday to Thursday, from 8 am to 4 pm. The salary is seven thousand riyals a month.', listen: true, simple: 'Listen for: which days you work, when work finishes, and the salary.', ar: 'انتبه لثلاث أشياء: أيام الدوام، متى يخلص الدوام، والراتب.',
      notes: { title: 'Your notes', fields: [{ l: 'Work days: from', a: ['sunday'] }, { l: 'Finish time', num: [4, 16, 400] }, { l: 'Salary (SAR)', num: [7000, 7] }] } },
    { say: () => 'Do you have any questions for me?', min: 4, tip: 'Ask something: "When can I start?"', simple: 'Now you ask her one question.', ar: 'الحين {أنت|أنتِ} {اسأل|اسألي}ها سؤال واحد.', starter: 'When can I start? / How big is the team?', need: [QUESTION] },
  ], end: () => 'Thank you very much. We will email you tomorrow morning.' },
  lecture: { who: 'hassan', intro: 'Room 12 is full. Dr. Hassan smiles and points at you.', turns: [
    { say: () => 'Good morning, everyone. Let\'s start with you. Please introduce yourself: your name, where you are from, what you study, and one hobby.', min: 14, tip: 'Name, city, major, hobby.', simple: 'Introduce yourself: name, city, major, and one hobby.', ar: '{عرّف|عرّفي} بنفسك: الاسم، المدينة، التخصص، وهواية.', starter: 'Hi, I am ___. I am from ___. I study ___. In my free time, I like ___.',
      need: [{ re: /\b(my name|i am|i'm)\b/i, en: 'Say your name.' }, { re: /\b(from|live)\b/i, en: 'Say where you are from.' }, { re: /\b(study|studying|major|student|business|engineering|medicine|computer|law|design)\b/i, en: 'Say what you study.' }, { re: /\b(hobby|like|love|enjoy|play|playing|watch|read|reading|gaming|football|gym)\b/i, en: 'Say a hobby ("I like…").' }] },
    { say: () => 'Thank you. Now, homework: please read chapter two, and write one paragraph about your dream job. Send it to me by Thursday.', listen: true, simple: 'Listen for: which chapter, what to write about, and which day to send it.', ar: 'انتبه: أي فصل، تكتب عن وش، وأي يوم ترسله.',
      notes: { title: 'Homework notes', fields: [{ l: 'Read chapter', num: [2], a: ['two'] }, { l: 'Write about', a: ['dreamjob', 'job'] }, { l: 'Send by (day)', a: ['thursday'] }] } },
    { say: () => 'Any questions before we finish?', min: 4, tip: 'Ask something about the class or homework.', simple: 'Ask the professor one question.', ar: '{اسأل|اسألي} الدكتور سؤال واحد.', starter: 'How long should the paragraph be? / Can I send it by email?', need: [QUESTION] },
  ], end: () => 'Great first class, everyone. See you on Tuesday!' },
  checkin: { who: 'agent', intro: 'The Falcon Air desk is busy. It\'s your turn.', turns: [
    { say: () => 'Good afternoon! Where are you flying to today?', min: 3, tip: 'Say your destination.', simple: 'Where is your flight going?', ar: 'رحلتك لوين؟', starter: "I'm flying to Manchester.", need: [{ re: /manchester/i, en: 'Say "Manchester".' }, { re: /\b(i am|i'm|flying|going|to)\b/i, en: 'Use a full sentence: "I\'m flying to Manchester."' }] },
    { say: () => 'Can I see your passport, please?', min: 2, tip: 'Hand it over politely.', simple: 'She wants your passport. Give it to her.', ar: 'تبي جوازك. {عطها|عطيها} إياه.', starter: 'Sure, here you are.', need: [{ re: /\b(here|sure|yes|of course|okay|ok)\b/i, en: 'Say "Here you are." / "Sure."' }] },
    { say: () => 'Do you have any bags to check in?', min: 3, tip: 'How many bags?', simple: 'Do you have a suitcase to put on the plane?', ar: 'عندك شنطة تشحنها؟', starter: 'Yes, I have one bag.', need: [{ re: /\b(one|two|1|2|yes|no|bag|bags|suitcase)\b/i, en: 'Say how many bags ("Yes, one bag.")' }] },
    { say: () => 'Would you like a window seat or an aisle seat?', min: 3, tip: 'Choose one, politely.', simple: 'Do you want a seat next to the window, or next to the walkway?', ar: 'تبي مقعد جنب الشباك ولا جنب الممر؟', starter: 'A window seat, please.', need: [{ re: /\b(window|aisle)\b/i, en: 'Choose "window" or "aisle".' }, { re: /\b(please|thank)/i, en: 'Add "please".' }] },
    { say: () => 'Here is your boarding pass. Your gate is B12, and boarding starts at 2:30 pm. Have a nice flight!', listen: true, simple: 'Listen for your gate (letter + number) and the boarding time.', ar: 'انتبه لرقم البوابة (حرف + رقم) ووقت الصعود للطيارة.',
      notes: { title: 'Boarding notes', fields: [{ l: 'Gate', a: ['b12'] }, { l: 'Boarding time', a: ['230', '1430', '2:30'] }] } },
  ], end: () => 'Enjoy your flight!' },
};

// ---------- checking ----------
function checkForm(fields, vals) {
  let right = 0; const res = fields.map((f, i) => {
    const v = vals[i] || '', n = norm(v), num = parseNumber(v);
    const ok = !!n && ((f.a || []).some(a => n.includes(norm(a))) || (f.num || []).some(x => num !== null && Math.abs(num - x) < 0.01) || (f.num || []).some(x => n.includes(String(x))));
    if (ok) right++; return ok;
  });
  return { score: Math.round(right / fields.length * 100), res };
}
function checkText(text, need, { formal = false, min = 8 } = {}) {
  const raw = text.trim(), words = raw.match(/[A-Za-z'é]+/g) || [], fb = [], mistakes = [];
  const hit = need.filter(n => n.re.test(raw));
  need.forEach(n => { if (!n.re.test(raw)) { fb.push({ c: 'no', en: n.en }); mistakes.push('content:' + n.en.slice(0, 30)); } });
  let content = Math.round(hit.length / need.length * 50);
  let form = 25;
  const sentences = raw.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  if (formal) {
    if (/(^|\s)i(\s|'|$)/.test(raw)) { form -= 9; fb.push({ c: 'no', en: 'Write "I" as a capital letter.' }); mistakes.push('capital-i'); }
    if (sentences.some(s => /^[a-z]/.test(s))) { form -= 8; fb.push({ c: 'no', en: 'Start each sentence with a capital letter.' }); mistakes.push('capitals'); }
    if (!/[.!?,]$/.test(raw)) { form -= 8; fb.push({ c: 'no', en: 'End with a full stop.' }); mistakes.push('punctuation'); }
  }
  const len = Math.min(10, Math.round(words.length / min * 10));
  if (words.length < min) fb.push({ c: 'tip', en: `A bit short. Try ${min}+ words.` });
  let acc = 15;
  GRAMMAR.forEach(g => { if (g.en && g.re.test(raw)) { acc -= 5; fb.push({ c: 'no', en: g.en }); mistakes.push('grammar:' + g.en.slice(0, 18)); } });
  const unknown = [...new Set(words.map(w => w.toLowerCase()).filter(w => w.length > 3 && !DICT.has(w)))];
  unknown.map(w => ({ w, s: suggest(w) })).filter(x => x.s && lev(x.w, x.s) === 1).slice(0, 3)
    .forEach(x => { acc -= 3; fb.push({ c: 'tip', en: `Spelling: "${x.w}" → "${x.s}"?` }); mistakes.push('spell:' + x.s); });
  const score = Math.max(0, Math.min(100, content + Math.max(0, form) + len + Math.max(0, acc)));
  if (!fb.length) fb.push({ c: 'ok', en: 'Clear and correct. Nice.' });
  return { score, fb, mistakes, words: words.length };
}
function scoreAnswer(text, turn, conf = 0.8) {
  const words = (text.match(/[A-Za-z']+/g) || []).length;
  const hit = turn.need.filter(n => n.re.test(text));
  const score = Math.round(hit.length / turn.need.length * 60 + Math.min(1, words / turn.min) * 25 + 15 * Math.max(0.3, Math.min(1, conf)));
  return { score: Math.min(100, score), missing: turn.need.filter(n => !n.re.test(text)).map(n => n.en), words };
}

// ---------- engine ----------
const Life = {
  get L() { return Game.state.life; },
  story() { return STORIES[this.L.path]; },
  step() { return this.story().steps[this.L.step]; },
  init(path) {
    Game.state.life = { path, day: 1, min: 8 * 60, money: 1500, inbox: [], chats: {}, cal: [], step: 0, try: 0, scores: {}, warned: false, done: false };
    this.startStep();
  },
  goal() { if (!this.L) return ''; if (this.L.done) return this.L.doneGoal || 'Chapter complete! More coming soon.'; const s = this.step(); return typeof s.goal === 'function' ? s.goal(Game.state) : s.goal; },
  startStep() {
    const s = this.step(), S = Game.state, L = this.L;
    if (s.k === 'mail') { const meet = this.story().steps.find(x => x.k === 'meet'); L.planDay = L.day + (meet ? meet.dayPlus : 1); this.deliver(s.id, s.mail(S)); }
    if (s.k === 'chat') { L.chats[s.thread] = { name: s.name, msgs: s.msgs.map(m => ({ ...m })), unread: true, open: true }; Game.toast('New message: ' + s.name); SFX.coin(); }
    if (s.k === 'meet') { L.meetDay = Math.max(L.day, L.planDay || L.day); L.cal.push({ day: L.meetDay, min: s.start, what: { office: 'Job interview · Business Tower', university: 'Class · University, Room 12', airport: 'Check-in · Airport' }[s.place] }); }
    if (s.k === 'result') L.resultDay = L.day + 1;
    Game.updateHUD(); Game.save();
  },
  next() { this.L.step++; this.startStep(); },
  deliver(id, m) { this.L.inbox.unshift({ id, ...m, at: `${dayName(this.L.day)} ${clockStr(this.L.min)}`, read: false }); Game.toast('New email: ' + m.subject); SFX.coin(); Game.updateHUD(); },
  unread() { const L = this.L; if (!L) return 0; return L.inbox.filter(m => !m.read).length + Object.values(L.chats).filter(c => c.unread).length; },
  skill(k, v) { const S = Game.state; S.skills[k] = Math.max(S.skills[k] || 0, v); (this.L.scores[k] = this.L.scores[k] || []).push(v); Game.addXP(Math.round(v / 4)); },
  tick(dt) {
    const L = this.L; if (!L) return;
    L.min += dt * 1.2; // 1 real second ≈ 1.2 game minutes
    const c = `${dayName(L.day).slice(0, 3)} ${clockStr(L.min)}`; if (c !== this._c) { this._c = c; $('hud-clock').textContent = c; }
    if (L.min > 23 * 60 && !L.warned) { L.warned = true; Game.toast('It\'s late. Go home and sleep.'); }
    if (L.min >= 24 * 60 + 60) { Game.toast('You fell asleep on the way…'); this.sleep(); }
    const s = this.step();
    if (s && s.k === 'meet' && !L.missedNote && (L.day > L.meetDay || (L.day === L.meetDay && L.min > s.to))) { L.missedNote = true; this.missed(); }
  },
  sleep() {
    const L = this.L; L.day++; L.min = 7.5 * 60; L.warned = false;
    const p = Game.player; if (p.inCar) Game.exitCar();
    p.x = 13 * T + 8; p.y = 15 * T + 12; p.dir = 0;
    Game.toast(`${dayName(L.day)}, 7:30 am`);
    const s = this.step();
    if (s && s.k === 'result' && L.day >= L.resultDay) this.result();
    Game.updateHUD(); Game.save();
  },
  missed() {
    const L = this.L, s = this.step();
    if (L.path === 'job') { L.try++; L.step = 0; L.missedNote = false; this.deliver('missed', { from: 'Lina Haddad', subject: 'You missed your interview', body: 'Hello,\n\nWe waited for you, but you did not come to the interview. We are sorry, but we cannot offer you another time.\n\nGood luck,\nLina' }); setTimeout(() => this.startStep(), 1500); }
    else { L.meetDay = L.day + (L.min > s.to ? 1 : 0); L.missedNote = false; L.cal.push({ day: L.meetDay, min: s.start, what: 'Rescheduled' }); this.deliver('missed', { from: s.place === 'airport' ? 'Falcon Air' : 'Dr. Hassan', subject: s.place === 'airport' ? 'You missed your flight: new booking' : 'You missed class', body: s.place === 'airport' ? `We moved you to the next flight: ${dayName(L.meetDay)}, same time. Check-in opens at 12:00 pm.` : `We missed you today. Please come to the next class: ${dayName(L.meetDay)} at 11:00 am, Room 12.` }); }
  },
  avg(k) { const a = this.L.scores[k] || []; return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0; },
  result() {
    const L = this.L, S = Game.state, sp = this.avg('speak'), ls = this.avg('listen');
    if (L.path === 'job') {
      const c = COMPANIES[L.try % 3];
      if (sp >= 60) {
        L.done = true; L.job = { title: 'Junior Assistant', company: c, salary: 7000 }; L.money += 2000; Game.achieve('hired', true);
        L.doneGoal = `You work at ${c}! Chapter 2 (your first day at work) is coming soon.`;
        this.deliver('offer', { from: `Lina Haddad · ${c}`, subject: 'Job offer', body: `Dear ${S.name},\n\nCongratulations! We are happy to offer you the Junior Assistant job. Your salary is SAR 7,000 a month, and you start on Sunday.\n\nWe also sent you SAR 2,000 as a welcome bonus.\n\nWelcome to the team!\nLina` });
      } else {
        L.try++; L.step = 0; L.scores.speak = [];
        this.deliver('reject', { from: `Lina Haddad · ${c}`, subject: 'Your interview', body: `Dear ${S.name},\n\nThank you for your time. We liked meeting you, but we chose another person for this job.\n\nA tip: give longer answers, and use full sentences like "I am good at…" and "I want to work here because…".\n\nGood luck!\nLina` });
        setTimeout(() => this.startStep(), 2500);
      }
    } else if (L.path === 'student') {
      const g = Math.round((sp + ls) / 2), grade = g >= 85 ? 'A' : g >= 70 ? 'B' : g >= 55 ? 'C' : 'D';
      L.done = true; L.doneGoal = 'Week 1 done! Next: the group presentation (coming soon).'; Game.achieve('presenter', g >= 60);
      this.deliver('grade', { from: 'Dr. Hassan', subject: 'Feedback: first class', body: `Dear ${S.name},\n\nThank you for your introduction yesterday. Your participation grade is ${grade}.\n\n${g >= 70 ? 'You spoke clearly. Keep it up!' : 'Try to speak in full sentences and give more details next time.'}\n\nDon't forget the homework: chapter two and one paragraph about your dream job, by Thursday.\n\nDr. Hassan` });
    }
  },
  finishAbroad() {
    const L = this.L; L.done = true; L.doneGoal = 'You\'re flying to Manchester! Chapter 2 (arriving in the UK) is coming soon.'; Game.achieve('traveller', true);
    this.deliver('welcome', { from: 'Northbridge University', subject: 'Welcome to Manchester!', body: `Dear ${Game.state.name},\n\nWe can't wait to meet you. When you land, take the train to Piccadilly station. Your welcome week starts on Monday.\n\nSee you soon!\nInternational Office` });
  },
  // entering a place (office / university / airport)
  enter(place) {
    const L = this.L, s = this.step();
    const names = { office: 'Business Tower', university: 'University', airport: 'Airport' };
    if (!s || s.k !== 'meet' || s.place !== place) {
      const idle = { office: 'Reception: "Good morning! Do you have an appointment?" You don\'t, not today.', university: 'The guard says: "Students only. Do you have a class today?"', airport: 'The airport is busy. You have no flight today.' };
      return Game.dialog([{ who: names[place], en: idle[place] }]);
    }
    if (L.day < L.meetDay) return Game.dialog([{ who: names[place], en: `Your appointment is on ${dayName(L.meetDay)}, not today.` }]);
    if (L.min < s.from) return Game.dialog([{ who: names[place], en: `You are early. It starts at ${clockStr(s.start)}.`, choices: [{ en: `Wait until ${clockStr(s.from)}`, fn: () => { L.min = s.from; Game.updateHUD(); this.enter(place); } }, { en: 'Leave', fn: () => { } }] }]);
    Scene.open(s.scene, () => { if (L.path === 'abroad') { this.finishAbroad(); } this.next(); });
  },
};

// ---------- conversation scene ----------
const Scene = {
  open(id, done) {
    this.def = SCENES[id]; this.i = 0; this.done = done; this.el = $('scene'); this.el.hidden = false; Game.pause = true; SFX.open();
    const who = PEOPLE[this.def.who]; $('sc-name').textContent = who.name; $('sc-role').textContent = who.role;
    const cv = $('sc-face').getContext('2d'); cv.setTransform(1, 0, 0, 1, 0, 0); cv.clearRect(0, 0, 64, 72); cv.setTransform(4, 0, 0, 4, 0, 0); drawChar(cv, 8, 17.5, who.look, 0, 0);
    $('sc-body').innerHTML = `<p class="m-text">${esc(this.def.intro)}</p><button class="btn primary" id="sc-begin">Start ▶</button>`;
    $('sc-begin').onclick = () => this.turn();
  },
  say(text) { Voice.say(text, { who: this.def.who, kind: PEOPLE[this.def.who].look.gender === 'f' ? 'f' : 'm', rate: 0.92, pitch: PEOPLE[this.def.who].look.gender === 'f' ? 1.05 : 0.85 }); },
  turn() {
    const S = Game.state, t = this.def.turns[this.i];
    if (!t) return this.finish();
    const text = t.say(S); this.cur = { t, text, tries: 0 }; Help.reset();
    this.say(text);
    $('sc-body').innerHTML = `
      <div class="bubble"><div class="from">${esc(PEOPLE[this.def.who].name.toUpperCase())}</div><span id="sc-text" class="blur">${esc(text)}</span></div>
      <div class="row"><button class="btn small" id="sc-replay">▶ Again</button><button class="btn small" id="sc-show">Show text</button>${t.tip ? `<span class="note">${esc(t.tip)}</span>` : ''}</div>
      <div id="sc-act"></div>`;
    $('sc-replay').onclick = () => this.say(text);
    $('sc-show').onclick = () => { $('sc-text').classList.remove('blur'); Game.mistake('listen:needed-text'); this.cur.peek = true; };
    if (t.listen) return this.notes(t);
    this.answerUI();
  },
  notes(t) {
    $('sc-act').innerHTML = `<div class="notes"><b>${esc(t.notes.title)}</b>${t.notes.fields.map((f, i) => `<label>${esc(f.l)}<input id="sn${i}" autocomplete="off"></label>`).join('')}
      <button class="btn primary" id="sn-ok">Save notes</button></div>`;
    $('sn-ok').onclick = () => {
      const r = checkForm(t.notes.fields, t.notes.fields.map((f, i) => $('sn' + i).value));
      const sc = Math.max(0, r.score - (this.cur.peek ? 30 : 0)); Life.skill('listen', sc);
      r.res.forEach((ok, i) => { const el = $('sn' + i); el.style.background = ok ? '#d9f5d3' : '#ffd9d2'; if (!ok) { el.value += `  (${t.notes.fields[i].a ? t.notes.fields[i].a[0] : t.notes.fields[i].num[0]})`; Game.mistake('listen:' + t.notes.fields[i].l); } });
      sc >= 60 ? SFX.ok() : SFX.bad();
      $('sn-ok').outerHTML = `<button class="btn primary" id="sn-next">Continue ▶</button>`; $('sn-next').onclick = () => { this.i++; this.turn(); };
    };
  },
  answerUI() {
    const mic = Speech.supported;
    $('sc-act').innerHTML = `
      <div class="row">${mic ? '<button class="btn mic" id="sc-mic" aria-label="Speak"><span class="mic-ico"></span></button>' : ''}
        <div style="flex:1"><div class="transcript" id="sc-tr">${mic ? 'Tap the mic, answer, then tap again to stop.' : 'This browser can\'t use the mic. Type your answer.'}</div></div></div>
      <div class="row"><input id="sc-type" placeholder="…or type your answer" autocomplete="off" style="flex:1;min-width:0"><button class="btn" id="sc-send">Send</button></div>
      <div id="sc-res"></div>`;
    $('sc-send').onclick = () => { const v = $('sc-type').value.trim(); if (v) this.answer(v, 0.7, false); };
    $('sc-type').onkeydown = e => { if (e.key === 'Enter') $('sc-send').click(); };
    if (mic) $('sc-mic').onclick = () => {
      const b = $('sc-mic');
      if (Speech.active) { Speech.stop(); return; }
      Voice.stop(); b.classList.add('rec'); $('sc-tr').textContent = 'Listening…';
      Speech.listen({
        onpartial: txt => { $('sc-tr').textContent = txt + ' …'; },
        onresult: (txt, conf) => { b.classList.remove('rec'); if (txt.trim()) this.answer(txt, conf, true); else $('sc-tr').textContent = 'I didn\'t hear anything. Try again.'; },
        onerror: e => { b.classList.remove('rec'); $('sc-tr').innerHTML = `<span class="no">${e === 'not-allowed' ? 'Microphone blocked. Allow it in your browser, or type.' : 'I didn\'t hear you. Try again, or type.'}</span>`; },
      });
    };
  },
  answer(text, conf, spoken) {
    const t = this.cur.t, r = scoreAnswer(text, t, conf); this.cur.tries++; if (this.cur.helped) r.score = Math.min(r.score, 80);
    $('sc-tr').textContent = '“' + text + '”';
    if (spoken) Life.skill('speak', r.score); else Life.skill('write', Math.round(r.score * 0.8));
    r.missing.forEach(m => Game.mistake('speak:' + m.slice(0, 26)));
    const good = r.score >= 60;
    const react = good ? ['Great, thank you.', 'Okay, I see.', 'Nice!', 'Perfect.'][this.i % 4] : 'Sorry, could you say a bit more?';
    this.say(react);
    $('sc-res').innerHTML = `<div class="bubble small"><div class="from">${esc(PEOPLE[this.def.who].name.toUpperCase())}</div>${esc(react)}</div>
      ${good ? '' : `<ul class="fb">${r.missing.map(m => `<li class="tip">• ${esc(m)}</li>`).join('')}${r.words < t.min ? `<li class="tip">• Say a bit more (${t.min}+ words).</li>` : ''}</ul>`}
      <div class="row">${!good && this.cur.tries < 2 ? '<button class="btn" id="sc-retry">Try again</button>' : ''}<button class="btn primary" id="sc-next">Continue ▶</button></div>`;
    good ? SFX.ok() : SFX.bad();
    if ($('sc-retry')) $('sc-retry').onclick = () => this.answerUI();
    $('sc-next').onclick = () => { this.i++; this.turn(); };
  },
  finish() {
    const end = this.def.end(Game.state); this.say(end);
    $('sc-body').innerHTML = `<div class="bubble"><div class="from">${esc(PEOPLE[this.def.who].name.toUpperCase())}</div>${esc(end)}</div><button class="btn primary" id="sc-close">Leave</button>`;
    $('sc-close').onclick = () => { this.close(); const d = this.done; this.done = null; d && d(); };
    Life.L.min += 60; Game.updateHUD();
  },
  close() { Voice.stop(); Speech.stop(); this.el.hidden = true; Game.pause = false; Game.save(); },
};

// ---------- phone ----------
const Phone = {
  open(view = 'home', arg) { $('phone').hidden = false; Game.pause = true; SFX.open(); this.show(view, arg); },
  close() { $('phone').hidden = true; Game.pause = false; Game.save(); Game.updateHUD(); },
  show(view, arg) {
    this.view = view; this.arg = arg; Help.reset();
    const L = Life.L; $('ph-time').textContent = clockStr(L.min).replace(/ (am|pm)/, '');
    const scr = $('ph-screen'); scr.scrollTop = 0;
    if (view === 'home') {
      const unreadMail = L.inbox.filter(m => !m.read).length, unreadChat = Object.values(L.chats).filter(c => c.unread).length;
      const apps = [['mail', 'Mail', '#3b6fd8', unreadMail], ['chats', 'Chats', '#3fae6a', unreadChat], ['cal', 'Calendar', '#ef6b4a', 0], ['bank', 'Bank', '#2f2f38', 0], ['me', 'Me', '#7b4fc8', 0]];
      scr.innerHTML = `<div class="ph-day">${dayName(L.day)}</div><div class="ph-clock">${clockStr(L.min)}</div><div class="ph-goal">${esc(Life.goal())}</div>
        <div class="ph-apps">${apps.map(([id, n, c, b]) => `<button class="ph-app" data-v="${id}"><i style="background:${c}">${n[0]}</i>${n}${b ? `<em>${b}</em>` : ''}</button>`).join('')}</div>`;
      scr.querySelectorAll('.ph-app').forEach(b => b.onclick = () => { SFX.blip(); b.dataset.v === 'me' ? (this.close(), Game.openDash()) : this.show(b.dataset.v); });
      return;
    }
    const back = `<button class="ph-back" id="ph-back">‹ Back</button>`;
    if (view === 'mail') {
      scr.innerHTML = back + '<h3>Inbox</h3>' + (L.inbox.length ? L.inbox.map((m, i) => `<button class="ph-row ${m.read ? '' : 'unread'}" data-i="${i}"><b>${esc(m.from)}</b><span>${esc(m.subject)}</span><small>${esc(m.at)}</small></button>`).join('') : '<p class="note">No emails.</p>');
      scr.querySelectorAll('.ph-row').forEach(b => b.onclick = () => this.show('read', +b.dataset.i));
    }
    if (view === 'read') {
      const m = L.inbox[arg]; m.read = true; const s = Life.step();
      const canReply = s && s.k === 'reply' && s.mail === m.id && !m.replied;
      scr.innerHTML = `<button class="ph-back" id="ph-back">‹ Inbox</button><div class="mail"><b>${esc(m.subject)}</b><div class="note">From: ${esc(m.from)}</div><p>${esc(m.body).replace(/\n/g, '<br>')}</p></div>
        ${m.form && !m.formDone ? `<div class="notes"><b>${esc(m.form.title)}</b>${m.form.fields.map((f, i) => `<label>${esc(f.l)}<input id="mf${i}" autocomplete="off"></label>`).join('')}<button class="btn primary" id="mf-ok">Save</button></div>` : ''}
        ${m.form && m.formDone ? `<div class="note">✓ Saved to your calendar.</div>` : ''}
        ${canReply ? '<button class="btn primary" id="mf-reply">Reply</button>' : ''}`;
      $('ph-back').onclick = () => this.show('mail');
      if ($('mf-ok')) $('mf-ok').onclick = () => {
        const r = checkForm(m.form.fields, m.form.fields.map((f, i) => $('mf' + i).value));
        if (r.score < 100 && !m.formTry) { m.formTry = 1; SFX.bad(); r.res.forEach((ok, i) => { $('mf' + i).style.background = ok ? '#d9f5d3' : '#ffd9d2'; }); Game.toast('Something is not right. Read the email again.'); Game.mistake('read:details'); return; }
        m.formDone = true; Life.skill('read', m.formTry ? Math.min(r.score, 70) : r.score); SFX.ok(); Game.achieve('first_mail', true);
        const st = Life.step(); if (st.k === 'mail' && st.id === m.id) Life.next();
        this.show('read', arg);
      };
      if ($('mf-reply')) $('mf-reply').onclick = () => this.compose(m, s);
      return;
    }
    if (view === 'chats') {
      const ids = Object.keys(L.chats);
      scr.innerHTML = back + '<h3>Chats</h3>' + (ids.length ? ids.map(id => { const c = L.chats[id], last = c.msgs[c.msgs.length - 1]; return `<button class="ph-row ${c.unread ? 'unread' : ''}" data-id="${id}"><b>${esc(c.name)}</b><span>${esc(last.t)}</span></button>`; }).join('') : '<p class="note">No chats yet.</p>');
      scr.querySelectorAll('.ph-row').forEach(b => b.onclick = () => this.show('chat', b.dataset.id));
    }
    if (view === 'chat') {
      const c = L.chats[arg]; c.unread = false; const s = Life.step(); const canReply = s && s.k === 'chat' && s.thread === arg && c.open;
      scr.innerHTML = `<button class="ph-back" id="ph-back">‹ Chats</button><h3>${esc(c.name)}</h3><div class="chat">${c.msgs.map(m => `<div class="msg ${m.f === 'me' ? 'me' : ''}">${m.f === 'me' ? '' : `<small>${esc(m.f)}</small>`}${esc(m.t)}</div>`).join('')}</div>
        ${canReply ? this.composer(s.chips(Game.state)) : ''}`;
      $('ph-back').onclick = () => this.show('chats');
      if (canReply) this.bindComposer(s, txt => { c.msgs.push({ f: 'me', t: txt }); c.open = false; setTimeout(() => { s.answer.forEach(a => c.msgs.push({ ...a })); SFX.coin(); Life.next(); this.show('chat', arg); }, 900); this.show('chat', arg); });
      return;
    }
    if (view === 'cal') {
      const items = L.cal.slice().sort((a, b) => a.day - b.day || a.min - b.min);
      scr.innerHTML = back + '<h3>Calendar</h3>' + (items.length ? items.map(e => `<div class="ph-row ${e.day === L.day ? 'unread' : ''}"><b>${dayName(e.day)} · ${clockStr(e.min)}</b><span>${esc(e.what)}</span></div>`).join('') : '<p class="note">Nothing planned.</p>');
    }
    if (view === 'bank') {
      const j = L.job;
      scr.innerHTML = back + `<h3>Bank</h3><div class="mail"><div class="note">Balance</div><div class="ph-clock">SAR ${L.money.toLocaleString('en')}</div>${j ? `<p>Salary: SAR ${j.salary.toLocaleString('en')} / month<br>${esc(j.company)}</p>` : '<p class="note">No salary yet.</p>'}</div>`;
    }
    if ($('ph-back')) $('ph-back').onclick = () => this.show('home');
  },
  composer(chips) {
    return `<div class="compose"><div class="chips-help">${chips.map(c => `<button class="chip" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <textarea id="cp-text" spellcheck="false" dir="ltr" placeholder="Write here…"></textarea><div id="cp-fb"></div><div class="row"><button class="btn" id="cp-check">Check</button><button class="btn primary" id="cp-send">Send</button></div></div>`;
  },
  bindComposer(s, onSend) {
    const ta = $('cp-text');
    document.querySelectorAll('#ph-screen .chip').forEach(ch => ch.onclick = () => {
      const p = ta.selectionStart, v = ta.value, ins = (p && !/\s$/.test(v.slice(0, p)) ? ' ' : '') + ch.dataset.c;
      ta.value = v.slice(0, p) + ins + v.slice(ta.selectionEnd); ta.focus(); SFX.blip();
    });
    const run = () => checkText(ta.value, s.need(Game.state), { formal: !!s.formal, min: s.min || 8 });
    const show = r => { $('cp-fb').innerHTML = `<div class="assist"><b>Writing assistant</b><ul class="fb">${r.fb.map(f => `<li class="${f.c}">${f.c === 'ok' ? '✓' : f.c === 'tip' ? '•' : '✗'} ${esc(f.en)}</li>`).join('')}</ul></div>`; };
    $('cp-check').onclick = () => { if (ta.value.trim()) { show(run()); SFX.blip(); } };
    $('cp-send').onclick = () => {
      if (ta.value.trim().length < 2) return;
      const r = run();
      if (r.score < 50 && !s._warned) { s._warned = true; show(r); SFX.bad(); Game.toast('Your message may not be clear. Fix it, or press Send again.'); return; }
      s._warned = false; if (s._helped) r.score = Math.min(r.score, 75); Life.skill('write', r.score); r.mistakes.forEach(x => Game.mistake('write:' + x)); if (r.score >= 70) Game.achieve('writer', true);
      SFX.ok(); onSend(ta.value.trim());
    };
  },
  compose(m, s) {
    this.view = 'compose'; Help.reset();
    const scr = $('ph-screen');
    scr.innerHTML = `<button class="ph-back" id="ph-back">‹ Back</button><h3>Re: ${esc(m.subject)}</h3><div class="note">To: ${esc(m.from)}</div>` + this.composer(s.chips(Game.state));
    $('ph-back').onclick = () => this.show('mail');
    this.bindComposer(s, txt => { m.replied = true; Life.L.inbox.unshift({ id: 'sent', from: 'You', subject: 'Sent: Re: ' + m.subject, body: txt, at: clockStr(Life.L.min), read: true });
      Life.next(); setTimeout(() => Life.deliver('ans', { ...s.answer }), 2500); this.show('mail'); });
  },
};

// ---------- speech recognition (longer answers: tap to start, tap to stop) ----------
const Speech = {
  supported: !!(window.SpeechRecognition || window.webkitSpeechRecognition), rec: null, active: false,
  listen({ onpartial, onresult, onerror }) {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition, rec = this.rec = new R();
    rec.lang = 'en-US'; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
    let finals = '', conf = [], err = null; this.active = true;
    rec.onresult = e => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) { finals += ' ' + r[0].transcript; conf.push(r[0].confidence || 0.75); } else interim += r[0].transcript; } onpartial && onpartial((finals + ' ' + interim).trim()); };
    rec.onerror = e => { err = e.error; };
    rec.onend = () => { this.active = false; clearTimeout(this.timer); if (err && err !== 'no-speech' && !finals) return onerror && onerror(err); onresult(finals.trim(), conf.length ? conf.reduce((a, b) => a + b) / conf.length : 0.7); };
    try { rec.start(); this.timer = setTimeout(() => this.stop(), 25000); } catch (e) { this.active = false; onerror && onerror(e.message); }
  },
  stop() { if (this.rec && this.active) try { this.rec.stop(); } catch (e) { } },
};
