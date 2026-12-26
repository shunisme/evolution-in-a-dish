/* The living ground: weather wears the land down, the crust pushes it back up, and now and then it breaks.
   H is the land itself. Z0 is where the crust is trying to hold it, which keeps mountains and seas from vanishing. */
const GEO = {
  ROWS: 25, DROPS: 26, HEAL: 1 / 1500, FRESH: 260,
  first: 60, gap: [60, 60],
  edge: q => q < .9 ? 1 : q > .98 ? 0 : (.98 - q) / .08,
  /* height a volcano wants at distance v from its middle */
  cone: (c, v) => { const u = 1 - v / c.w, k = c.w * .17; return .4 + (v < k ? (1 - k / c.w) ** 1.5 * c.h - (k - v) * 1.5 : u ** 1.5 * c.h); },
  /* cells inside a circle: f(id, distance, x, z) */
  disc(L, x, z, rad, f) {
    const N = L.N, R = L.R, s = (N - 1) / (2 * R), i0 = Math.max(0, Math.ceil((x - rad + R) * s)), i1 = Math.min(N - 1, Math.floor((x + rad + R) * s)), j0 = Math.max(0, Math.ceil((z - rad + R) * s)), j1 = Math.min(N - 1, Math.floor((z + rad + R) * s));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = i / s - R, Z = j / s - R, d = Math.hypot(X - x, Z - z); if (d < rad) f(j * N + i, d, X, Z); }
  },
  init(L) {
    const N = L.N, n = N * N, R = L.R, G = L.G0 = { Z0: L.H.slice(), RG0: L.RG.slice(), TT0: L.TT.slice(), LV0: L.LV.slice(), ash: new Float32Array(n), edge: new Float32Array(n), dune: new Float32Array(n), rowT: new Float32Array(N).fill(L.t), row: 0, shift: 0, sum: 0, land: 0, cells: 0, shown: L.t, dirty: false, next: GEO.first + L.r() * 50, springs: [], coneN: 0 };
    L.WET = new Float32Array(n); /* 0..1, where rivers run */
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const id = j * N + i, x = (i / (N - 1) * 2 - 1) * R, z = (j / (N - 1) * 2 - 1) * R; G.edge[id] = GEO.edge(Math.hypot(x, z) / R); G.dune[id] = (x * .8 + z * .45 + L.fbm(x * .08, z * .08, 3) * 9) * .55; }
    let a = 0, b = 0; for (let k = 0; k < n; k++) if (G.edge[k] > 0) { b++; if (L.H[k] > 0) a++; } G.goal = clamp(a / b, .24, .5); G.share = a / b; PLATES.settle(L);
    GEO.fault(L); return G;
  },
  fault(L) { const a = L.r() * 6.283, q = L.r() * L.R * .45, b = L.r() * 6.283, G = L.G0; G.f = { x: Math.cos(b) * q, z: Math.sin(b) * q, a, dx: L.n() * .012, dz: L.n() * .012, until: L.t + 350 + L.r() * 300, o: L.r() * 900 }; },
  /* a random spot that suits, or null */
  find(L, ok, tries = 160) { for (let k = 0; k < tries; k++) { const a = L.r() * 6.283, q = Math.sqrt(L.r()) * L.R * .86, x = Math.cos(a) * q, z = Math.sin(a) * q; if (ok(x, z, L.h(x, z))) return { x, z }; } return null; },
  add(L, id, d, keep = .7) { const G = L.G0, e = G.edge[id]; L.H[id] = clamp(L.H[id] + d * e, -13, 20); G.Z0[id] = clamp(G.Z0[id] + d * e * keep, -13, 19); },
  ashen(L, id) { L.RG[id] = 1; L.TT[id] = mix(L.TT[id], .78, .7); L.G0.ash[id] = L.t; },
  fx(L, e) { const q = L.geoFx ||= []; q.push({ t: L.t, ...e }); if (q.length > 40) q.shift(); },
  show(L) { L.version++; L.stale = true; L.G0.shown = L.t; L.G0.dirty = false; },
  /* loose ground slides until no step is steeper than `talus` */
  slump(L, x, z, rad, talus, times) { const N = L.N, H = L.H, E = L.G0.edge; for (let k = 0; k < times; k++) GEO.disc(L, x, z, rad, id => { if (!E[id]) return; for (const o of [1, N, -1, -N]) { const d = H[id] - H[id + o]; if (d > talus && E[id + o]) { const m = (d - talus) * .22; H[id] -= m; H[id + o] += m; } } }); },
  kill(L, near, chance, why, max) { let n = 0; for (const c of L.pop) if (n < max && !c.dead && !(c.p.fly && c.air) && near(c) && L.r() < chance) { L.die(c, why); n++; } return n; },
  /* one raindrop's worth of river */
  drop(L, id, power) {
    const N = L.N, H = L.H, { edge, Z0 } = L.G0, sea = L.level ?? 0; let load = 0, last = 9;
    for (let s = 0; s < 90; s++) {
      if (!edge[id]) return; const h = H[id]; let to = -1, low = h, o0 = 0; for (const o of [1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1]) { const y = H[id + o] + L.r() * .015; if (y < low) { low = y; to = id + o; o0 = o; } }
      if (h < sea - .05) { /* river mouth: drop the silt and build a delta */ const room = sea + .3 - h, m = Math.min(load * .3, room, .12); if (m > 0) { H[id] += m; Z0[id] += m * .5; load -= m; } if (load < .004 || h < sea - 5) return; if (to < 0) to = id + [1, -1, N, -N][L.r() * 4 | 0]; id = to; continue; }
      L.WET[id] = Math.min(1, L.WET[id] + .05 * power); if (to < 0) { H[id] += Math.min(load, .1); return; }
      const slope = Math.min(1.2, h - H[to]), can = slope * .1 * power + .002; last = slope;
      if (load > can * 3) { const m = Math.min((load - can * 3) * .25, .05); H[id] += m; load -= m; }
      else { const m = Math.min(slope * .055 * power, .035); H[id] -= m; load += m; /* valley sides follow */ const side = Math.abs(o0) === 1 ? N : 1; for (const q of [side, -side]) if (H[id + q] > H[id] + .35) { H[id + q] -= m * .45; load += m * .45; } }
      id = to;
    }
  }
};

