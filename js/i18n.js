// UI language (game chrome). English learning content stays in English;
// Arabic appears as optional help lines.
const STR = {
  en: {
    working: 'working title', newGame: 'New game', continue: 'Continue',
    tagline: 'A pixel village where English is your superpower. Talk, listen, read and write your way through the world.',
    hintKeys: 'Arrows / WASD to walk  ·  Space to talk',
    create: 'Who\'s stepping out of the car?', carColor: 'Car colour', name: 'Your name', skin: 'Skin', outfit: 'Outfit', head: 'Head', headColor: 'Colour', gender: 'I am a', male: 'Boy', female: 'Girl',
    go: 'Start adventure', profile: 'Profile', close: 'Close', leave: 'Leave', lv: 'LV', quest: 'QUEST', hear: 'Hear it',
    h_shemagh: 'Shemagh', h_ghutra: 'Ghutra', h_cap: 'Cap', h_hijab: 'Hijab', h_hair: 'Hair',
    q0: 'Talk to Anas near your house.', q1: 'Go to the café (east) and talk to Abu Saad.',
    q2: 'Mission done! Check your Profile, or replay at the café.', q3: 'Show the guard at the east gate your 4 skills.',
    english: 'English level', game: 'Game progress', skills: 'Your 4 skills', strengths: 'Strong at', practise: 'Practise next',
    mistakes: 'Mistakes I remember', words: 'Words learned', due: 'due for review', worlds: 'Worlds', ach: 'Achievements',
    level: 'Game level', xp: 'XP', dates: 'Dates', missions: 'Missions done', gateNote: 'Town opens when all 4 skills reach 60.',
    none: 'Nothing yet — play a mission.', settings: 'Settings', arHelp: 'Arabic help', on: 'On', off: 'Off',
    reset: 'Delete save', resetQ: 'Delete all progress?', locked: 'locked', open: 'open',
    listen: 'Listen', read: 'Read', speak: 'Speak', write: 'Write',
  },
  ar: {
    working: 'اسم مؤقت', newGame: 'لعبة جديدة', continue: 'كمّل',
    tagline: 'قرية بكسل، والإنجليزي هو قوّتك الخارقة. تكلّم، اسمع، اقرأ واكتب عشان تتقدّم في العالم.',
    hintKeys: 'الأسهم / WASD للمشي  ·  Space للكلام',
    create: 'مين بينزل من السيارة؟', carColor: 'لون السيارة', name: 'اسمك', skin: 'البشرة', outfit: 'اللبس', head: 'الراس', headColor: 'اللون', gender: 'أنا', male: 'ولد', female: 'بنت',
    go: 'ابدأ المغامرة', profile: 'ملفي', close: 'إغلاق', leave: 'اطلع', lv: 'مستوى', quest: 'المهمة', hear: 'اسمعها',
    h_shemagh: 'شماغ', h_ghutra: 'غترة', h_cap: 'كاب', h_hijab: 'حجاب', h_hair: 'شعر',
    q0: '{كلّم|كلّمي} أنس جنب بيتك.', q1: '{روح|روحي} المقهى (شرق) {وكلّم|وكلّمي} أبو سعد.',
    q2: '{خلصت|خلصتي} المهمة! {شوف|شوفي} ملفك، أو {العبها|العبيها} مرة ثانية في المقهى.', q3: '{ورّ|ورّي} الحارس عند البوابة الشرقية مهاراتك الأربع.',
    english: 'مستواك في الإنجليزي', game: 'تقدّمك في اللعبة', skills: 'مهاراتك الأربع', strengths: '{قوي|قوية} في', practise: '{تدرّب|تدرّبي} على',
    mistakes: 'أخطاء أتذكّرها', words: 'كلمات تعلّمتها', due: 'حان وقت مراجعتها', worlds: 'العوالم', ach: 'الإنجازات',
    level: 'مستوى اللعبة', xp: 'خبرة', dates: 'تمرات', missions: 'مهمات خلصتها', gateNote: 'المدينة تفتح لما توصل كل مهارة ٦٠.',
    none: 'ما فيه شي للحين — {العب|العبي} مهمة.', settings: 'الإعدادات', arHelp: 'مساعدة بالعربي', on: 'تشغيل', off: 'إيقاف',
    reset: 'احذف التقدّم', resetQ: '{تحذف|تحذفين} كل تقدّمك؟', locked: 'مقفل', open: 'مفتوح',
    listen: 'استماع', read: 'قراءة', speak: 'تحدّث', write: 'كتابة',
  },
};
let LANG = localStorage.getItem('eq_lang') || 'en';
// Arabic addresses the player by gender: write {masculine|feminine}.
function isFemale() { if (typeof Game === 'undefined') return false; const G = Game; if (G.mode === 'create' && G.draft) return G.draft.gender === 'f'; return !!(G.state && G.state.gender === 'f'); }
function ga(s) { const f = isFemale(); return String(s).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, (m, a, b) => (f ? b : a)); }
function t(k) { return ga((STR[LANG] && STR[LANG][k]) || STR.en[k] || k); }
function applyLang() {
  const h = document.documentElement;
  h.lang = LANG; h.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll('#btn-lang,#btn-lang-title').forEach(b => { b.textContent = LANG === 'ar' ? 'English' : 'عربي'; });
}
function toggleLang() { LANG = LANG === 'ar' ? 'en' : 'ar'; localStorage.setItem('eq_lang', LANG); applyLang(); }
