// Language logic: orders, number parsing, speech scoring, writing feedback.
// Rule-based for the prototype; designed to be swapped for an AI evaluator later.
const MENU = {
  karak: { en: 'Karak tea', price: 3, one: 'karak tea', many: 'karak teas', words: ['karak', 'tea', 'teas', 'chai'] },
  coffee: { en: 'Arabic coffee', price: 5, one: 'Arabic coffee', many: 'Arabic coffees', words: ['coffee', 'coffees', 'arabic'] },
  juice: { en: 'Orange juice', price: 8, one: 'orange juice', many: 'orange juices', words: ['juice', 'juices', 'orange'] },
  samosa: { en: 'Samosa', price: 2, one: 'samosa', many: 'samosas', words: ['samosa', 'samosas', 'sambosa', 'sambusa'] },
  luqaimat: { en: 'Luqaimat (plate)', price: 6, one: 'plate of luqaimat', many: 'plates of luqaimat', words: ['luqaimat', 'lugaimat', 'plate', 'plates'] },
  cake: { en: 'Chocolate cake', price: 9, one: 'piece of cake', many: 'pieces of cake', words: ['cake', 'cakes', 'piece', 'pieces'] },
};
const DRINKS = ['karak', 'coffee', 'juice'], FOODS = ['samosa', 'luqaimat', 'cake'];
const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

function newOrder() {
  const d = DRINKS[Math.random() * 3 | 0], f = FOODS[Math.random() * 3 | 0];
  return { drink: d, dq: 1 + (Math.random() * 2 | 0), food: f, fq: 1 + (Math.random() * 3 | 0) };
}
function itemPhrase(k, q) { return `${NUMW[q]} ${q === 1 ? MENU[k].one : MENU[k].many}`; }
function orderPhrase(o) { return `${itemPhrase(o.drink, o.dq)} and ${itemPhrase(o.food, o.fq)}`; }
function unitPrice(k, special = true) { return k === 'juice' && special ? MENU.juice.price / 2 : MENU[k].price; }
function orderTotal(o) { return unitPrice(o.drink) * o.dq + unitPrice(o.food) * o.fq; }

function parseNumber(s) {
  s = String(s).toLowerCase().replace(/,/g, '.').trim();
  const m = s.match(/\d+(\.\d+)?/); if (m) return parseFloat(m[0]);
  const ar = s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); const m2 = ar.match(/\d+(\.\d+)?/); if (m2) return parseFloat(m2[0]);
  const words = { ...Object.fromEntries(NUMW.map((w, i) => [w, i])), thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40 };
  let tot = null; s.split(/[\s-]+/).forEach(w => { if (w in words) tot = (tot || 0) + words[w]; });
  if (tot !== null && /half/.test(s)) tot += 0.5;
  return tot;
}