Life.prototype.geology = function (dt) {
  const L = this, G = L.G0 || GEO.init(L), N = L.N, H = L.H, { Z0, edge } = G, R = L.R, t = L.t, sea = L.level ?? 0, sp = (N - 1) / (2 * R);
  /* 1. a strip of the land each call: crust, slopes, waves, dunes, cooling lava, regrowth */
  const f = G.f; f.x += f.dx * dt; f.z += f.dz * dt; if (t > f.until) GEO.fault(L); const ca = Math.cos(f.a), sa = Math.sin(f.a);
  for (let r = 0; r < GEO.ROWS; r++) {
    const j = G.row, was = G.rowT[j], dT = Math.min(20, t - was); G.rowT[j] = t; const z = j / sp - R;
    if (j > 0 && j < N - 1) for (let i = 1; i < N - 1; i++) {
      const id = j * N + i, e = edge[id]; if (!e) continue; const x = i / sp - R, X = x - f.x, Z = z - f.z, across = Math.abs(Z * ca - X * sa); let y = H[id], bog = L.RG[id] === 5, up = bog ? 0 : G.shift * dT;
      if (across < 9) { const along = X * ca + Z * sa; if (Math.abs(along) < 38) { const k = 1 - across / 9, rough = .55 + .9 * L.noise(x * .16 + f.o, z * .16); if (rough > 0) up += .011 * dT * k * k * rough * clamp((13 - Z0[id]) / 6) * (Z0[id] < -3 ? .35 : 1); } }
      /* reeds and peat keep a swamp level with the water */
      if (bog && y < 1.5) { const p = (.12 + .55 * L.noise(x * .22, z * .22 + 40) - Z0[id]) * .01 * dT; Z0[id] += p; y += (Z0[id] - y) * .006 * dT; }
      Z0[id] = clamp(Z0[id] + up * e, -12.6, 16); y += up * e + (Z0[id] - y) * GEO.HEAL * dT;
      /* slopes too steep to stand */
      const tal = y > sea ? 1.12 + clamp((y - 6) / 6) * .6 : .8; for (const o of [1, N]) { const d = y - H[id + o]; if (d > tal) { const m = (d - tal) * .1; y -= m; H[id + o] += m; } else if (d < -tal) { const m = (-d - tal) * .1; y += m; H[id + o] -= m; } }
      /* waves plane the coast flat, a bite at a time */
      const a = y - sea; if (!bog && a > -.9 && a < 1.3) { const lo = Math.min(H[id - 1], H[id + 1], H[id - N], H[id + N]), av = (H[id - 1] + H[id + 1] + H[id - N] + H[id + N]) / 4; if (a > 0 && lo < sea) y -= .0035 * dT * (.4 + L.r()); else if (a <= 0) y += (av - y) * .004 * dT; }
      /* sand blows across the desert */
      if (L.RG[id] === 2 && a > .4) { const w = .02, p = q => (Math.sin(G.dune[id] - q * w) * .5 + .5) ** 1.6, m = 1.4 * (p(t) - p(t - dT)) * clamp((a - .4) / .8) * clamp((6 - a) / 2); y += m; Z0[id] += m; }
      H[id] = clamp(y, -13, 20); L.WET[id] *= 1 - .012 * dT;
      const lv = L.LV[id], l0 = G.LV0[id]; if (lv > l0) L.LV[id] = Math.max(l0, lv - .013 * dT); else if (lv < l0) L.LV[id] = l0;
      if (G.ash[id] && t - G.ash[id] > GEO.FRESH + 160 * L.noise(x * .2, z * .2)) { G.ash[id] = 0; L.RG[id] = G.RG0[id]; L.TT[id] = G.TT0[id]; }
      G.cells++; if (y > 0) G.land++;
    }
    if (++G.row === N) { G.row = 0; G.share = G.land / G.cells; G.land = G.cells = 0; G.shift = clamp((G.goal - G.share) * .02, -.0018, .0018); }
  }
  /* 2. rain: a few lasting springs carve rivers, the rest falls anywhere */
  if (t > 5) { if (G.springs.length < 9 || L.r() < .02) { const p = GEO.find(L, (x, z, h) => h > sea + 3.5 && !(L.lavaAt(x, z) > .3), 20); if (p) { G.springs.push(L.cellAt(p.x, p.z)); if (G.springs.length > 9) G.springs.shift(); } }
    for (let k = 0; k < GEO.DROPS; k++) { if (k < 14 && G.springs.length) { const s = G.springs[k % G.springs.length]; GEO.drop(L, s + (L.r() * 3 | 0) - 1, 1); } else { const id = (1 + L.r() * (N - 2) | 0) * N + 1 + (L.r() * (N - 2) | 0); if (edge[id] && H[id] > sea + .3) GEO.drop(L, id, .45); } } }
  /* 3. volcanoes slowly rebuild themselves */
  const c = L.cones[G.coneN = (G.coneN + 1) % L.cones.length]; if (!c.rising) GEO.disc(L, c.x, c.z, c.w, (id, d) => { const y = GEO.cone(c, d), dd = y - H[id]; if (dd > 0 || d < c.w * .17) H[id] += clamp(dd * .008 * dt * L.cones.length, -.05, .05) * edge[id]; });
  PLATES.tick(L); G.dirty = true;
  /* 4. slow disasters already under way */
  if (L.erupts?.length) L.erupts = L.erupts.filter(e => GEO.flow(L, e, dt)); if (L.rising) GEO.rise(L, dt);
  /* 5. something new */
  if (t > G.next) { G.next = t + GEO.gap[0] + L.r() * GEO.gap[1]; const u = L.r(); if (u < .32) L.quake(); else if (u < .62) L.erupt(); else if (u < .74) L.island(); else if (u < .87) L.sinkhole(); else L.landslip(); }
  if (G.dirty && t - G.shown >= (L.erupts?.length || L.rising ? 2.5 : 3)) GEO.show(L);
};

