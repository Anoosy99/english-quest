// All pixel art is drawn in code (no image files): characters, items, tiles, buildings.
const SKINS = ['#f3cfa6', '#dcaa7c', '#b37b4f', '#7a4e31'];
const OUTFITS = ['#f4f1ea', '#3b6fd8', '#d84a3b', '#2f2f38', '#3fae6a', '#7b4fc8'];
const HEADC = ['#d23a3a', '#f4f1ea', '#2f2f38', '#3b6fd8', '#7b4fc8', '#2a9d8f'];
const HEADS = ['shemagh', 'ghutra', 'cap', 'hijab', 'hair'];
const HAIRC = ['#1b1430', '#3a2418', '#5a3418', '#8a5a2b', '#c98a3a', '#7a2f2f'];

function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shade(hex, a) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a)));
  return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1);
}

// ---------- characters (12x17 sprite, x/y = feet centre) ----------
// dir: 0 down, 1 up, 2 left, 3 right. frame: 0 idle, 1/2 walking.
function drawChar(c, x, y, L, dir, frame) {
  const ox = Math.round(x - 6), oy = Math.round(y - 17);
  const P = (px, py, w, h, col) => { c.fillStyle = col; c.fillRect(ox + px, oy + py, w, h); };
  const skin = SKINS[L.skin] || SKINS[0], out = L.outfit || OUTFITS[0], outD = shade(out, -0.22);
  const hc = L.headColor || HEADC[0], ink = '#1b1430', feet = '#4a3224', fem = L.gender === 'f';
  // shadow
  c.fillStyle = 'rgba(20,10,30,.25)'; c.fillRect(ox + 2, oy + 16, 8, 2); c.fillRect(ox + 1, oy + 16.5, 10, 1);
  // legs
  const l1 = frame === 1 ? -1 : 0, l2 = frame === 2 ? -1 : 0;
  if (fem) { if (dir < 2) { P(3, 15 + l1, 2, 1, feet); P(7, 15 + l2, 2, 1, feet); } else { P(4, 15 + l1, 2, 1, feet); P(6, 15 + l2, 2, 1, feet); } }
  else if (dir < 2) { P(3, 13 + l1, 2, 3, outD); P(7, 13 + l2, 2, 3, outD); P(3, 15 + l1, 2, 1, feet); P(7, 15 + l2, 2, 1, feet); }
  else { P(4, 13 + l1, 2, 3, outD); P(6, 13 + l2, 2, 3, outD); P(4, 15 + l1, 2, 1, feet); P(6, 15 + l2, 2, 1, feet); }
  // body
  if (dir < 2) {
    P(2, 7, 8, 6, out); P(2, 12, 8, 1, outD); P(9, 8, 1, 4, outD);
    const a1 = frame === 1 ? 1 : 0, a2 = frame === 2 ? 1 : 0;
    P(1, 7 + a1, 1, 4, out); P(1, 11 + a1, 1, 1, skin); P(10, 7 + a2, 1, 4, outD); P(10, 11 + a2, 1, 1, skin);
    if (dir === 0) P(5, 7, 2, 3, shade(out, -0.1)); // collar line
  } else {
    P(3, 7, 6, 6, out); P(3, 12, 6, 1, outD);
    const sw = frame === 1 ? -1 : frame === 2 ? 1 : 0;
    const ax = dir === 2 ? 5 + sw : 6 - sw;
    P(ax, 8, 1, 3, outD); P(ax, 11, 1, 1, skin);
  }
  if (fem) { // long abaya / dress down to the feet
    const sw = frame === 1 ? -1 : frame === 2 ? 1 : 0;
    if (dir < 2) { P(2, 12, 8, 2, out); P(1, 13, 10, 2, out); P(1 + sw, 14, 10, 1, outD); }
    else { P(3, 12, 6, 2, out); P(2, 13, 8, 2, out); P(2 + sw, 14, 8, 1, outD); }
  }
  // head
  P(2, 1, 8, 6, skin); P(2, 6, 8, 1, shade(skin, -0.15));
  if (dir === 0) { P(4, 3, 1, 2, ink); P(7, 3, 1, 2, ink); P(3, 5, 1, 1, '#e79a8a'); P(8, 5, 1, 1, '#e79a8a'); }
  if (dir === 2) { P(3, 3, 1, 2, ink); P(2, 5, 1, 1, '#e79a8a'); }
  if (dir === 3) { P(8, 3, 1, 2, ink); P(9, 5, 1, 1, '#e79a8a'); }
  // headwear
  const head = L.head || 'hair';
  if (head === 'hair' && fem) { // long hair with bangs
    const hl = shade(hc, 0.25);
    if (dir === 1) { P(1, 0, 10, 10, hc); P(2, 10, 8, 1, hc); P(3, 1, 3, 1, hl); }
    else if (dir === 0) { P(2, 0, 8, 2, hc); P(2, 2, 3, 1, hc); P(7, 2, 3, 1, hc); P(1, 1, 2, 10, hc); P(9, 1, 2, 10, hc); P(3, 0, 3, 1, hl); P(3, 3, 1, 1, ink); P(8, 3, 1, 1, ink); }
    else if (dir === 2) { P(2, 0, 9, 2, hc); P(2, 2, 2, 1, hc); P(7, 1, 4, 10, hc); P(8, 11, 2, 1, hc); P(4, 0, 3, 1, hl); P(2, 3, 1, 1, ink); }
    else { P(1, 0, 9, 2, hc); P(8, 2, 2, 1, hc); P(1, 1, 4, 10, hc); P(2, 11, 2, 1, hc); P(5, 0, 3, 1, hl); P(9, 3, 1, 1, ink); }
  } else if (head === 'hair') {
    if (dir === 1) P(2, 0, 8, 6, hc); else { P(2, 0, 8, 2, hc); P(2, 2, 1, 2, hc); P(9, 2, 1, 2, hc); if (dir === 2) P(7, 2, 3, 2, hc); if (dir === 3) P(2, 2, 3, 2, hc); }
  } else if (head === 'cap') {
    P(2, 0, 8, 2, hc); P(2, 2, 1, 1, '#3a2a20'); P(9, 2, 1, 1, '#3a2a20');
    if (dir === 0) P(2, 2, 8, 1, shade(hc, -0.25)); if (dir === 2) P(0, 2, 5, 1, shade(hc, -0.25)); if (dir === 3) P(7, 2, 5, 1, shade(hc, -0.25));
    if (dir === 1) P(2, 2, 8, 3, '#3a2a20');
  } else {
    const cloth = head === 'hijab' ? hc : '#f4f1ea';
    const check = head === 'shemagh' ? (hc === '#f4f1ea' ? '#d23a3a' : hc) : null;
    if (dir === 1) { P(1, 0, 10, 10, cloth); }
    else if (dir === 0) { P(1, 0, 10, 3, cloth); P(1, 3, 2, 6, cloth); P(9, 3, 2, 6, cloth); if (head === 'hijab') P(2, 7, 8, 2, cloth); }
    else if (dir === 2) { P(2, 0, 9, 3, cloth); P(7, 3, 4, 7, cloth); }
    else { P(1, 0, 9, 3, cloth); P(1, 3, 4, 7, cloth); }
    if (check) { // checks only on cloth area: re-draw small pattern
      const spots = dir === 1 ? [[2, 2], [5, 2], [8, 2], [3, 5], [6, 5], [9, 5], [2, 8], [5, 8], [8, 8]]
        : dir === 0 ? [[2, 1], [5, 2], [8, 1], [1, 5], [10, 5], [2, 7], [9, 7]]
          : dir === 2 ? [[3, 1], [6, 2], [9, 1], [8, 5], [10, 7], [8, 8]] : [[2, 1], [5, 2], [8, 1], [3, 5], [1, 7], [3, 8]];
      spots.forEach(([a, b]) => P(a, b, 1, 1, check));
    }
    if (head !== 'hijab') { // agal (black cord)
      if (dir === 0 || dir === 1) P(2, 1, 8, 1, ink); else P(dir === 2 ? 3 : 1, 1, 8, 1, ink);
    }
  }
}

