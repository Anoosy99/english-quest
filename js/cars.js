// Cars: top-down sprites, village traffic, and the player's own drivable car.
const CAR_COLORS = ['#f4f1ea', '#d23a3a', '#2f2f38', '#3b6fd8', '#f2b43c', '#3fae6a'];

function drawCarTop(c, x, y, dir, col, a = 1) {
  x = Math.round(x); y = Math.round(y);
  c.save(); c.globalAlpha = a;
  const D = shade(col, -0.25), L = shade(col, 0.22), glass = '#2e4560', gl = '#6f97b8', tire = '#1b1430';
  const P = (px, py, w, h, k) => { c.fillStyle = k; c.fillRect(x + px, y + py, w, h); };
  if (dir >= 2) {
    const f = dir === 3 ? 1 : -1;
    c.fillStyle = 'rgba(20,10,30,.25)'; c.fillRect(x - 13, y + 1, 27, 4);
    P(-10, 1, 5, 3, tire); P(5, 1, 5, 3, tire);
    P(-13, -8, 26, 10, col); P(-13, 1, 26, 1, D); P(-13, -8, 26, 1, L);
    const cx0 = f > 0 ? -9 : -6;                 // cabin sits towards the back
    P(cx0, -13, 15, 9, L); P(cx0, -8, 15, 3, glass); P(cx0 + 7, -8, 1, 3, D);
    P(f > 0 ? cx0 + 12 : cx0, -12, 3, 7, gl);     // windshield
    P(f > 0 ? cx0 : cx0 + 13, -12, 2, 6, glass);  // rear window
    P(f > 0 ? 12 : -13, -6, 1, 3, '#fff3b0'); P(f > 0 ? -13 : 12, -6, 1, 3, '#d23a3a');
    P(f > 0 ? 1 : -3, -4, 2, 1, D);               // door handle
  } else {
    const down = dir === 0;
    c.fillStyle = 'rgba(20,10,30,.25)'; c.fillRect(x - 7, y + 4, 16, 4);
    P(-8, -10, 1, 5, tire); P(7, -10, 1, 5, tire); P(-8, 1, 1, 5, tire); P(7, 1, 1, 5, tire);
    P(-7, -12, 14, 18, col); P(6, -12, 1, 18, D); P(-7, -12, 1, 18, L);
    P(-5, -7, 10, 8, L);
    if (down) { P(-5, 1, 10, 3, gl); P(-5, -9, 10, 2, glass); P(-6, 5, 2, 1, '#fff3b0'); P(4, 5, 2, 1, '#fff3b0'); P(-6, -12, 2, 1, '#d23a3a'); P(4, -12, 2, 1, '#d23a3a'); }
    else { P(-5, -10, 10, 3, gl); P(-5, 1, 10, 2, glass); P(-6, -12, 2, 1, '#fff3b0'); P(4, -12, 2, 1, '#fff3b0'); P(-6, 5, 2, 1, '#d23a3a'); P(4, 5, 2, 1, '#d23a3a'); }
  }
  c.restore();
}
function carBox(x, y, dir) { return dir >= 2 ? { l: x - 13, r: x + 13, t: y - 8, b: y + 3 } : { l: x - 7, r: x + 7, t: y - 12, b: y + 6 }; }
function boxHit(a, b) { return a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t; }
function boxFree(b) {
  const xs = [b.l, (b.l + b.r) / 2, b.r], ys = [b.t, (b.t + b.b) / 2, b.b];
  for (const x of xs) for (const y of ys) if (World.solidAt(x, y)) return false;
  return true;
}

const Traffic = {
  END: 45 * 16 - 4, cars: [],
  init() {
    const E = 17 * 16 + 12, Wl = 16 * 16 + 10;
    this.cars = [
      { x: 80, dir: 3, y: E, col: '#d23a3a', sp: 50, max: 56 },
      { x: 470, dir: 3, y: E, col: '#3b6fd8', sp: 50, max: 48 },
      { x: 260, dir: 2, y: Wl, col: '#f2b43c', sp: 50, max: 52 },
      { x: 640, dir: 2, y: Wl, col: '#2f2f38', sp: 50, max: 60 },
    ];
  },
  alpha(car) { const d = this.END - car.x; return d >= 28 ? 1 : d <= 0 ? 0 : d / 28; },
  update(dt, time, others) {
    this.cars.forEach(car => {
      const s = car.dir === 3 ? 1 : -1;
      const front = s > 0 ? { l: car.x + 12, r: car.x + 34, t: car.y - 9, b: car.y + 3 } : { l: car.x - 34, r: car.x - 12, t: car.y - 9, b: car.y + 3 };
      let block = false;
      (others || []).forEach(o => {
        if (boxHit(front, o.box)) { block = true; if (o.honk && time - (car.honk || 0) > 2500) { car.honk = time; if (this.alpha(car) > 0.5) SFX.horn(); } }
      });
      this.cars.forEach(o => { if (o !== car && o.dir === car.dir && boxHit(front, carBox(o.x, o.y, o.dir))) block = true; });
      car.sp += ((block ? 0 : car.max) - car.sp) * Math.min(1, dt * (block ? 9 : 1.4));
      car.x += s * car.sp * dt;
      if (s > 0 && car.x > this.END + 30) car.x = -30;
      if (s < 0 && car.x < -30) car.x = this.END + 30;
    });
  },
  boxes() { return this.cars.filter(c => this.alpha(c) > 0.2).map(c => carBox(c.x, c.y, c.dir)); },
  ents(ctx) { return this.cars.map(c => ({ y: c.y, d: () => drawCarTop(ctx, c.x, c.y, c.dir, c.col, this.alpha(c)) })); },
};