/* the ground tears along a line: one side drops, the other jumps up */
Life.prototype.quake = function (x, z, power = 1) {
  const L = this, G = L.G0 || GEO.init(L); if (x === undefined) { const p = GEO.find(L, (a, b, h) => h > .5 && Math.hypot(a, b) < L.R * .7); x = p ? p.x : G.f.x; z = p ? p.z : G.f.z; }
  const a = L.r() * 6.283, len = (17 + L.r() * 13) * Math.sqrt(power), ca = Math.cos(a), sa = Math.sin(a), lift = (1.7 + L.r() * .9) * power, o = L.r() * 500, off = q => L.noise(q * .13 + o, 3.5) * 2.2;
  GEO.disc(L, x, z, len, (id, d, X, Z) => { const dx = X - x, dz = Z - z, s = dx * ca + dz * sa, w = dz * ca - dx * sa - off(s), t = 1 - (s / len) ** 2; if (Math.abs(w) > 9) return; const k = Math.exp(-Math.abs(w) / 4) * t * Math.min(1, (9 - Math.abs(w)) / 3); GEO.add(L, id, (w > 0 ? lift : -lift * .8) * k, .55); if (Math.abs(w) < .8) GEO.add(L, id, -2.2 * power * t, .1); });
  for (let k = -2; k <= 2; k++) { const s = k * len * .36; GEO.slump(L, x + ca * s, z + sa * s, 7, .95, 2); }
  const line = c => { const dx = c.x - x, dz = c.z - z, s = dx * ca + dz * sa; return Math.abs(s) < len && Math.abs(dz * ca - dx * sa - off(s)) < 2.2; }, n = GEO.kill(L, line, .4 * power, 'swallowed by an earthquake', 6);
  GEO.fx(L, { k: 'quake', x: x - ca * len, z: z - sa * len, x2: x + ca * len, z2: z + sa * len, power }); L.say('bad', `Earthquake. The ground splits open${n ? ` and swallows ${n}` : ''}`); GEO.show(L);
};