// ---------- café items (16x16) ----------
const ITEM_ART = {
  karak(c) { const P = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    P(5, 1, 1, 2, '#ffffffaa'); P(8, 0, 1, 3, '#ffffffaa'); P(4, 4, 8, 10, '#dfeef2'); P(5, 6, 6, 7, '#c97b3a'); P(5, 6, 6, 1, '#e7a868'); P(3, 13, 10, 2, '#b98c55'); P(4, 4, 1, 10, '#ffffff'); },
  coffee(c) { const P = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    P(2, 3, 5, 2, '#d9a23a'); P(3, 5, 4, 7, '#e3b24a'); P(1, 4, 2, 1, '#d9a23a'); P(6, 2, 2, 2, '#b7862c'); P(3, 12, 5, 1, '#a07422');
    P(9, 9, 6, 4, '#f4f1ea'); P(10, 9, 4, 1, '#c9a24a'); P(10, 10, 4, 1, '#c9a24a'); P(9, 13, 6, 1, '#d9d2c2'); },
  juice(c) { const P = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    P(9, 0, 1, 5, '#ef6b4a'); P(5, 3, 7, 12, '#dfeef2'); P(6, 5, 5, 9, '#f39c28'); P(6, 5, 5, 1, '#ffc35a'); P(5, 3, 1, 12, '#fff'); P(11, 4, 3, 3, '#f6c948'); },
  samosa(c) { const P = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    for (let i = 0; i < 9; i++) P(8 - i * 0.8 | 0, 3 + i, (i * 1.6 | 0) + 2, 1, i % 3 === 0 ? '#c27f2f' : '#d99a3e');
    P(2, 12, 13, 1, '#a8661f'); P(7, 5, 2, 2, '#f0c070'); },
  luqaimat(c) { const P = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    P(1, 11, 14, 3, '#e8e3d8'); P(2, 14, 12, 1, '#bfb8aa');
    [[3, 7], [7, 7], [11, 7], [5, 4], [9, 4]].forEach(([x, y]) => { P(x, y, 3, 4, '#d9922e'); P(x, y, 2, 1, '#f2be5c'); });
    P(4, 6, 8, 1, '#6b3412'); P(6, 9, 5, 1, '#6b3412'); },
  cake(c) { const P = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    P(2, 13, 13, 2, '#e8e3d8'); P(3, 6, 10, 7, '#7a4a2a'); P(3, 8, 10, 1, '#f4ead2'); P(3, 11, 10, 1, '#f4ead2'); P(3, 5, 10, 2, '#5e3418'); P(7, 2, 2, 3, '#d23a3a'); },
};
function itemCanvas(key) { const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16; ITEM_ART[key](cv.getContext('2d')); return cv; }

