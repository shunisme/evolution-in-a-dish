/* Moving continents. Seven plates with the real outlines of today carry their land, climate, volcanoes, plants and animals over an
   ocean floor. Each plate keeps its own copy of its land, so ground that is covered in a collision comes back when they part.
   Places are simplified: the dish is small and round, the plates slide but do not turn. */
const PLATES = {
  S: .70, STEP: 3,
  /* outline in degrees east and north, middle, how far degrees east are squeezed, climates (kind, east, north), mountain chains */
  list: [
    { id: 'nam', name: 'North America', c: [-98, 42], k: .62, line: [-166, 66, -156, 71, -128, 70, -110, 68, -95, 70, -84, 68, -93, 61, -92, 57, -83, 55, -79, 52, -78, 60, -72, 62, -62, 57, -56, 52, -66, 44, -75, 36, -81, 31, -80, 26, -84, 30, -97, 27, -97, 21, -90, 20, -86, 15, -80, 8, -92, 14, -105, 20, -114, 30, -121, 35, -124, 43, -128, 51, -138, 59, -152, 59, -164, 56, -160, 61],
      land: [[0, -112, 67], [0, -150, 66], [0, -74, 60], [6, -122, 55], [6, -74, 47], [4, -100, 48], [4, -92, 38], [2, -110, 31], [5, -84, 32], [3, -91, 16], [3, -98, 20]], hills: [[-125, 54, 6], [-113, 44, 7], [-106, 34, 5]], fire: [-119, 44, 7.5, 8.5] },
    { id: 'sam', name: 'South America', c: [-58, -19], k: .92, line: [-78, 8, -72, 12, -60, 9, -51, 4, -44, -2, -35, -6, -39, -14, -41, -22, -48, -27, -57, -36, -63, -41, -67, -48, -68, -54, -73, -50, -73, -38, -71, -20, -77, -13, -81, -5, -79, 1],
      land: [[3, -62, -3], [3, -72, 3], [3, -50, -5], [5, -58, -15], [4, -47, -14], [2, -69, -25], [4, -60, -33], [6, -70, -46]], hills: [[-76, 3, 5], [-76, -10, 7], [-68, -22, 8], [-71, -40, 6]], fire: [-69, -21, 7.5, 9] },
    { id: 'afr', name: 'Africa', c: [17, 1], k: .92, line: [-6, 35, 10, 37, 20, 32, 32, 31, 37, 20, 43, 12, 51, 11, 46, 2, 40, -5, 40, -15, 34, -22, 32, -28, 26, -34, 19, -34, 14, -24, 12, -14, 9, 0, 8, 4, -4, 5, -11, 7, -17, 14, -16, 22, -10, 30],
      land: [[2, -5, 25], [2, 12, 25], [2, 28, 24], [4, 0, 13], [4, 24, 12], [3, 20, 0], [3, 4, 8], [4, 36, 2], [4, 28, -12], [5, 21, -13], [2, 18, -26], [6, 29, -29]], hills: [[-4, 32, 4], [8, 33, 3], [38, 9, 6], [34, -8, 4], [29, -29, 4]], fire: [36, 1, 7.5, 9] },
    { id: 'eur', name: 'Eurasia', c: [80, 44], k: .47, line: [-9, 38, -9, 43, -1, 44, -4, 48, 4, 52, 9, 57, 6, 60, 14, 67, 26, 71, 42, 67, 60, 69, 75, 73, 100, 77, 115, 74, 140, 73, 160, 70, 180, 68, 178, 63, 163, 60, 157, 52, 155, 58, 140, 55, 140, 48, 130, 42, 127, 35, 122, 39, 121, 31, 114, 22, 108, 20, 109, 12, 104, 9, 101, 13, 103, 2, 99, 8, 97, 17, 90, 24, 80, 29, 68, 26, 57, 26, 59, 22, 52, 15, 44, 13, 39, 21, 35, 29, 36, 36, 27, 37, 22, 38, 19, 42, 13, 45, 17, 40, 15, 38, 9, 44, 3, 42, -2, 37],
      land: [[6, 8, 50], [6, 45, 58], [0, 60, 68], [0, 98, 73], [0, 135, 70], [0, 168, 65], [6, 85, 60], [6, 118, 57], [4, 38, 48], [4, 68, 49], [4, 108, 47], [2, 48, 24], [2, 60, 33], [2, 85, 40], [6, 125, 45], [4, 117, 35], [3, 110, 26], [3, 103, 14], [5, 95, 22]], hills: [[8, 45, 4], [44, 41, 4], [72, 38, 4], [90, 33, 4], [60, 58, 3], [100, 50, 3]], fire: [150, 62, 7.5, 9] },
    { id: 'ind', name: 'India', c: [79, 20], k: .72, line: [66, 25, 74, 34, 88, 29, 94, 25, 87, 20, 80, 14, 78, 7, 74, 14, 71, 20], land: [[3, 76, 12], [4, 78, 21], [5, 89, 24], [2, 71, 26]], hills: [[74, 14, 3]] },
    { id: 'aus', name: 'Australia', c: [134, -26], k: .86, line: [114, -22, 122, -18, 130, -12, 136, -12, 136, -16, 141, -17, 142, -11, 146, -19, 153, -26, 150, -37, 144, -39, 138, -34, 131, -31, 123, -34, 115, -34], land: [[2, 122, -26], [2, 133, -24], [4, 142, -27], [3, 144, -17], [4, 131, -15], [6, 148, -35]], hills: [[147, -22, 3], [149, -34, 4]] },
    { id: 'ant', name: 'Antarctica', c: [0, 0], k: 1, line: [-24, 4, -16, 10, 0, 11, 15, 10, 25, 4, 24, -6, 10, -11, -8, -11, -16, -4, -24, -3, -33, 9], land: [[6, -14, 0], [6, 0, 0], [6, 14, 0]], hills: [[-6, 0, 5], [8, 3, 4]] }],
  /* where the middle of each plate was, by age in millions of years: x to the east and z to the south */
  path: [
    [3800, { nam: [-6, -12], sam: [-45, 24], afr: [4, 32], eur: [36, -32], ind: [44, 14], aus: [-44, -10], ant: [-22, 50] }],
    [1000, { nam: [-4, -9], sam: [-28, 20], afr: [3, 25], eur: [25, -26], ind: [31, 12], aus: [-35, -9], ant: [-10, 50] }],
    [750, { nam: [-10, -10], sam: [-34, 24], afr: [0, 30], eur: [32, -28], ind: [34, 16], aus: [-40, -8], ant: [-6, 54] }],
    [520, { nam: [-34, -20], sam: [-29, 26], afr: [2, 22], eur: [30, -34], ind: [31, 22], aus: [40, 36], ant: [14, 50] }],
    [420, { nam: [-36, -22], sam: [-26, 24], afr: [4, 20], eur: [28, -34], ind: [32, 22], aus: [38, 36], ant: [14, 50] }],
    [330, { nam: [-26, -14], sam: [-20, 21], afr: [5, 12], eur: [20, -25], ind: [29, 18], aus: [32, 34], ant: [13, 44] }],
    [190, { nam: [-26, -14], sam: [-20, 21], afr: [5, 12], eur: [20, -25], ind: [29, 18], aus: [32, 34], ant: [13, 44] }],
    [100, { nam: [-33, -20], sam: [-27, 25], afr: [4, 14], eur: [24, -28], ind: [35, 15], aus: [38, 37], ant: [12, 50] }],
    [50, { nam: [-37, -22], sam: [-32, 26], afr: [3, 14], eur: [26, -29], ind: [29, -5], aus: [42, 35], ant: [8, 54] }],
    [0, { nam: [-40, -23], sam: [-37, 26], afr: [2, 13], eur: [26, -30], ind: [26, -11], aus: [45, 27], ant: [3, 57] }]],
  /* what the news says when the land joins or splits */
  news: [[1000, 'good', 'All land has drifted together. This supercontinent is Rodinia'], [740, 'bad', 'Rodinia breaks apart'], [515, 'good', 'In the south, land joins into the great continent Gondwana'], [330, 'good', 'Almost all land is joined again. This supercontinent is Pangaea'], [188, 'bad', 'Pangaea splits. The Atlantic Ocean begins to open'], [100, 'good', 'South America and Africa drift apart'], [48, 'good', 'India crashes into Asia and pushes up the Himalayas'], [34, 'bad', 'Antarctica is cut off by the sea and freezes over'], [3, 'good', 'The continents reach the places you know from the map']],
  /* names written on the land when you look at the full dish */
  names: ago => ago > 1050 || ago < 740 && ago > 515 ? [] : ago > 740 ? [['Rodinia', ['nam', 'afr', 'sam']]] : ago > 330 ? [['Gondwana', ['afr', 'ant', 'sam']], ['Laurentia', ['nam']], ['Early Eurasia', ['eur']]] : ago > 188 ? [['Pangaea', ['afr', 'nam', 'eur', 'sam']]] : PLATES.list.map(p => [p.name, [p.id]]),
  inside(P, x, z) { let hit = false, best = 1e9; for (let i = 0, n = P.length, j = n - 2; i < n; j = i, i += 2) { const ax = P[i], az = P[i + 1], bx = P[j], bz = P[j + 1], ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)), dx = ax + ex * t - x, dz = az + ez * t - z, d = dx * dx + dz * dz; if (d < best) best = d; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) hit = !hit; } return (hit ? 1 : -1) * Math.sqrt(best); },
  /* where a plate should be now, in whole cells of the map */
  goal(L, p) { const K = PLATES.path, t = L.t; let i = 1; while (i < K.length - 1 && timeOf(K[i][0]) < t) i++; const a = K[i - 1], b = K[i], t0 = timeOf(a[0]), t1 = timeOf(b[0]), u = clamp((t - t0) / (t1 - t0 || 1)), A = a[1][p.id], B = b[1][p.id]; return [Math.round(mix(A[0], B[0], u) / L.cs), Math.round(mix(A[1], B[1], u) / L.cs)]; },
  build(L, shape) {
    const N = L.N, n = N * N, cs = L.cs = 2 * L.R / (N - 1), S = PLATES.S, mid = (N - 1) / 2, f = (x, z, s, o = 3) => L.fbm(x * s, z * s, o), W = L.W = { O: new Float32Array(n), own: new Int8Array(n).fill(-1), last: null, lastZ: null, p: [], wait: 0, told: {} };
    for (let id = 0; id < n; id++) { const x = (id % N - mid) * cs, z = ((id / N | 0) - mid) * cs; W.O[id] = clamp(-8.6 + f(x + 11, z, .045, 5) * 5 + f(x, z, .1, 4) * 1.4, -12.5, -5.2); }
    PLATES.list.forEach((q, k) => {
      const to = (e, a) => [(e - q.c[0]) * q.k * S, (q.c[1] - a) * S], line = []; for (let i = 0; i < q.line.length; i += 2) line.push(...to(q.line[i], q.line[i + 1])); const xs = line.filter((_, i) => !(i & 1)), zs = line.filter((_, i) => i & 1), pad = 15, i0 = Math.floor((Math.min(...xs) - pad) / cs), j0 = Math.floor((Math.min(...zs) - pad) / cs), w = Math.ceil((Math.max(...xs) + pad) / cs) - i0, h = Math.ceil((Math.max(...zs) + pad) / cs) - j0, m = w * h, F32 = () => new Float32Array(m);
      const p = { id: q.id, k, i0, j0, w, h, m: F32(), sd: F32(), H: F32(), Z0: null, RG0: new Uint8Array(m), TT0: F32(), LV0: F32(), RG: null, TT: null, LV: null, ash: F32(), WET: F32() }; [p.ci, p.cj] = PLATES.goal(L, p);
      const spots = q.land.map(([r, e, a]) => [r, ...to(e, a)]), hills = q.hills.map(([e, a, y]) => [...to(e, a), y]), o = k * 131.7;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const c = j * w + i, x = (i + i0) * cs, z = (j + j0) * cs, d = PLATES.inside(line, x + f(x + o, z, .11, 4) * 2.4, z + f(x, z + o, .11, 4) * 2.4) + 1.1 + f(x + o, z - o, .3) * .7; p.sd[c] = d; if (d < -14) { p.m[c] = 0; p.H[c] = -6; p.RG0[c] = 4; p.TT0[c] = .5; continue; } p.m[c] = smoothCoast((d + 14) / 8);
        /* climates melt into each other along wandering borders */
        const wx = x + f(x + o, z, .07, 4) * 7, wz = z + f(x, z - o, .07, 4) * 7; let sw = 0, y = 0, T = 0, top = 0; const near = []; for (const s of spots) { const e = Math.hypot(wx - s[1], wz - s[2]), g = Math.exp(-e * e / 46) + 1e-9 / (1 + e); sw += g; near.push([s[0], g]); if (g > top) { top = g; p.RG0[c] = s[0]; } } for (const [r, g] of near) { const u = g / sw; if (u > .02 && d > 0) y += u * shape[r](x + o, z) * .8; T += u * REGIONS[r][1]; }
        for (const [a, b, up] of hills) { const e = Math.hypot(wx - a, wz - b); if (e < 11) y += up * Math.exp(-e * e / 20) * (.75 + .6 * Math.abs(f(x + o, z, .17, 4))); }
        const co = clamp(d / 4.2); p.H[c] = d > 0 ? y * co * co * (3 - 2 * co) + Math.min(.4, d * .4) : -4.4 * (1 - Math.exp(d / 5)) + f(x, z, .14) * .5 * clamp(-d / 4); p.TT0[c] = T; }
      if (q.fire) { const [x, z] = to(q.fire[0], q.fire[1]), cone = { lx: x, lz: z, x: x + p.ci * cs, z: z + p.cj * cs, w: q.fire[2], h: q.fire[3], plate: k }; L.cones.push(cone); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = j * w + i, X = (i + i0) * cs, Z = (j + j0) * cs, v = Math.hypot(X - x, Z - z) + f(X + o, Z, .3) * .7; if (v < cone.w) { const u = 1 - v / cone.w, r = cone.w * .17; p.H[c] = mix(p.H[c], Math.max(p.H[c], .4), Math.min(1, u * 2.5)) + (v < r ? (1 - r / cone.w) ** 1.5 * cone.h - (r - v) * 1.5 : u ** 1.5 * cone.h) * (1 - .1 * Math.abs(Math.sin(Math.atan2(Z - z, X - x) * 7))); p.TT0[c] = mix(p.TT0[c], .74, Math.min(1, u * 2)); p.RG0[c] = 1; if (v < r * .85) p.LV0[c] = 1; } } }
      p.RG = p.RG0.slice(); p.TT = p.TT0.slice(); p.LV = p.LV0.slice(); W.p.push(p); });
    W.RG0 = new Uint8Array(n).fill(4); W.TT0 = new Float32Array(n); W.LV0 = new Float32Array(n); for (let id = 0; id < n; id++) { const z = ((id / N | 0) - mid) * cs / L.R; W.TT0[id] = clamp(.74 - Math.abs(z + .05) * .62 + .05 * Math.sin(id)); } W.RG = W.RG0.slice(); W.TT = W.TT0.slice(); W.LV = W.LV0.slice(); W.ash = new Float32Array(n); W.WET = new Float32Array(n);
    PLATES.lay(L); },
  /* put the ocean floor and the plates together into one map. Where two overlap, the higher ground shows */
  lay(L, crush) {
    const W = L.W, G = L.G0, N = L.N, n = N * N, H = L.H, own = W.own, Z = G?.Z0, mid = (N - 1) / 2, was = W.oldOwn = W.oldOwn || new Int8Array(n); was.set(own); own.fill(-1); H.set(W.O); L.RG.set(W.RG); L.TT.set(W.TT); L.LV.set(W.LV); if (G) { Z.set(W.OZ); G.RG0.set(W.RG0); G.TT0.set(W.TT0); G.LV0.set(W.LV0); G.ash.set(W.ash); L.WET.set(W.WET); }
    for (const p of W.p) { const a = p.i0 + p.ci + mid, b = p.j0 + p.cj + mid; for (let j = Math.max(0, -b); j < p.h && j + b < N; j++) for (let i = Math.max(0, -a); i < p.w && i + a < N; i++) { const c = j * p.w + i, m = p.m[c]; if (m <= 0) continue; const id = (j + b) * N + i + a, y = W.O[id] + (p.H[c] - W.O[id]) * m; if (crush && own[id] >= 0 && p.sd[c] > 0) { const o = W.p[own[id]], q = (j + b - o.j0 - o.cj - mid) * o.w + i + a - o.i0 - o.ci - mid; if (o.sd[q] > 0) { /* two lands meet: the crust crumples into mountains */ const up = .22 * clamp((9 - Math.max(H[id], y)) / 5); p.H[c] += up; o.H[q] += up; if (G) { p.Z0[c] += up; o.Z0[q] += up; } } }
        if (y <= H[id]) continue; H[id] = y; if (Z) Z[id] = W.OZ[id] + (p.Z0[c] - W.OZ[id]) * m; if (m <= .5) continue; own[id] = p.k; L.RG[id] = p.RG[c]; L.TT[id] = p.TT[c]; L.LV[id] = p.LV[c]; if (G) { G.RG0[id] = p.RG0[c]; G.TT0[id] = p.TT0[c]; G.LV0[id] = p.LV0[c]; G.ash[id] = p.ash[c]; L.WET[id] = p.WET[c]; } } }
    /* keep the land low where it meets the glass */ for (const [id, k] of W.rim ||= (() => { const a = []; for (let id = 0; id < n; id++) { const q = Math.hypot(id % N - mid, (id / N | 0) - mid) / mid; if (q > .9) a.push([id, clamp((q - .9) / .07)]); } return a; })()) { H[id] = mix(H[id], Math.min(H[id], 1.6), k); if (Z) Z[id] = mix(Z[id], Math.min(Z[id], 1.6), k); }
    (W.last ||= new Float32Array(n)).set(H); if (Z) (W.lastZ ||= new Float32Array(n)).set(Z); },
  /* before the plates move, everything that weather and lava changed goes back into the land it happened on */
  keep(L) {
    const W = L.W, G = L.G0, N = L.N, H = L.H, Z = G.Z0, mid = (N - 1) / 2; for (let id = 0; id < H.length; id++) { const k = W.own[id], d = H[id] - W.last[id], e = Z[id] - W.lastZ[id]; if (k < 0) { W.O[id] = clamp(W.O[id] + d, -13, 20); W.OZ[id] = clamp(W.OZ[id] + e, -13, 19); W.RG[id] = L.RG[id]; W.TT[id] = L.TT[id]; W.LV[id] = L.LV[id]; W.LV0[id] = G.LV0[id]; W.ash[id] = G.ash[id]; W.WET[id] = L.WET[id]; continue; }
      const p = W.p[k], c = ((id / N | 0) - p.j0 - p.cj - mid) * p.w + id % N - p.i0 - p.ci - mid; p.H[c] = clamp(p.H[c] + d / p.m[c], -13, 20); p.Z0[c] = clamp(p.Z0[c] + e / p.m[c], -13, 19); p.RG[c] = L.RG[id]; p.TT[c] = L.TT[id]; p.LV[c] = L.LV[id]; p.ash[c] = G.ash[id]; p.WET[c] = L.WET[id]; } },
  /* called once the geology has its own maps */
  settle(L) { const W = L.W; W.OZ = W.O.slice(); for (const p of W.p) p.Z0 = p.H.slice(); W.lastZ = L.G0.Z0.slice(); PLATES.keepFirst(L); },
  keepFirst(L) { const W = L.W, n = L.H.length; /* the first lava flows were cut before the plates were stored */ for (let id = 0; id < n; id++) W.lastZ[id] = W.last[id]; PLATES.keep(L); PLATES.lay(L); },
  /* one move: every plate that is behind slides by one cell, with all that stands on it */
  drift(L) {
    const W = L.W, G = L.G0, cs = L.cs, N = L.N, mid = (N - 1) / 2, eye = L.eye, go = []; let late = 0;
    for (const p of W.p) { const [x, z] = PLATES.goal(L, p), dx = Math.sign(x - p.ci), dz = Math.sign(z - p.cj); if (!dx && !dz) continue; /* never slide the ground under someone who is watching it closely: it catches up when they look elsewhere */
      if (eye && eye.d < 45) { const i = Math.round(eye.x / cs) - p.i0 - p.ci, j = Math.round(eye.z / cs) - p.j0 - p.cj, r = Math.round((14 + eye.d * 1.6) / cs); if (i > -r && j > -r && i < p.w + r && j < p.h + r && p.sd[clamp(j, 0, p.h - 1) * p.w + clamp(i, 0, p.w - 1)] > -(14 + eye.d * 1.6)) { late++; continue; } } go.push([p, dx, dz]); }
    if (!go.length) return false; PLATES.keep(L); const mv = []; for (const [p, dx, dz] of go) { mv[p.k] = [dx, dz]; p.ci += dx; p.cj += dz; } const old = new Int8Array(W.own); PLATES.lay(L, !late); const at = (x, z) => old[L.cellAt(x, z)], ride = q => { const m = mv[at(q.x, q.z)]; if (m) { q.x += m[0] * cs; q.z += m[1] * cs; } return m; };
    for (const c of L.cones) { const m = c.plate !== undefined ? mv[c.plate] : null; if (m) { c.x += m[0] * cs; c.z += m[1] * cs; } }
    for (const e of L.erupts || []) { const m = e.c.plate !== undefined && mv[e.c.plate]; e.x = e.c.x; e.z = e.c.z; if (m) for (const r of e.runs) { r.x += m[0] * cs; r.z += m[1] * cs; } }
    G.springs = G.springs.map(id => { const m = mv[old[id]]; return m ? id + m[0] + m[1] * N : id; }).filter(id => id > N && id < N * N - N);
    /* animals ride along. Swimmers in the way are pushed ahead of the land */
    for (const c of L.pop) { if (c.dead) continue; let m = !(c.p.fly && old[L.cellAt(c.x, c.z)] < 0) && mv[at(c.x, c.z)]; if (!m && !c.p.fly && !L.fits(c.tax, L.h(c.x, c.z), c.x, c.z)) m = mv[W.own[L.cellAt(c.x, c.z)]]; if (!m) continue; const x = m[0] * cs, z = m[1] * cs; for (const k of ['x', 'tx', 'qx']) if (c[k] !== undefined) c[k] += x; for (const k of ['z', 'tz', 'qz']) if (c[k] !== undefined) c[k] += z; if (c.sea) c.sea = null; }
    for (const m of L.meat) ride(m); for (const b of L.bodies) ride(b);
    /* plants ride too. Those in front of the land are covered, and new ones start on the sea floor that opened behind it */
    const open = []; for (let id = 0; id < old.length; id += 1) if (old[id] >= 0 && W.own[id] < 0) open.push(id); let cut = false; for (const f of L.food) { const k = at(f.x, f.z); if (ride(f)) cut = true; const q = Math.hypot(f.x, f.z); if (k < 0 && W.own[L.cellAt(f.x, f.z)] >= 0 || k >= 0 && W.own[L.cellAt(f.x, f.z)] !== k || q > L.R * .965) { let x, z, i = 0; do { const id = open.length && i < 8 ? open[L.r() * open.length | 0] : L.r() * N * N | 0; x = (id % N - mid + L.r() - .5) * cs; z = ((id / N | 0) - mid + L.r() - .5) * cs; } while (Math.hypot(x, z) > L.R * .955 && ++i < 40); f.x = x; f.z = z; f.type = ''; cut = true; } }
    if (cut) { for (const q of L.fg) q.length = 0; for (const f of L.food) L.fg[L.cell(f.x, f.z)].push(f); L.retype(false); }
    PLATES.vents(L); L.slid = (L.slid || 0) + 1; return true; },
  /* where a place on today's map is in the dish right now */
  spot(L, id, east, north) { const q = PLATES.list.find(q => q.id === id), p = L.W.p.find(p => p.id === id); return { x: (east - q.c[0]) * q.k * PLATES.S + p.ci * L.cs, z: (q.c[1] - north) * PLATES.S + p.cj * L.cs }; },
  /* hot vents need deep water */
  vents(L) { for (const v of L.vents) { if (L.h(v.x, v.z) < -5.2 && Math.hypot(v.x, v.z) < L.R * .86) continue; let best = -1e9; const X = v.x, Z = v.z; for (let i = 0; i < 260; i++) { const a = L.r() * 6.283, q = Math.sqrt(L.r()) * L.R * .82, x = Math.cos(a) * q, z = Math.sin(a) * q, s = Math.min(8, -L.h(x, z)) * 6 - Math.hypot(x - X, z - Z) * .3 - (L.vents.some(o => o !== v && Math.hypot(o.x - x, o.z - z) < 9) ? 30 : 0); if (s > best) { best = s; v.x = x; v.z = z; } } } },
  /* called with every step of the geology */
  tick(L) {
    const W = L.W; for (const [ago, kind, text] of PLATES.news) if (L.ago <= ago && !W.told[ago]) { W.told[ago] = 1; L.say(kind, text); if (ago === 34) PLATES.freeze(L); }
    if (L.t < W.wait) return; W.wait = L.t + (L.t < 150 ? 1 : PLATES.STEP); if (L.rising) return; if (PLATES.drift(L)) GEO.show(L); },
  freeze(L) { PLATES.keep(L); const p = L.W.p.find(p => p.id === 'ant'); for (let i = 0; i < p.TT0.length; i++) { p.TT0[i] = p.TT[i] = .08; p.RG0[i] = p.RG[i] = 0; p.ash[i] = 0; } PLATES.lay(L); GEO.show(L); }
};
const smoothCoast = v => { v = clamp(v); return v * v * (3 - 2 * v); };
if (typeof module !== 'undefined') module.exports = { PLATES };
/* where each land animal really lived, so that new kinds appear on their own continent and do not crowd onto one shore */
const HOMES = {}; for (const [ids, where] of [
  ['lion cheetah leopard hyena meerkat gorilla chimp wildebeest gazelle buffalo giraffe warthog zebra rhino elephant ostrich hippo chameleon arsinoitherium aegyptopithecus spinosaurus moeritherium sarcosuchus austral emperorscorpion flamingo', 'afr'],
  ['tiger panda wolf fox camel horse mammoth woollyrhino gharial raptor therizinosaurus gallimimus protoceratops psittacosaurus mamenchisaurus shunosaurus pakicetus paraceratherium salamander iguanodon scelidosaurus hyaenodon pseudaelurus gomphotherium castorocauda scutosaurus eopelobates diplocynodon', 'eur'],
  ['orangutan peafowl cobra', 'ind eur'],
  ['trex triceratops ankylosaurus edmontosaurus pachycephalosaurus parasaurolophus stegosaurus allosaurus diplodocus sauropod coelophysis dilophosaurus nodosaurus smilodon grizzly moose polarbear alligator horse1 mesohippus merychippus uintatherium megacerops daeodon hyrachyus phenacodus ceratogaulus dissacus chalicotherium dimetrodon edaphosaurus cotylorhynchus eryops diplocaulus desmatosuchus placerias purgatorius peradectes mesodma alphadon gobiconodon deinosuchus hesperornis champsosaurus gastornis hylonomus arthropleura', 'nam'],
  ['kelenken megatherium thylacosmilus titanoboa anaconda tarantula treefrog tortoise iguana carnotaurus eoraptor', 'sam'],
  ['kangaroo cassowary frilledlizard platypus komodo saltcroc gianttermite', 'aus'],
  ['penguin palaeeudyptes waimanu vegavis gerrothorax', 'ant'],
  ['gorgonops thrinaxodon lystrosaurus cynognathus procolophon diictodon proterosuchus', 'afr ind']]) for (const id of ids.split(' ')) HOMES[id] = where.split(' ');