Life.prototype.erupt = function (i) {
  const L = this; L.G0 || GEO.init(L); const live = L.cones.filter(c => !c.rising); let c = L.cones[i] || live[L.r() * live.length | 0]; if (!c || L.erupts?.some(e => e.c === c)) return;
  const a0 = L.r() * 6.283, runs = Array.from({ length: 4 }, (_, k) => { const a = a0 + k * 1.57 + L.r(); return { x: c.x + Math.cos(a) * c.w * .19, z: c.z + Math.sin(a) * c.w * .19, a, n: 0 }; });
  (L.erupts ||= []).push({ c, x: c.x, z: c.z, t: 14, runs, y: 0 }); GEO.disc(L, c.x, c.z, c.w * 1.35, (id, d) => { if (L.H[id] > (L.level ?? 0) && L.r() < 1.5 - d / c.w) { GEO.ashen(L, id); L.H[id] = Math.min(20, L.H[id] + .18); } });
  const n = GEO.kill(L, q => Math.hypot(q.x - c.x, q.z - c.z) < c.w * .75, .3, 'burned by a volcano', 5); GEO.fx(L, { k: 'erupt', x: c.x, z: c.z, power: 1 }); L.say('bad', `A volcano erupts${n ? `, burning ${n}` : ''}. Lava runs downhill`); GEO.show(L);
};
GEO.flow = (L, e, dt) => {
  const N = L.N, R = L.R; for (const r of e.runs) for (let k = 0; k < 4 && r.n < 60; k++) { r.n++; let low = 1e9, X = 0, Z = 0, A = r.a; for (let q = 0; q < 11; q++) { const b = r.a + (q / 10 - .5) * 2.6, x = r.x + Math.cos(b) * .8, z = r.z + Math.sin(b) * .8, y = L.h(x, z) + L.r() * .1; if (y < low) { low = y; X = x; Z = z; A = b; } } r.x = X; r.z = Z; r.a = A;
    if (Math.hypot(X, Z) > R * .93 || low < (L.level ?? 0) - 1.5) { r.n = 99; break; } const wet = low < (L.level ?? 0); GEO.disc(L, X, Z, 1.25, (id, d) => { const w = 1 - d / 1.25; GEO.add(L, id, (wet ? .55 : .2) * w, .6); if (w > .12) L.LV[id] = Math.min(1.3, Math.max(L.LV[id], .75 + w * .6)); GEO.ashen(L, id); }); }
  L.G0.dirty = true; return (e.t -= dt) > 0;
};