// ---------- tiles ----------
const PAL = {
  grass: ['#86b84e', '#7aad45', '#91c15a'], grassD: '#5e9437', flower: ['#f6e27a', '#ef6b4a', '#f4f1ea', '#c38be0'],
  sand: '#e4c890', sandD: '#d2b27a', sandL: '#efd9a8', water: '#3f8fc4', waterL: '#6fb7e0', waterD: '#2f73a6',
  wall: '#e6cf9f', wallD: '#c9ab78', wallL: '#f3e2bb', trim: '#a8763e', wood: '#7a4a28', woodD: '#5a321a', win: '#2e4560', glow: '#ffd27a',
};
function drawGrass(c, x, y, r) {
  c.fillStyle = PAL.grass[(r() * 3) | 0]; c.fillRect(x, y, 16, 16);
  for (let i = 0; i < 5; i++) { c.fillStyle = r() < 0.5 ? PAL.grassD : PAL.grass[2]; c.fillRect(x + (r() * 15 | 0), y + (r() * 15 | 0), 1, 2); }
  if (r() < 0.06) { c.fillStyle = PAL.flower[(r() * 4) | 0]; const fx = x + 3 + (r() * 9 | 0), fy = y + 3 + (r() * 9 | 0); c.fillRect(fx, fy, 2, 2); c.fillStyle = '#f6e27a'; c.fillRect(fx + 2, fy + 3, 1, 1); }
}
function drawSand(c, x, y, r) {
  c.fillStyle = PAL.sand; c.fillRect(x, y, 16, 16);
  for (let i = 0; i < 6; i++) { c.fillStyle = r() < 0.5 ? PAL.sandD : PAL.sandL; c.fillRect(x + (r() * 15 | 0), y + (r() * 15 | 0), 1, 1); }
}
function drawRoad(c, x, y, r) {
  c.fillStyle = '#4a4452'; c.fillRect(x, y, 16, 16);
  for (let i = 0; i < 5; i++) { c.fillStyle = r() < 0.5 ? '#3f3a47' : '#56505e'; c.fillRect(x + (r() * 15 | 0), y + (r() * 15 | 0), 1, 1); }
}
function drawWater(c, x, y, r) {
  c.fillStyle = PAL.water; c.fillRect(x, y, 16, 16);
  c.fillStyle = PAL.waterD; c.fillRect(x + (r() * 10 | 0), y + (r() * 14 | 0), 4, 1);
}
function drawPalm(base, top, x, y, r) { // x,y = tile top-left
  const cx = x + 8, by = y + 14, lean = r() < 0.5 ? -1 : 1;
  base.fillStyle = 'rgba(20,10,30,.22)'; base.fillRect(cx - 7, by - 1, 14, 3);
  for (let i = 0; i < 22; i++) { // trunk
    const tx = cx - 1 + Math.round(lean * i * i / 160);
    top.fillStyle = i % 3 === 0 ? '#6b4426' : '#8a5a33'; top.fillRect(tx, by - i, 3, 1);
    if (i % 3 === 0) { top.fillStyle = '#a87648'; top.fillRect(tx, by - i, 1, 1); }
  }
  const hx = cx + Math.round(lean * 22 * 22 / 160), hy = by - 22;
  const fr = [[-9, 2], [-7, -3], [-3, -6], [3, -6], [7, -3], [9, 2], [-5, 5], [5, 5]];
  fr.forEach(([dx, dy], k) => {
    const steps = 9;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, px = hx + Math.round(dx * t), py = hy + Math.round(dy * t + 4 * t * t);
      top.fillStyle = k % 2 ? '#3e8a3a' : '#2f6e2f'; top.fillRect(px, py, 2, 2);
      if (s % 2 === 0 && s > 1) { top.fillStyle = '#5fae4a'; top.fillRect(px, py + 2, 1, 1); }
    }
  });
  top.fillStyle = '#7a3f1a'; top.fillRect(hx - 1, hy + 1, 2, 2); top.fillRect(hx + 1, hy + 2, 2, 2); // dates
}

