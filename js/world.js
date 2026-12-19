// The A1 Village: map, collision, NPCs, signs, rendering.
const T = 16, MW = 48, MH = 32;
const World = {
  ground: null, solid: null, water: [], base: null, top: null, buildings: [], signs: [], npcs: [],
  build() {
    const r = rng(7);
    const g = this.ground = new Uint8Array(MW * MH); // 0 grass 1 sand 2 water
    const s = this.solid = new Uint8Array(MW * MH);
    const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < MW && y < MH) g[y * MW + x] = v; };
    for (let y = 1; y < MH - 1; y++) { set(22, y, 1); set(23, y, 1); }
    for (let x = 0; x < MW; x++) { set(x, 16, 3); set(x, 17, 3); } // asphalt main road
    [[13, 14], [13, 15], [14, 14], [15, 14], [14, 15], [15, 15], [16, 14], [16, 15], [29, 14], [29, 15], [39, 13], [39, 14], [39, 15]].forEach(([x, y]) => set(x, y, 1));
    for (let y = 18; y < 25; y++) for (let x = 5; x < 18; x++) if (y === 18 || y >= 22) set(x, y, 1); // souq lane
    for (let y = 18; y < 26; y++) for (let x = 27; x < 34; x++) if (Math.hypot(x - 30, y - 23) < 3.6) set(x, y, 1); // well square
    for (let y = 1; y < 11; y++) for (let x = 1; x < 14; x++) if (((x - 7) / 4.6) ** 2 + ((y - 5) / 3.1) ** 2 < 1) { set(x, y, 2); }

    this.buildings = [
      { id: 'home', type: 'house', x: 11, y: 9, w: 6, h: 5, door: { x: 13, y: 13 } },
      { id: 'cafe', type: 'cafe', x: 26, y: 8, w: 8, h: 6, door: { x: 29, y: 13 } },
      { id: 'school', type: 'school', x: 36, y: 7, w: 7, h: 6, door: { x: 39, y: 12 } },
      { id: 'stall1', type: 'stall', x: 6, y: 20, w: 3, h: 2, color: '#d23a3a', goods: ['#f39c28', '#7a3f1a'] },
      { id: 'stall2', type: 'stall', x: 10, y: 20, w: 3, h: 2, color: '#3b6fd8', goods: ['#c0392b', '#e8b04a', '#5e9437'] },
      { id: 'stall3', type: 'stall', x: 14, y: 20, w: 3, h: 2, color: '#7b4fc8', goods: ['#f4f1ea', '#d9922e'] },
      { id: 'well', type: 'well', x: 29, y: 22, w: 2, h: 2 },
      { id: 'gate', type: 'gate', x: 45, y: 13, w: 3, h: 6 },
    ];
    this.signs = [
      { x: 19, y: 14, id: 'welcome', en: 'WELCOME TO THE VILLAGE. Café: go east. Souq: go south-west.', ar: 'أهلاً بك في القرية. المقهى: روح شرق. السوق: جنوب غرب.' },
      { x: 41, y: 14, id: 'school', en: 'SCHOOL. Opening soon. Classes start in the next mission.', ar: 'المدرسة. تفتح قريب. الدروس تبدأ في المهمة الجاية.' },
      { x: 43, y: 15, id: 'town', en: 'THE TOWN (A2) is behind this gate. The gate opens when your four skills are strong.', ar: 'المدينة (A2) ورا هالبوابة. تفتح لما تكون مهاراتك الأربع قوية.' },
      { x: 26, y: 15, id: 'menu', en: 'CAFÉ MENU outside: Karak 3, Coffee 5, Juice 8. Open 7 am to 11 pm.', ar: 'منيو المقهى برا: كرك ٣، قهوة ٥، عصير ٨. مفتوح من ٧ الصبح إلى ١١ بالليل.' },
    ];
    this.npcs = [
      { id: 'anas', name: 'Anas', x: 17 * T + 8, y: 15 * T + 6, dir: 0, look: { skin: 2, outfit: '#3b6fd8', head: 'cap', headColor: '#2f2f38' } },
      { id: 'abusaad', name: 'Abu Saad', x: 31 * T + 8, y: 15 * T + 2, dir: 0, look: { skin: 2, outfit: '#f4f1ea', head: 'shemagh', headColor: '#d23a3a' } },
      { id: 'guard', name: 'Guard Majed', x: 44 * T + 6, y: 15 * T + 10, dir: 2, look: { skin: 2, outfit: '#5b6b3a', head: 'cap', headColor: '#3d4a26' } },
      { id: 'saleh', name: 'Grandpa Saleh', x: 32 * T + 10, y: 23 * T + 8, dir: 2, look: { skin: 1, outfit: '#c9b48a', head: 'ghutra', headColor: '#f4f1ea' } },
      { id: 'umkhalid', name: 'Um Khalid', x: 11 * T + 8, y: 23 * T + 4, dir: 0, look: { skin: 3, outfit: '#2f2f38', head: 'hijab', headColor: '#2f2f38', gender: 'f' } },
    ];
    // solids
    for (let i = 0; i < MW * MH; i++) if (g[i] === 2) { s[i] = 1; this.water.push(i); }
    for (let x = 0; x < MW; x++) { s[x] = 1; s[(MH - 1) * MW + x] = 1; }
    for (let y = 0; y < MH; y++) { s[y * MW] = 1; s[y * MW + MW - 1] = 1; }
    this.buildings.forEach(b => { for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) s[y * MW + x] = 1; });
    this.signs.forEach(n => { s[n.y * MW + n.x] = 1; });

    // palms
    const blocked = (x, y) => {
      if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) return true;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (y + j) * MW + (x + i); if (g[k]) return true; }
      if (s[y * MW + x]) return true;
      if (this.buildings.some(b => x >= b.x - 1 && x <= b.x + b.w && y >= b.y - 2 && y <= b.y + b.h + 1)) return true;
      if (this.npcs.some(n => Math.abs(n.x / T - x) < 2 && Math.abs(n.y / T - y) < 2)) return true;
      return false;
    };
    this.palms = [];
    for (let x = 1; x < MW - 1; x += 2) { this.palms.push([x, 1]); this.palms.push([x + (r() < .5 ? 0 : 1), MH - 2]); }
    for (let y = 3; y < MH - 2; y += 2) { this.palms.push([1, y]); if (y < 12 || y > 20) this.palms.push([MW - 2, y]); }
    let tries = 0;
    while (this.palms.length < 120 && tries++ < 3000) {
      const x = 2 + (r() * (MW - 4) | 0), y = 2 + (r() * (MH - 4) | 0);
      if (!blocked(x, y) && !this.palms.some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2)) this.palms.push([x, y]);
    }
    this.palms = this.palms.filter(([x, y]) => g[y * MW + x] === 0 && !this.buildings.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h));
    this.palms.forEach(([x, y]) => { s[y * MW + x] = 1; });
    this.render0();
  },
  render0() {
    const r = rng(11);
    const base = this.base = document.createElement('canvas'); base.width = MW * T; base.height = MH * T;
    const top = this.top = document.createElement('canvas'); top.width = MW * T; top.height = MH * T;
    const c = base.getContext('2d'), tc = top.getContext('2d');
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const v = this.ground[y * MW + x], px = x * T, py = y * T;
      if (v === 0) drawGrass(c, px, py, r); else if (v === 1) drawSand(c, px, py, r); else if (v === 3) drawRoad(c, px, py, r); else drawWater(c, px, py, r);
    }
    // road curbs + dashed centre line
    c.fillStyle = '#cfc4ad'; c.fillRect(0, 16 * T, MW * T, 2); c.fillRect(0, 18 * T - 2, MW * T, 2);
    c.fillStyle = '#f2e6c8'; for (let x = 0; x < MW * T; x += 14) if (x < 21 * T || x > 24 * T) c.fillRect(x + 2, 17 * T - 1, 7, 2);
    c.fillStyle = '#f4f1ea'; for (let i = 0; i < 4; i++) { c.fillRect(22 * T - 6, 16 * T + 3 + i * 7, 4, 4); c.fillRect(24 * T + 2, 16 * T + 3 + i * 7, 4, 4); } // crossing
    // soft edges: sand border next to grass, shore next to water
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
      const v = this.ground[y * MW + x]; if (v !== 0) continue;
      const n = [[0, -1], [0, 1], [-1, 0], [1, 0]];
      n.forEach(([dx, dy]) => {
        const w = this.ground[(y + dy) * MW + x + dx]; if (!w) return;
        c.fillStyle = w === 1 ? PAL.sandD : w === 3 ? '#b9ae96' : '#d8c08a';
        const px = x * T, py = y * T;
        for (let i = 0; i < 16; i += 2) {
          if (r() < 0.55) {
            if (dy === -1) c.fillRect(px + i, py, 2, 1 + (r() * 2 | 0)); if (dy === 1) c.fillRect(px + i, py + 15 - (r() * 2 | 0), 2, 2);
            if (dx === -1) c.fillRect(px, py + i, 1 + (r() * 2 | 0), 2); if (dx === 1) c.fillRect(px + 15 - (r() * 2 | 0), py + i, 2, 2);
          }
        }
      });
    }
    this.water.forEach(i => { // shore lip
      const x = i % MW, y = i / MW | 0;
      if (this.ground[(y - 1) * MW + x] !== 2) { c.fillStyle = '#d8c08a'; c.fillRect(x * T, y * T, 16, 2); c.fillStyle = PAL.waterL; c.fillRect(x * T, y * T + 2, 16, 1); }
    });
    // fences around pond
    this.buildings.slice().sort((a, b) => a.y - b.y).forEach(b => drawBuilding(c, b, r));
    this.signs.forEach(n => drawSign(c, n.x * T, n.y * T));
    // café outdoor seating
    const tx = 32 * T, ty = 14 * T + 4; c.fillStyle = PAL.wood; c.fillRect(tx, ty, 12, 6); c.fillStyle = PAL.woodD; c.fillRect(tx + 5, ty + 6, 2, 4);
    c.fillStyle = '#2a9d8f'; c.fillRect(tx - 6, ty + 4, 4, 5); c.fillRect(tx + 14, ty + 4, 4, 5);
    this.palms.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => drawPalm(c, tc, x * T, y * T, r));
  },
  solidAt(px, py) {
    const x = px / T | 0, y = py / T | 0;
    if (x < 0 || y < 0 || x >= MW || y >= MH) return true;
    return !!this.solid[y * MW + x];
  },
  buildingAt(px, py) { const x = px / T | 0, y = py / T | 0; return this.buildings.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); },
  signAt(px, py) { const x = px / T | 0, y = py / T | 0; return this.signs.find(n => n.x === x && n.y === y); },
  npcNear(px, py, d = 14) { return this.npcs.find(n => Math.hypot(n.x - px, n.y - 4 - py) < d); },
  draw(ctx, cam, time, player, marks, extra) {
    ctx.drawImage(this.base, cam.x | 0, cam.y | 0, ctx.canvas.width, ctx.canvas.height, 0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.save(); ctx.translate(-(cam.x | 0), -(cam.y | 0));
    // water sparkle
    const ph = (time / 400) | 0;
    this.water.forEach((i, k) => { if ((k * 7 + ph) % 11 === 0) { const x = i % MW, y = i / MW | 0; ctx.fillStyle = PAL.waterL; ctx.fillRect(x * T + ((k * 5 + ph) % 12), y * T + ((k * 3) % 13), 3, 1); } });
    // café lantern flicker
    if ((time / 300 | 0) % 2) { ctx.fillStyle = 'rgba(255,220,120,.25)'; ctx.fillRect(26 * T + 4, 8 * T + 49, 8, 8); ctx.fillRect(34 * T - 12, 8 * T + 49, 8, 8); }
    // entities sorted by y
    const ents = this.npcs.map(n => ({ y: n.y, d: () => drawChar(ctx, n.x, n.y + Math.round(Math.sin(time / 500 + n.x) * 0.6), n.look, n.dir, 0) }));
    if (player) ents.push({ y: player.y, d: () => drawChar(ctx, player.x, player.y, player.look, player.dir, player.moving ? 1 + ((time / 140 | 0) % 2) : 0) });
    if (extra) ents.push(...extra);
    ents.sort((a, b) => a.y - b.y).forEach(e => e.d());
    ctx.restore();
    ctx.drawImage(this.top, cam.x | 0, cam.y | 0, ctx.canvas.width, ctx.canvas.height, 0, 0, ctx.canvas.width, ctx.canvas.height);
    // "!" marks above NPCs with something new
    ctx.save(); ctx.translate(-(cam.x | 0), -(cam.y | 0));
    (marks || []).forEach(id => {
      const n = this.npcs.find(q => q.id === id); if (!n) return;
      const bx = n.x - 4, by = n.y - 31 + Math.round(Math.sin(time / 180) * 1.5);
      ctx.fillStyle = '#1b1430'; ctx.fillRect(bx - 1, by - 1, 10, 12); ctx.fillStyle = '#f2b43c'; ctx.fillRect(bx, by, 8, 10);
      ctx.fillStyle = '#1b1430'; ctx.fillRect(bx + 3, by + 2, 2, 4); ctx.fillRect(bx + 3, by + 7, 2, 2);
    });
    ctx.restore();
  },
};