/* a new volcano climbs out of the sea */
Life.prototype.island = function (x, z) {
  const L = this, G = L.G0 || GEO.init(L), w = 7 + L.r() * 3; if (L.rising) return L.erupt(); if (x === undefined) { const p = GEO.find(L, (a, b, h) => h < -3 && Math.hypot(a, b) < L.R * .8 && L.cones.every(c => Math.hypot(c.x - a, c.z - b) > c.w + 6), 300); if (!p) return L.erupt(); x = p.x; z = p.z; }
  /* only three young islands at a time: the oldest goes quiet and the sea takes it back */
  if (L.cones.length > 6) { const old = L.cones.splice(4, 1)[0]; GEO.disc(L, old.x, old.z, old.w, id => { G.LV0[id] = 0; }); for (const [id, y] of old.was) G.Z0[id] = Math.min(G.Z0[id], y); }
  const was = []; GEO.disc(L, x, z, w, id => was.push([id, G.Z0[id]])); const c = { x, z, w, h: 5.5 + L.r() * 3, rising: true, was }; L.cones.push(c); L.rising = { c, x, z, t: 0, T: 20 }; GEO.fx(L, { k: 'island', x, z, power: .5 }); L.say('good', 'The sea boils. A new island is rising'); GEO.show(L);
};
GEO.rise = (L, dt) => {
  const G = L.G0, r = L.rising, c = r.c, left = Math.max(dt, r.T - r.t); r.t += dt; const end = r.t >= r.T; GEO.disc(L, c.x, c.z, c.w, (id, d) => { const y = GEO.cone(c, d) + L.noise(id * .37, d) * .3, up = (y - L.H[id]) * Math.min(1, dt / left); if (up > 0) L.H[id] = clamp(L.H[id] + up * G.edge[id], -13, 20); if (end) { G.Z0[id] = Math.max(G.Z0[id], L.H[id]); if (d < c.w * .145) { G.LV0[id] = 1; L.LV[id] = 1; } } if (L.RG[id] !== 1 || r.t < 2) GEO.ashen(L, id); }); G.dirty = true;
  if (end) { c.rising = false; L.rising = null; GEO.show(L); L.say('good', 'A volcanic island stands above the waves'); }
};

/* the ground gives way: a round hole, or a long canyon */
Life.prototype.sinkhole = function (x, z) {
  const L = this; L.G0 || GEO.init(L); if (x === undefined) { const p = GEO.find(L, (a, b, h) => h > 1.6 && Math.hypot(a, b) < L.R * .8 && L.cones.every(c => Math.hypot(c.x - a, c.z - b) > c.w)); if (!p) return L.quake(); x = p.x; z = p.z; }
  if (L.r() < .5) { const rad = 3.2 + L.r() * 2, deep = 3.5 + L.r() * 2; GEO.disc(L, x, z, rad, (id, d) => GEO.add(L, id, -deep * Math.min(1, (1 - d / rad) * 2.6), .5)); const n = GEO.kill(L, c => Math.hypot(c.x - x, c.z - z) < rad, .5, 'lost down a sinkhole', 4); GEO.fx(L, { k: 'sink', x, z, power: .4 }); L.say('bad', `The ground caves in${n ? `. ${n} fell` : ' and leaves a great hole'}`); }
  else { let a = L.r() * 6.283, X = x, Z = z; const cut = new Map(), len = 26 + L.r() * 16; for (let s = 0; s < len; s++) { a += L.n() * .16; X += Math.cos(a); Z += Math.sin(a); if (Math.hypot(X, Z) > L.R * .9) break; const w = 2.3 * (1 - (s / len * 2 - 1) ** 2 * .6); GEO.disc(L, X, Z, w, (id, d) => cut.set(id, Math.max(cut.get(id) || 0, Math.min(1, (1 - d / w) * 2.2)))); } for (const [id, k] of cut) if (L.H[id] > -.5) GEO.add(L, id, -Math.min(3.6, L.H[id] + 1.2) * k, .55); GEO.fx(L, { k: 'sink', x, z, x2: X, z2: Z, power: .5 }); L.say('bad', 'A canyon opens across the land'); }
  GEO.show(L);
};