// ---------- buildings (drawn onto the map canvas) ----------
function brick(c, x, y, w, h, r) {
  c.fillStyle = PAL.wall; c.fillRect(x, y, w, h);
  for (let i = 0; i < w * h / 40; i++) { c.fillStyle = r() < 0.6 ? PAL.wallD : PAL.wallL; c.fillRect(x + (r() * (w - 3) | 0), y + (r() * (h - 2) | 0), 3, 1); }
  c.fillStyle = 'rgba(80,50,20,.18)'; c.fillRect(x, y + h - 3, w, 3);
}
function parapet(c, x, y, w, col) { // Najdi triangle crenellations
  c.fillStyle = col || PAL.wallD; c.fillRect(x, y + 6, w, 3);
  for (let i = 0; i < w; i += 8) { c.fillRect(x + i + 2, y + 2, 4, 4); c.fillRect(x + i + 3, y, 2, 2); }
}
function najdiWindow(c, x, y) { c.fillStyle = PAL.trim; c.fillRect(x - 1, y - 1, 10, 9); c.fillStyle = PAL.win; c.fillRect(x, y, 8, 7); c.fillStyle = PAL.glow; c.fillRect(x + 1, y + 4, 6, 2); c.fillStyle = PAL.trim; c.fillRect(x + 3, y, 2, 7); }
function triVent(c, x, y) { c.fillStyle = PAL.woodD; c.fillRect(x + 2, y, 2, 1); c.fillRect(x + 1, y + 1, 4, 1); c.fillRect(x, y + 2, 6, 1); }
function door(c, x, y, w, h, colA, colB) {
  c.fillStyle = PAL.woodD; c.fillRect(x - 2, y - 2, w + 4, h + 2);
  c.fillStyle = colA; c.fillRect(x, y, w, h);
  c.fillStyle = colB; for (let j = 2; j < h - 1; j += 4) for (let i = 1; i < w - 1; i += 4) { c.fillRect(x + i, y + j, 2, 2); }
  c.fillStyle = '#f2b43c'; c.fillRect(x + w - 3, y + (h >> 1), 1, 2);
}
function drawBuilding(c, b, r) {
  const x = b.x * 16, y = b.y * 16, w = b.w * 16, h = b.h * 16;
  c.fillStyle = 'rgba(20,10,30,.22)'; c.fillRect(x + 4, y + h - 2, w, 5);
  if (b.type === 'house' || b.type === 'cafe' || b.type === 'school') {
    brick(c, x, y + 10, w, h - 10, r);
    parapet(c, x, y, w, b.type === 'school' ? '#b9c8d8' : PAL.wallD);
    c.fillStyle = PAL.trim; c.fillRect(x, y + 10, w, 2);
    for (let i = 8; i < w - 8; i += 14) triVent(c, x + i, y + 16);
  }
  const dx = b.door ? b.door.x * 16 : x + w / 2;
  if (b.type === 'house') {
    najdiWindow(c, x + 12, y + 34); najdiWindow(c, x + w - 22, y + 34);
    door(c, dx + 2, y + h - 22, 12, 22, '#2a9d8f', '#e8b04a');
    c.fillStyle = '#5fae4a'; c.fillRect(x + 2, y + h - 8, 6, 6); c.fillRect(x + w - 8, y + h - 8, 6, 6); // pots
    c.fillStyle = '#b5562a'; c.fillRect(x + 3, y + h - 4, 4, 4); c.fillRect(x + w - 7, y + h - 4, 4, 4);
  }
  if (b.type === 'cafe') {
    najdiWindow(c, x + 10, y + 50); najdiWindow(c, x + w - 20, y + 50);
    // sign board
    c.fillStyle = PAL.woodD; c.fillRect(x + w / 2 - 30, y + 18, 60, 16); c.fillStyle = '#2f3b2f'; c.fillRect(x + w / 2 - 28, y + 20, 56, 12);
    c.fillStyle = '#ffd27a'; c.font = '10px "Pixelify Sans", "Readex Pro"'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('COFFEE  قهوة', x + w / 2, y + 26.5);
    // striped awning
    for (let i = 0; i < w; i += 8) { c.fillStyle = (i / 8) % 2 ? '#f4f1ea' : '#2a9d8f'; c.fillRect(x + i, y + 38, 8, 8); c.fillRect(x + i + 1, y + 46, 6, 2); }
    door(c, dx + 2, y + h - 24, 12, 24, '#6b3f22', '#8a5a33');
    [x + 6, x + w - 10].forEach(lx => { c.fillStyle = '#3a2a20'; c.fillRect(lx + 1, y + 48, 2, 3); c.fillStyle = '#f2b43c'; c.fillRect(lx, y + 51, 4, 5); c.fillStyle = '#fff3b0'; c.fillRect(lx + 1, y + 52, 2, 3); });
    // outdoor table
    c.fillStyle = 'rgba(20,10,30,.2)'; c.fillRect(x + w - 34, y + h + 14, 18, 3);
  }
  if (b.type === 'school') {
    for (let i = 10; i < w - 16; i += 22) najdiWindow(c, x + i, y + 40);
    door(c, dx, y + h - 24, 16, 24, '#3b6fd8', '#9fc3ff');
    c.fillStyle = '#2f2f38'; c.fillRect(x + w - 10, y - 18, 2, 30); c.fillStyle = '#ef6b4a'; c.fillRect(x + w - 8, y - 18, 10, 6);
    c.fillStyle = '#2f3b2f'; c.fillRect(x + 8, y + 20, 64, 12); c.fillStyle = '#f6f0dc'; c.font = '9px "Pixelify Sans"'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('UNIVERSITY', x + 12, y + 26.5);
  }
  if (b.type === 'office') { // glass tower
    const top = y - 30;
    c.fillStyle = '#8fa3b8'; c.fillRect(x, top, w, h + 30); c.fillStyle = '#6f8499'; c.fillRect(x + w - 6, top, 6, h + 30);
    for (let j = top + 12; j < y + h - 22; j += 9) for (let i = x + 4; i < x + w - 10; i += 9) { c.fillStyle = (i + j) % 3 ? '#3d6e9e' : '#5d8fbe'; c.fillRect(i, j, 7, 6); c.fillStyle = '#a9cbe8'; c.fillRect(i, j, 2, 1); }
    c.fillStyle = '#1b1430'; c.fillRect(x + 6, top + 2, w - 12, 8); c.fillStyle = '#f2b43c'; c.font = '7px "Pixelify Sans"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BUSINESS TOWER', x + w / 2, top + 6.5);
    c.fillStyle = '#2e4560'; c.fillRect(dx - 2, y + h - 20, 20, 20); c.fillStyle = '#6f97b8'; c.fillRect(dx, y + h - 18, 7, 18); c.fillRect(dx + 9, y + h - 18, 7, 18);
  }
  if (b.type === 'stall') {
    c.fillStyle = PAL.wood; c.fillRect(x + 2, y + 6, 2, h - 6); c.fillRect(x + w - 4, y + 6, 2, h - 6);
    for (let i = 0; i < w; i += 6) { c.fillStyle = (i / 6) % 2 ? '#f4f1ea' : b.color; c.fillRect(x + i, y, 6, 8); }
    c.fillStyle = PAL.woodD; c.fillRect(x + 1, y + h - 12, w - 2, 10); c.fillStyle = PAL.wood; c.fillRect(x + 1, y + h - 12, w - 2, 2);
    const goods = b.goods;
    for (let i = 0; i < 6; i++) { c.fillStyle = goods[i % goods.length]; c.fillRect(x + 5 + i * 7, y + h - 16, 5, 4); c.fillRect(x + 6 + i * 7, y + h - 18, 3, 2); }
  }
  if (b.type === 'gate') {
    const st = '#b8a07a', stD = '#8f7a58';
    c.fillStyle = st; c.fillRect(x, y, 16, h); c.fillRect(x + w - 16, y, 16, h);
    c.fillStyle = stD; for (let j = 0; j < h; j += 6) { c.fillRect(x, y + j, 16, 1); c.fillRect(x + w - 16, y + j, 16, 1); }
    c.fillStyle = st; c.fillRect(x, y, w, 14); parapet(c, x, y - 8, w, stD);
    c.fillStyle = PAL.woodD; c.fillRect(x + 16, y + 14, w - 32, h - 14);
    c.fillStyle = PAL.wood; for (let i = x + 17; i < x + w - 17; i += 4) c.fillRect(i, y + 15, 3, h - 16);
    c.fillStyle = '#3a2a20'; c.fillRect(x + 16, y + 30, w - 32, 2); c.fillRect(x + 16, y + h - 20, w - 32, 2);
    c.fillStyle = '#f2b43c'; c.fillRect(x + w / 2 - 3, y + h / 2, 6, 6);
    c.fillStyle = '#1f3d6b'; c.fillRect(x + 2, y - 22, w - 4, 11); c.fillStyle = '#fff'; c.font = '8px "Pixelify Sans"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AIRPORT', x + w / 2, y - 16);
  }
  if (b.type === 'well') {
    c.fillStyle = '#9a8a70'; c.fillRect(x + 2, y + 8, w - 4, h - 10); c.fillStyle = '#7d6f58'; for (let i = 0; i < w - 4; i += 5) c.fillRect(x + 2 + i, y + 8, 1, h - 10);
    c.fillStyle = PAL.waterD; c.fillRect(x + 6, y + 10, w - 12, 6);
    c.fillStyle = PAL.wood; c.fillRect(x + 3, y - 6, 2, 16); c.fillRect(x + w - 5, y - 6, 2, 16); c.fillRect(x + 3, y - 8, w - 6, 3);
    c.fillStyle = '#c2a070'; c.fillRect(x + w / 2 - 1, y - 5, 1, 12); c.fillStyle = '#6b4426'; c.fillRect(x + w / 2 - 3, y + 6, 5, 4);
  }
}
function drawSign(c, x, y) { // x,y tile top-left
  c.fillStyle = 'rgba(20,10,30,.22)'; c.fillRect(x + 4, y + 14, 9, 2);
  c.fillStyle = PAL.woodD; c.fillRect(x + 7, y + 6, 2, 9);
  c.fillStyle = PAL.wood; c.fillRect(x + 1, y, 14, 8); c.fillStyle = '#a8763e'; c.fillRect(x + 1, y, 14, 1);
  c.fillStyle = '#f3e2bb'; c.fillRect(x + 3, y + 2, 10, 1); c.fillRect(x + 3, y + 4, 7, 1);
}