// ---------- speaking ----------
function scoreSpeech(heard, o, conf = 0.8) {
  const h = ' ' + heard.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const has = re => re.test(h);
  const parts = [];
  const polite = has(/ (can|could|may) i (have|get|please)|i('d| would) like|i want|i'll have|i will have|give me /);
  parts.push({ k: 'polite', ok: polite, pts: 25, en: 'Polite request (Can I have… / I\'d like…)' });
  const qOk = (k, q) => {
    const w = MENU[k].words.some(x => h.includes(' ' + x + ' ') || h.includes(' ' + x));
    const n = h.includes(' ' + NUMW[q] + ' ') || h.includes(' ' + q + ' ') || (q === 1 && / (a|an) /.test(h));
    return { w, n };
  };
  const d = qOk(o.drink, o.dq), f = qOk(o.food, o.fq);
  parts.push({ k: 'drink', ok: d.w && d.n, half: d.w && !d.n, pts: 25, en: `The drink: ${itemPhrase(o.drink, o.dq)}` });
  parts.push({ k: 'food', ok: f.w && f.n, half: f.w && !f.n, pts: 25, en: `The food: ${itemPhrase(o.food, o.fq)}` });
  parts.push({ k: 'please', ok: has(/ please /), pts: 10, en: 'Said "please"' });
  let score = 0; parts.forEach(p => { score += p.ok ? p.pts : p.half ? p.pts / 2 : 0; });
  score += Math.round(15 * Math.max(0, Math.min(1, conf || 0.7)));
  const hits = [...MENU[o.drink].words, ...MENU[o.food].words, NUMW[o.dq], NUMW[o.fq], 'please', 'can', 'have', 'like', 'could'];
  return { score: Math.min(100, Math.round(score)), parts, hits };
}

// ---------- writing ----------
const DICT = new Set(`a an the and or but so because then also too very really here there this that these those it its it's is am are was were be been
i i'm im me my mine you you're your yours he she we they them our their his her him us
hi hello hey thanks thank ok okay yes no not don't dont can't cant i'll ill sure please sorry welcome bye
sit sitting sat seat seated stand standing wait waiting come coming came go going went get got have has had having order ordered ordering buy bought want wanted like liked love need see saw look looking find found bring brought
is are near next to by at in on inside outside under behind front of with for from up down left right corner table tables window windows door doors chair chairs wall garden cafe café shop counter area room outside table
one two three four five six seven eight nine ten first second last a lot lots some many much more little big small nice good great hot cold sweet tasty delicious
karak tea teas chai coffee coffees arabic juice juices orange samosa samosas sambosa luqaimat plate plates cake cakes piece pieces chocolate cup cups glass water food drink drinks
anas noura abu saad sara you're where what when who how why which today now soon later minute minutes already almost just still
your yours friend friends name time do does did done will would could should make made pay paid price riyals riyal sar money free half
new old my place spot seat sun shade fan music people busy quiet happy see you soon here's lol haha omg pls thx u ur about above after again against all almost alone along already always am among another any anyone anything anyway around ask asked asking away back bad bag bags be became because become been before began begin being believe below best better between big bit book books both boy brother brothers bring busy but buy by call called came can can't car card care career careful case cause change chapter check city class classes clear close coffee college come comes coming company confirm confirmed contact could country course cv day days dear degree did different do does doing done don't door down dream during each early easy email emails end engineering english enjoy enough even evening ever every everyone everything exam example excited experience family far fast father feel few find fine first flat flight flying follow food for forward free friday friend friends from front full future game games gate get gets getting girl give glad go goes going gone good got graduate graduated great group grow guys had happy hard hardworking has have he hear hello help her here hers him his hobby hold home hope hour hours house how however hr idea ideas if important in interested interview into invitation is it its job jobs just keep kind know language last late later learn learning leave left less let let's life like line little live lives living long look looking lot love made major make making manager many may maybe me mean meet meeting message might mind minute minutes miss monday month months more morning most mother move much must my myself name near need never new next nice night no not nothing now number of off offer office often oh ok okay old on once one only open or other our out over own paragraph part passport people perfect person phone place plan play playing please pleased plus point possible prefer prepare present presentation pretty problem project question questions quick quite read reading ready real really reason reply right room run safe said same saturday say school see seem send sent she should show side since sir skills small so social some someone something sometimes soon sorry speak start started stay still stop strength strengths strong student students study studied studying such sunday suitcase sure take talk team tell than thank thanks that the their them then there these they thing things think this those though through thursday time to today together told tomorrow too took topic travel tried trip true try tuesday turn understand university until up us use used very visit wait want wanted was watch way we wednesday week weekend well went were what when where which while who why will window aisle with without work worked working world would write writing wrong year years yes yesterday yet you young your manchester lina haddad collins hassan reem faisal bluefin dune coral logistics media tech falcon airport landlord keys hobbies football gym gaming design business computer medicine law major internship salary riyals sar`.split(/\s+/));

function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  const d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
function suggest(w) { let best = null, bd = 9; DICT.forEach(x => { const d = lev(w, x); if (d < bd && x.length > 1) { bd = d; best = x; } }); return bd <= 2 ? best : null; }

const GRAMMAR = [
  { re: /\bi am sit\b/i, fix: 'I am sitting', en: '"I am sit" → "I am sitting" (am + verb-ing)', ar: 'بعد am نضيف ing للفعل: I am sitting' },
  { re: /\bi (sitting|waiting|coming)\b/i, fix: 'I am …ing', en: 'Add "am": "I am sitting"', ar: '{نسيت|نسيتي} am: I am sitting' },
  { re: /\bi sitting\b/i, fix: '', en: '', ar: '' },
  { re: /\ba (samosas|teas|coffees|juices|cakes|plates)\b/i, en: '"a" is for one thing: "a samosa" or "two samosas"', ar: 'a تستخدم لشي واحد بس: a samosa أو two samosas' },
  { re: /\b(two|three|four|five) (samosa|tea|coffee|juice|cake|plate)\b(?!s)/i, en: 'More than one → add "s": "two samosas"', ar: 'أكثر من واحد نضيف s: two samosas' },
  { re: /\bi order\b/i, en: 'It already happened → "I ordered"', ar: 'الطلب صار خلاص، فنقول I ordered' },
  { re: /\bin the window\b/i, en: 'Say "near the window" or "by the window"', ar: 'نقول near the window أو by the window' },
  { re: /\bfor you a\b/i, en: 'Word order: "I got a karak for you"', ar: 'ترتيب الكلمات: I got a karak for you' },
];

function checkWriting(text, o) {
  const fb = []; const raw = text.trim();
  const words = raw.match(/[A-Za-z'é]+/g) || [];
  const sentences = raw.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const lower = ' ' + raw.toLowerCase() + ' ';
  let content = 0, form = 0, len = 0, acc = 20; const mistakes = [];
  // content
  const where = /\b(sit|sitting|sat|seat|near|next to|by the|at the|table|window|door|inside|outside|corner|front|behind)\b/i.test(raw);
  const itemW = k => MENU[k].words.some(w => lower.includes(' ' + w) || lower.includes(w + ' '));
  const what = itemW(o.drink) && itemW(o.food), whatHalf = itemW(o.drink) || itemW(o.food);
  if (where) { content += 20; fb.push({ c: 'ok', en: 'You said where you are sitting.', ar: '{قلت وين جالس|قلتي وين جالسة}.' }); }
  else { fb.push({ c: 'no', en: 'Tell Anas where you are: "I am sitting near the window."', ar: '{قول|قولي} لأنس وين {جالس|جالسة}: I am sitting near the window.' }); mistakes.push('where'); }
  if (what) { content += 20; fb.push({ c: 'ok', en: 'You told him what you ordered.', ar: '{قلت له ايش طلبت|قلتي له ايش طلبتي}.' }); }
  else if (whatHalf) { content += 10; fb.push({ c: 'no', en: `Say both things: ${orderPhrase(o)}.`, ar: '{اذكر|اذكري} المشروب والأكل الاثنين.' }); }
  else { fb.push({ c: 'no', en: `Tell him the order: "I ordered ${orderPhrase(o)} for you."`, ar: '{قول له وش طلبت|قولي له وش طلبتي} له.' }); mistakes.push('what'); }
  // form
  if (sentences.length >= 2) { form += 10; } else fb.push({ c: 'no', en: 'Write at least two sentences.', ar: '{اكتب|اكتبي} جملتين على الأقل.' });
  const capsBad = sentences.filter(s => /^[a-z]/.test(s));
  const iBad = /(^|\s)i(\s|'|$)/.test(raw);
  if (!capsBad.length && !iBad) { form += 10; fb.push({ c: 'ok', en: 'Capital letters: good.', ar: 'الحروف الكبيرة: ممتاز.' }); }
  else { fb.push({ c: 'no', en: iBad ? 'Write "I" as a capital letter, always.' : 'Start each sentence with a capital letter.', ar: iBad ? 'حرف I دايم كبير.' : '{ابدأ|ابدئي} كل جملة بحرف كبير.' }); mistakes.push(iBad ? 'capital-i' : 'capitals'); }
  if (/[.!?]$/.test(raw)) form += 10; else { fb.push({ c: 'no', en: 'End with a full stop (.) or (!).', ar: '{اختم|اختمي} بنقطة (.) أو (!).' }); mistakes.push('punctuation'); }
  // length
  len = Math.min(10, Math.round(words.length / 10 * 10)); if (words.length < 8) fb.push({ c: 'tip', en: 'A bit short. Try 10+ words.', ar: 'قصيرة شوي، {جرّب|جرّبي} ١٠ كلمات أو أكثر.' });
  // grammar
  const seen = new Set();
  GRAMMAR.forEach(g => { if (g.en && g.re.test(raw) && !seen.has(g.en)) { seen.add(g.en); acc -= 8; fb.push({ c: 'no', en: g.en, ar: g.ar }); mistakes.push('grammar:' + g.en.slice(0, 18)); } });
  // spelling
  const unknown = [...new Set(words.map(w => w.toLowerCase()).filter(w => w.length > 2 && !DICT.has(w)))];
  const typos = unknown.map(w => ({ w, s: suggest(w) })).filter(x => x.s);
  typos.slice(0, 4).forEach(x => { acc -= 4; fb.push({ c: 'no', en: `Spelling: "${x.w}" → "${x.s}"?`, ar: `تهجئة: هل {تقصد|تقصدين} "${x.s}"؟` }); mistakes.push('spell:' + x.s); });
  acc = Math.max(0, acc);
  const score = Math.max(0, Math.min(100, content + form + len + acc));
  return { score, fb, mistakes, words: words.length };
}