/* a sea cliff breaks off and slides into the water */
Life.prototype.landslip = function () {
  const L = this; L.G0 || GEO.init(L); const sea = L.level ?? 0; let best = 0, p = null; for (let k = 0; k < 500; k++) { const a = L.r() * 6.283, q = Math.sqrt(L.r()) * L.R * .88, x = Math.cos(a) * q, z = Math.sin(a) * q, h = L.h(x, z); if (h < sea + 1) continue; const b = L.r() * 6.283, y = L.h(x + Math.cos(b) * 5, z + Math.sin(b) * 5); if (y < sea && h - y > best) { best = h - y; p = { x, z, b }; } } if (!p) return L.quake();
  const { x, z, b } = p, cb = Math.cos(b), sb = Math.sin(b), rad = 5.5; let took = 0; GEO.disc(L, x, z, rad, (id, d, X, Z) => { const h = L.H[id], k = 1 - (d / rad) ** 2, m = Math.max(0, h - sea + .3) * .75 * Math.min(1, k * 2); if (m > 0) { took += m; GEO.add(L, id, -m, .6); } }); let area = 0; const cells = []; GEO.disc(L, x + cb * 7.5, z + sb * 7.5, 6, (id, d) => { const w = 1 - (d / 6) ** 2; cells.push([id, w]); area += w; }); for (const [id, w] of cells) GEO.add(L, id, Math.min(2.5, took / area * w * .8) * (L.H[id] < sea + .6 ? 1 : .2), .6);
  GEO.slump(L, x + cb * 3, z + sb * 3, 10, .7, 4); const n = GEO.kill(L, c => Math.hypot(c.x - x, c.z - z) < rad, .35, 'swept away by a landslide', 4); GEO.fx(L, { k: 'slip', x, z, x2: x + cb * 9, z2: z + sb * 9, power: .45 }); L.say('bad', `A sea cliff collapses into the water${n ? `, taking ${n}` : ''}`); GEO.show(L);
};