/* a good spot for a new land kind: the right continent, the right climate and few neighbours */
PLATES.home = (L, t) => {
  if (t.hab !== 'land' && t.hab !== 'amph' && t.hab !== 'air') return null; const mid = (L.N - 1) / 2; let best = null, bs = -1e9;
  for (let i = 0; i < 260; i++) { const want = HOMES[t.id], p = want && i < 200 ? L.W.p.find(p => p.id === want[i % want.length]) : L.W.p[L.r() * L.W.p.length | 0], c = L.r() * p.m.length | 0; if (p.sd[c] < .5) continue; const x = (c % p.w + p.i0 + p.ci) * L.cs, z = ((c / p.w | 0) + p.j0 + p.cj) * L.cs; if (Math.hypot(x, z) > L.R * .9 || L.W.own[L.cellAt(x, z)] !== p.k) continue; const h = L.h(x, z); if (t.hab === 'air' ? h < L.sea : !L.fits(t, h, x, z)) continue; if (L.lavaAt(x, z) > .3) continue; let near = 0; for (const o of L.pop) { if (o.p.stage < 2 || o.p.fly) continue; const d = Math.hypot(o.x - x, o.z - z); if (d < 11) near += (1 - d / 11) * (.5 + o.p.S * .3); }
    const s = (want?.includes(p.id) ? 12 : 0) - Math.abs(L.temp(x, z, h) - (t.cold ? .1 : .58)) * 16 - Math.min(8, near * 1.6) + L.r(); if (s > bs) { bs = s; best = { x, z }; } }
  return best; };
