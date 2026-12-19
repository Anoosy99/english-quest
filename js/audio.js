// Chiptune sound effects + a short looping Hijaz-flavoured tune, all synthesised (no files).
const SFX = (() => {
  let ac = null, master, music, timer = null;
  let on = localStorage.getItem('eq_sound') !== 'off';
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); master = ac.createGain(); master.gain.value = on ? 0.45 : 0; master.connect(ac.destination);
    music = ac.createGain(); music.gain.value = 0.10; music.connect(master);
  }
  function tone(f, d, type = 'square', vol = 0.2, when = 0, dest) {
    if (!ac || !f) return;
    const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + when;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    o.connect(g); g.connect(dest || master); o.start(t0); o.stop(t0 + d + 0.03);
  }
  // D Hijaz: D Eb F# G A Bb C D
  const N = { D4: 293.7, Eb4: 311.1, Fs4: 370, G4: 392, A4: 440, Bb4: 466.2, C5: 523.3, D5: 587.3, Eb5: 622.3, D3: 146.8, G3: 196, A3: 220, C4: 261.6 };
  const mel = ['D5', 0, 'C5', 'Bb4', 'A4', 0, 'Bb4', 'A4', 'G4', 0, 'Fs4', 'G4', 'A4', 0, 0, 0,
    'A4', 'Bb4', 'C5', 0, 'Bb4', 'A4', 'G4', 0, 'Fs4', 'Eb4', 'D4', 0, 'Fs4', 'G4', 'A4', 0];
  const bass = ['D3', 'D3', 'G3', 'A3', 'D3', 'C4', 'G3', 'A3'];
  return {
    init,
    blip() { tone(900, 0.035, 'square', 0.05); },
    step() { tone(120, 0.025, 'triangle', 0.04); },
    ok() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'square', 0.1, i * 0.08)); },
    bad() { tone(180, 0.12, 'sawtooth', 0.09); tone(140, 0.18, 'sawtooth', 0.09, 0.1); },
    open() { tone(440, 0.06, 'square', 0.08); tone(660, 0.08, 'square', 0.08, 0.05); },
    coin() { tone(988, 0.06, 'square', 0.09); tone(1319, 0.14, 'square', 0.09, 0.06); },
    music() {
      if (!ac || timer) return;
      let i = 0; const st = 0.2;
      timer = setInterval(() => {
        tone(N[mel[i % mel.length]], st * 0.9, 'square', 0.5, 0, music);
        if (i % 4 === 0) tone(N[bass[(i / 4 | 0) % bass.length]], st * 3.2, 'triangle', 0.8, 0, music);
        if (i % 2 === 1) tone(3000, 0.02, 'square', 0.08, 0, music);
        i++;
      }, st * 1000);
    },
    horn() { tone(392, 0.22, 'square', 0.07); tone(494, 0.22, 'square', 0.06); },
    bump() { tone(90, 0.1, 'triangle', 0.12); },
    engineStart() {
      if (!ac || this._eng) return;
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = 45; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(master); o.start(); this._eng = { o, g };
    },
    engineSet(r) { if (!this._eng) return; const t0 = ac.currentTime; this._eng.o.frequency.setTargetAtTime(42 + r * 70, t0, 0.1); this._eng.g.gain.setTargetAtTime(0.03 + r * 0.06, t0, 0.1); },
    engineStop() { if (!this._eng) return; const e = this._eng; this._eng = null; e.g.gain.setTargetAtTime(0, ac.currentTime, 0.08); setTimeout(() => { try { e.o.stop(); } catch (x) { } }, 400); },
    toggle() { on = !on; localStorage.setItem('eq_sound', on ? 'on' : 'off'); if (master) master.gain.value = on ? 0.45 : 0; return on; },
    get on() { return on; },
  };
})();

// Text-to-speech for NPC voices and listening tasks.
const Voice = {
  voices: [],
  load() { this.voices = speechSynthesis ? speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)) : []; },
  // Novelty / robotic voices that ship on Apple devices and old engines: never use them.
  BAD: /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|fred|good news|hysterical|jester|junior|organ|superstar|trinoids|whisper|wobble|zarvox|ralph|kathy|princess|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|espeak/i,
  F: /\bfemale\b|samantha|zira|libby|sonia|aria|jenny|karen|serena|moira|tessa|emma|ava|allison|susan|victoria|kate|fiona|michelle|natasha|clara|joanna|salli|kimberly|nicky/i,
  M: /\bmale\b|daniel|david|guy|ryan|george|alex\b|tom\b|aaron|arthur|oliver|mark\b|thomas|william|christopher|eric|roger|steffan|james|matthew|brian|joey|justin/i,
  rank(x, kind) {
    if (this.BAD.test(x.name)) return -99;
    let s = 0;
    if (/natural|neural|premium|enhanced|online/i.test(x.name)) s += 6;
    if (/google/i.test(x.name)) s += 4;
    if (/en[-_](US|GB)/i.test(x.lang)) s += 2;
    const isF = this.F.test(x.name) && !/\bmale\b/i.test(x.name.replace(/female/i, '')), isM = this.M.test(x.name.replace(/female/i, ''));
    if (kind === 'f' ? isF : isM) s += 4; else if (kind === 'f' ? isM : isF) s -= 4;
    return s;
  },
  pick(kind) {
    const v = this.voices; if (!v.length) return null;
    const chosen = localStorage.getItem('eq_voice_' + kind);
    const c = chosen && v.find(x => x.name === chosen); if (c) return c;
    return v.slice().sort((a, b) => this.rank(b, kind) - this.rank(a, kind))[0];
  },
  list() { return this.voices.filter(x => !this.BAD.test(x.name)); },
  clips: {}, audio: null,
  say(text, { kind = 'f', rate = 0.95, onend, who = '' } = {}) {
    const clip = this.clips[who + '|' + text];
    if (clip) { // pre-recorded natural voice
      this.stop(); const a = this.audio = new Audio('audio/' + clip); a.playbackRate = rate < 0.8 ? 0.8 : 1;
      if (onend) a.onended = onend; a.play().catch(() => { }); return true;
    }
    if (!window.speechSynthesis) { onend && onend(); return false; }
    this.stop();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB'; u.rate = rate; u.pitch = 1;
    const v = this.pick(kind); if (v) { u.voice = v; u.lang = v.lang; }
    if (onend) u.onend = onend;
    speechSynthesis.speak(u); return true;
  },
  stop() { window.speechSynthesis && speechSynthesis.cancel(); if (this.audio) { this.audio.pause(); this.audio = null; } },
};
if (window.speechSynthesis) { Voice.load(); speechSynthesis.onvoiceschanged = () => Voice.load(); }
fetch('audio/manifest.json').then(r => r.json()).then(m => { Voice.clips = m; }).catch(() => { });
