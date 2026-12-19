// Opening scene: a sunset drive on a desert highway to the village, before character creation.
const Intro = {
  active: false, dist: 0, speed: 1, arrive: false, stopAt: 0, fade: 0, dust: [], cb: null,
  lines: [
    { who: 'Radio', voice: 'f', en: 'Good evening, drivers! It is very hot today: 42 degrees. Drive safe and drink water!', ar: '(الراديو) مساء الخير! الجو حار مرة اليوم: ٤٢ درجة. سوقوا بحذر واشربوا موية!' },
    { who: 'Uncle Fahad', voice: 'm', en: 'Almost there! New city, new apartment, new life.', ar: 'قربنا نوصل! مدينة جديدة، شقة جديدة، حياة جديدة.' },
    { who: 'Uncle Fahad', voice: 'm', en: 'In the city, English opens every door: university, jobs, travel.', ar: 'في المدينة، الإنجليزي يفتح كل الأبواب: الجامعة، الوظايف، السفر.' },
    { who: 'Uncle Fahad', voice: 'm', en: 'Don\'t worry. Use it every day, and you will get better fast.', ar: 'ما فيه داعي للقلق. اللي يكلّم الناس يتعلّم بسرعة.' },
    { who: 'Phone', voice: 'm', en: 'New message from Anas: "Hi! Are you here yet? Come and find me!"', ar: 'رسالة جديدة من أنس: "هلا! وصلتوا؟ تعالوا دوّروني!"' },
    { who: 'Uncle Fahad', voice: 'm', en: 'Look! There it is. Welcome to the city!', ar: 'هذي هي القرية! أهلاً وسهلاً!' },
  ],
  start(cb) {
    this.cb = cb; this.active = true; this.dist = 0; this.speed = 1; this.arrive = false; this.fade = 0; this.dust = []; this.done = false;
    Game.mode = 'intro'; $('btn-skip').hidden = false; SFX.engineStart();
    setTimeout(() => { if (this.active) Game.dialog(this.lines, () => this.land()); }, 1400);
  },
  land() { if (!this.active || this.arrive) return; this.arrive = true; this.stopAt = this.dist + 260; },
  finish() {
    if (!this.active) return; this.active = false; $('btn-skip').hidden = true; $('dialog').hidden = true; Voice.stop(); SFX.engineStop();
    const cb = this.cb; this.cb = null; cb && cb();
  },
  update(dt) {
    if (this.arrive) {
      const left = this.stopAt - this.dist; this.speed = Math.max(0, Math.min(1, left / 200));
      if (left < 2) { this.speed = 0; this.fade += dt * 1.2; if (this.fade >= 1) this.finish(); }
    }
    this.dist += this.speed * dt * 150; SFX.engineSet(this.speed);
  },
  draw(c, w, h, time) {
    const hz = Math.round(h * 0.46), roadY = Math.round(h * 0.6), d = this.dist;
    // sky bands
    const sky = ['#2b1d4f', '#4a2557', '#7a2f5a', '#b1455a', '#d9604a', '#ec8a4e', '#f6b65a', '#ffd27a'];
    const bh = Math.ceil(hz / sky.length);
    sky.forEach((k, i) => { c.fillStyle = k; c.fillRect(0, i * bh, w, bh + 1); });
    c.fillStyle = '#fff6d8'; for (let i = 0; i < 26; i++) { const sx = (i * 97) % w, sy = (i * 53) % (bh * 3); if ((time / 600 + i) % 7 > 1) c.fillRect(sx, sy, 1, 1); }
    // sun with retro stripes
    const sx = Math.round(w * 0.68), sy = hz - 14;
    for (let y = -16; y <= 16; y++) { const hw = Math.round(Math.sqrt(256 - y * y)); if (y > 2 && y % 4 === 0) continue; c.fillStyle = y < 0 ? '#ffe39a' : '#ffc76a'; c.fillRect(sx - hw, sy + y, hw * 2, 1); }
    // mountains / dunes parallax
    const layer = (par, base, amp, col, seed) => {
      c.fillStyle = col; const off = d * par;
      for (let x = 0; x < w; x++) { const u = (x + off) / 40 + seed; const y = base - Math.round(amp * (Math.sin(u) * 0.6 + Math.sin(u * 2.3 + seed) * 0.3 + Math.sin(u * 0.37) * 0.4)); c.fillRect(x, y, 1, roadY - y); }
    };
    layer(0.04, hz + 2, 12, '#6e3557', 1);
    layer(0.12, hz + 8, 7, '#a8534f', 4);
    layer(0.3, hz + 16, 5, '#d98a55', 7);
    c.fillStyle = '#e8b06a'; c.fillRect(0, hz + 18, w, roadY - hz - 18);
    // palms and poles behind the road
    for (let i = -1; i < w / 70 + 2; i++) {
      const wx = i * 70 - (d * 0.75) % 70, k = Math.floor((d * 0.75) / 70) + i;
      if (k % 3 === 0) { c.fillStyle = '#5e3a3a'; c.fillRect(wx, roadY - 30, 2, 30); c.fillRect(wx - 8, roadY - 30, 18, 1); }
      else { const px = wx + 20; c.fillStyle = '#6b4426'; c.fillRect(px, roadY - 26, 2, 26); c.fillStyle = '#3d5a2f';
        [[-8, 2], [-5, -3], [0, -5], [5, -3], [8, 2]].forEach(([dx, dy]) => { for (let s = 0; s <= 6; s++) c.fillRect(px + Math.round(dx * s / 6), roadY - 27 + Math.round(dy * s / 6 + s * s / 9), 2, 2); }); }
    }
    // road
    c.fillStyle = '#d8a560'; c.fillRect(0, roadY - 2, w, 2);
    c.fillStyle = '#3a3440'; c.fillRect(0, roadY, w, 26); c.fillStyle = '#2c2732'; c.fillRect(0, roadY + 24, w, 2);
    c.fillStyle = '#f2e6c8'; c.fillRect(0, roadY + 1, w, 1);
    for (let x = -(d % 28); x < w; x += 28) c.fillRect(Math.round(x), roadY + 12, 14, 2);
    c.fillStyle = '#c98f52'; c.fillRect(0, roadY + 26, w, h - roadY - 26);
    for (let x = -(d * 1.3 % 23); x < w; x += 23) { c.fillStyle = '#b57c45'; c.fillRect(Math.round(x), roadY + 34 + (x * 7 % 9 | 0), 3, 1); }
    // village sign
    if (this.arrive) {
      const sxn = Math.round(w * 0.75 + (this.stopAt - d));
      c.fillStyle = '#5a321a'; c.fillRect(sxn - 2, roadY - 26, 3, 26); c.fillRect(sxn + 46, roadY - 26, 3, 26);
      c.fillStyle = '#2a9d8f'; c.fillRect(sxn - 6, roadY - 44, 60, 22); c.fillStyle = '#f4f1ea'; c.fillRect(sxn - 4, roadY - 42, 56, 18);
      c.fillStyle = '#1b1430'; c.font = '8px "Pixelify Sans", "Readex Pro"'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('THE CITY', sxn + 24, roadY - 37); c.fillText('أهلاً وسهلاً', sxn + 24, roadY - 28);
    }
    // dust
    const cx = Math.round(w * 0.32), cy = roadY + 20;
    if (this.speed > 0.2 && Math.random() < 0.7) this.dust.push({ x: cx - 2, y: cy - 2, vx: -30 - Math.random() * 40, vy: -Math.random() * 12, a: 0.7 });
    this.dust.forEach(p => { p.x += p.vx / 60; p.y += p.vy / 60; p.a -= 0.015; c.fillStyle = `rgba(232,190,130,${Math.max(0, p.a)})`; c.fillRect(p.x | 0, p.y | 0, 3, 2); });
    this.dust = this.dust.filter(p => p.a > 0);
    this.drawSideCar(c, cx, cy, time);
    // fade out
    if (this.fade > 0) { c.fillStyle = `rgba(27,20,48,${Math.min(1, this.fade)})`; c.fillRect(0, 0, w, h); }
  },
  drawSideCar(c, x, y, time) { // x = rear of car, y = ground line
    const b = this.speed > 0.05 ? ((time / 110) | 0) % 2 : 0;
    const P = (dx, dy, w, h, k) => { c.fillStyle = k; c.fillRect(x + dx, y + dy - b, w, h); };
    const W = '#f4f1ea', WD = '#cfc8b8', G = '#2e4560', GL = '#6f97b8';
    c.fillStyle = 'rgba(20,10,30,.3)'; c.fillRect(x + 2, y - 1, 54, 3);
    P(12, -30, 28, 2, '#55505a'); P(14, -32, 2, 2, '#55505a'); P(36, -32, 2, 2, '#55505a');   // roof rack
    P(10, -28, 32, 12, W); P(42, -26, 3, 10, W); P(45, -23, 3, 7, W);                         // cabin
    P(12, -26, 12, 8, G); P(26, -26, 13, 8, G); P(40, -25, 3, 8, GL); P(43, -22, 2, 5, GL);
    P(14, -25, 3, 1, GL); P(28, -25, 3, 1, GL);
    // people inside: player silhouette (back), uncle with ghutra (front)
    P(17, -24, 5, 6, '#1b1430'); P(18, -26, 3, 2, '#1b1430');
    P(31, -25, 6, 3, W); P(31, -24, 6, 1, '#1b1430'); P(35, -22, 2, 4, '#b37b4f'); P(30, -22, 2, 4, W);
    P(1, -17, 54, 11, W); P(1, -7, 54, 1, WD); P(1, -12, 54, 1, WD);                         // body
    P(0, -15, 2, 7, '#bdb6a6'); P(54, -15, 3, 8, '#dcd6c8');                                   // bumpers
    P(53, -15, 3, 2, '#fff3b0'); P(1, -16, 2, 3, '#d23a3a');                                   // lights
    P(25, -15, 3, 1, WD); P(39, -15, 3, 1, WD); P(42, -20, 2, 2, WD);                          // handles, mirror
    // headlight beam
    c.fillStyle = 'rgba(255,240,170,.12)'; c.beginPath(); c.moveTo(x + 56, y - 14 - b); c.lineTo(x + 110, y - 22); c.lineTo(x + 110, y - 2); c.closePath(); c.fill();
    // wheels (don't bounce)
    const ang = this.dist / 6;
    [11, 43].forEach(wx => {
      c.fillStyle = '#1b1430'; c.fillRect(x + wx - 4, y - 9, 9, 9); c.fillRect(x + wx - 5, y - 8, 11, 7);
      c.fillStyle = '#9a96a0'; c.fillRect(x + wx - 2, y - 7, 5, 5);
      c.fillStyle = '#1b1430'; c.fillRect(x + wx + Math.round(Math.cos(ang) * 2), y - 5 + Math.round(Math.sin(ang) * 2), 1, 1);
    });
  },
};