/* what those events look like: one shared pool of soft particles */
class GeologyView {
  constructor(view) { this.v = view; this.P = []; this.max = 700; this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; }
  world(life) {
    if (this.pts) { this.pts.parent?.remove(this.pts); this.pts.geometry.dispose(); this.pts.material.dispose(); }
    this.life = life; life.geoFx = []; this.P = []; const n = this.max, g = new T3.BufferGeometry(); this.at = (k, s) => { const a = new T3.BufferAttribute(new Float32Array(n * s), s); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.pos = this.at('position', 3); this.col = this.at('aC', 4); this.siz = this.at('aS', 2); g.setDrawRange(0, 0);
    const m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uPx: { value: 1 } }, vertexShader: 'attribute vec4 aC;attribute vec2 aS;uniform float uPx;varying vec4 c;varying float g;void main(){c=aC;g=aS.y;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(aS.x*uPx/max(.1,-q.z),1.,uPx*mix(.45,.03,aS.y));c.a*=smoothstep(.6,3.5,-q.z);}', fragmentShader: 'uniform float uNight;varying vec4 c;varying float g;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);if(d>.5)discard;float l=.82+.36*(.5-gl_PointCoord.y);vec3 k=mix(c.rgb*l*(1.-uNight*.75),c.rgb*(1.5-d*1.6),g);gl_FragColor=vec4(k,c.a*smoothstep(.5,mix(.08,.36,g),d));}' });
    this.pts = new T3.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = 4; this.v.scene.add(this.pts); this.emit = 0;
  }
  /* kinds: 0 dust, 1 ash, 2 steam, 3 lava bomb, 4 ember */
  puff(k, x, y, z, vx, vy, vz, s, life) { if (this.P.length >= this.max) return; this.P.push({ k, x, y, z, vx, vy, vz, s, t: 0, T: life }); }
  frame(dt) {
    const L = this.life, v = this.v; if (!L || !this.pts) return; dt = Math.min(dt, .1); const r = () => Math.random() - .5, shake = p => { if (!this.calm) v.shake = Math.min(1, Math.max(v.shake || 0, p)); };
    v.shake = (v.shake || 0) * Math.exp(-dt * 1.1); if (v.shake < .004) v.shake = 0;
    for (const e of (L.geoFx || []).splice(0)) {
      shake({ quake: 1, erupt: .7, island: .35, sink: .45, slip: .4 }[e.k] * Math.min(1.2, .6 + e.power * .4)); const line = e.x2 !== undefined, n = { quake: 150, erupt: 40, island: 30, sink: 80, slip: 90 }[e.k];
      for (let i = 0; i < n; i++) { const u = line ? Math.random() : 0, x = line ? mix(e.x, e.x2, u) + r() * 3 : e.x + r() * 7, z = line ? mix(e.z, e.z2, u) + r() * 3 : e.z + r() * 7, h = L.h(x, z), sea = h < L.sea; this.puff(e.k === 'erupt' ? 1 : sea ? 2 : 0, x, Math.max(h, L.sea) + .2, z, r() * 1.6, .5 + Math.random() * 1.7, r() * 1.6, 1.1 + Math.random() * 1.6, 2 + Math.random() * 2.6); }
      if (e.k === 'erupt') this.bombs(e.x, L.h(e.x, e.z) + 1, e.z, 40);
    }
    if ((this.emit += dt) > .05) { this.emit = 0; for (const e of L.erupts || []) { const y = L.h(e.x, e.z) + .8; for (let i = 0; i < 2; i++) this.puff(1, e.x + r() * 1.6, y, e.z + r() * 1.6, .5 + r() * .9, 1.6 + Math.random() * 4.6, r() * .9, 1.8 + Math.random() * 1.6, 4 + Math.random() * 2.5); if (Math.random() < .5) this.bombs(e.x, y, e.z, 3); const q = e.runs[Math.random() * e.runs.length | 0]; this.puff(L.h(q.x, q.z) < L.sea ? 2 : 4, q.x, Math.max(L.sea, L.h(q.x, q.z)) + .2, q.z, r(), 1 + Math.random(), r(), L.h(q.x, q.z) < L.sea ? 1.5 : .22, 1.6); shake(.16); }
      if (L.rising) { const c = L.rising, a = Math.random() * 6.283, q = c.c.w * Math.random() * .8; for (let i = 0; i < 2; i++) this.puff(2, c.x + Math.cos(a + i * 2) * q, L.sea + .1, c.z + Math.sin(a + i * 2) * q, r(), 1.4 + Math.random() * 1.6, r(), 1.5 + Math.random() * 1.7, 2.4 + Math.random() * 1.6); if (Math.random() < .12) this.bombs(c.x, Math.max(L.sea, L.h(c.x, c.z)), c.z, 2); shake(.1); } }
    const C = [[.70, .58, .43], [.27, .24, .24], [.94, .96, .95], [1, .42, .08], [1, .62, .16]], P = this.P; let n = 0;
    for (let i = 0; i < P.length; i++) { const p = P[i]; if ((p.t += dt) > p.T) continue; if (p.k === 3) { p.vy -= 7.5 * dt; const h = Math.max(L.sea - .2, L.h(p.x, p.z)); if (p.y < h && p.vy < 0) { p.k = h < L.sea ? 2 : 4; p.t = 0; p.T = 1; p.vx = p.vz = 0; p.vy = .6; p.y = h + .1; } } else { const d = Math.exp(-dt * (p.k === 1 ? .55 : 1)); p.vx *= d; p.vy *= d; p.vz *= d; p.x += dt * (p.k === 1 ? .6 + p.t * .75 : .15); if (p.k === 1) { p.y += dt * (.5 + p.s * .55); p.z += dt * Math.sin(p.s * 40) * (.3 + p.t * .25); } } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; P[n++] = p; }
    P.length = n; const A = this.pos.array, B = this.col.array, S = this.siz.array; for (let i = 0; i < n; i++) { const p = P[i], u = p.t / p.T, c = C[p.k], hot = p.k > 2; A[i * 3] = p.x; A[i * 3 + 1] = p.y; A[i * 3 + 2] = p.z; B[i * 4] = c[0]; B[i * 4 + 1] = c[1]; B[i * 4 + 2] = c[2]; B[i * 4 + 3] = hot ? 1 - u * u : Math.min(1, u * 7) * (1 - u) * (p.k === 1 ? .46 : .5); S[i * 2] = p.s * (hot ? 1 : 1 + u * 2.2); S[i * 2 + 1] = hot ? 1 : 0; }
    this.pos.needsUpdate = this.col.needsUpdate = this.siz.needsUpdate = true; this.pts.geometry.setDrawRange(0, n); this.pts.visible = n > 0; /* a particle of size 1 is one world unit across */ this.pts.material.uniforms.uPx.value = v.r.domElement.height / 2 * v.cam.projectionMatrix.elements[5];
  }
  bombs(x, y, z, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 1 + Math.random() * 3.6; this.puff(3, x, y, z, Math.cos(a) * s, 5 + Math.random() * 5.5, Math.sin(a) * s, .22 + Math.random() * .4, 6); } }
}
if (typeof module !== 'undefined') module.exports = { GEO, GeologyView };
