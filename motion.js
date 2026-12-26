/* Smooth motion. Life moves in steps of a twentieth of a second, but pictures come at any time in between, so every animal
   is drawn part of the way between its last two steps and then follows that point on a soft spring */
const TURN = 6.283185307, wrapA = a => a - TURN * Math.round(a / TURN), easeBy = (dt, r) => 1 - Math.exp(-dt * r);
/* a spring that never overshoots, following a goal that moved evenly from g0 to g1 during this picture. It is worked out exactly, so an uneven
   frame time leaves no wobble. q is [place, speed] */
const chase = (q, g0, g1, w, dt) => { const V = (g1 - g0) / dt, lag = 2 * V / w, d = q[0] - g0 + lag, v = q[1] - V, j = v + w * d, e = Math.exp(-w * dt); q[0] = g1 - lag + (d + j * dt) * e; q[1] = V + (v - w * j * dt) * e; };
/* a loose spring for tails, necks and heavy bodies: it arrives late and swings a little past. z near 1 is firm, .4 is loose */
const loose = (q, to, w, z, dt) => { const s = Math.min(w, .9 / dt); q[1] += (s * s * (to - q[0]) - 2 * z * s * q[1]) * dt; q[0] += q[1] * dt; return q[0]; };
/* call just before each step of life: remember where everyone was */
const remember = life => { for (const c of life.pop) { c.qx = c.x; c.qy = c.y; c.qz = c.z; c.qw = c.yaw; } };
const newMotion = (c, was) => ({ stride: { ...STRIDE, foot: [-99, 0, 0, 0] }, gait: 0, flap: 1, fold: 0, turn: 0, flex: 0, sway: 0, breath: 0, br: c.id, eff: 0, tailX: 0, tailY: 0, tailZ: -9, rear: 0, still: 0, acc: 0, yr: 0, rx: 0, rz: 0,
  x: [was.x, 0], y: [was.y, 0], z: [was.z, 0], w: [was.w, 0], gx: was.x, gy: was.y, gz: was.z, gw: was.w, tail: [0, 0], lift: [0, 0], dip: [0, 0], bank: [0, 0], lx: [0, 0], ly: [0, 0], trunk: [0, 0], nod: [0, 0], shift: 0, drive: 1, wave: 0, crawl: false, rollF: 0, rollH: 0, heave: 0, tip: 0, rz2: 0, dt: .016 });
/* move the drawn animal. mix says how much of the current step has passed */
const track = (c, mo, mix1, dt) => { const has = c.qx !== undefined, k = has ? mix1 : 1, X = has ? c.qx + (c.x - c.qx) * k : c.x, Y = has ? c.qy + (c.y - c.qy) * k : c.y, Z = has ? c.qz + (c.z - c.qz) * k : c.z, W = mo.gw + wrapA((has ? c.qw + wrapA(c.yaw - c.qw) * k : c.yaw) - mo.gw), w = 22;
  chase(mo.x, mo.gx, X, w, dt); chase(mo.y, mo.gy, Y, w, dt); chase(mo.z, mo.gz, Z, w, dt); chase(mo.w, mo.gw, W, w, dt); mo.gx = X; mo.gy = Y; mo.gz = Z; mo.gw = W; c.rx = mo.x[0]; c.ry = mo.y[0]; c.rz = mo.z[0]; c.ryaw = mo.w[0]; };
/* where a new animal starts, between its last two steps like the others */
const START = { x: 0, y: 0, z: 0, w: 0 }, startOf = (c, m) => { const has = c.qx !== undefined, o = START; o.x = has ? c.qx + (c.x - c.qx) * m : c.x; o.y = has ? c.qy + (c.y - c.qy) * m : c.y; o.z = has ? c.qz + (c.z - c.qz) * m : c.z; o.w = has ? c.qw + wrapA(c.yaw - c.qw) * m : c.yaw; return o; };
/* the watching point: it glides on a spring, looks a little ahead of a running animal, and draws back while it crosses the dish */
const CAM = { yaw: [0, 0], pitch: [0, 0] };
const steer = (v, f, dt) => { const at = v.at, a = v.av ||= { d: [Math.log(v.dist), 0], x: [0, 0], y: [0, 0], z: [0, 0], gx: 0, gy: 0, gz: 0, lx: 0, lz: 0, id: null }; dt = Math.max(dt, 1e-4); a.x[0] = at.x; a.y[0] = at.y; a.z[0] = at.z; let gap = 0;
  if (f) { v.to = null; const b = f.slot?.has ? f.slot.geometry.b : null, mo = f.mo, off = b && f.medium === 'land' && !(f.p.fly && f.air) ? b.H * f.p.S * f.young * (f.grow ?? 1) : 0, vx = mo ? mo.x[1] : 0, vz = mo ? mo.z[1] : 0, sp = Math.hypot(vx, vz), most = Math.min(.5, v.dist * .22 / Math.max(.01, sp)) * (v.calm || v.inside ? 0 : 1), e = easeBy(dt, 1.8); a.lx += (vx * most - a.lx) * e; a.lz += (vz * most - a.lz) * e;
    const X = (f.rx ?? f.x) + a.lx, Y = (f.ry ?? f.y) + off + (f.hop || 0), Z = (f.rz ?? f.z) + a.lz, w = v.calm ? 14 : 2.4 + 6.6 * v.ease * v.ease; if (a.id !== f.id) { a.id = f.id; a.gx = X; a.gy = Y; a.gz = Z; } chase(a.x, a.gx, X, w, dt); chase(a.y, a.gy, Y, w * .8, dt); chase(a.z, a.gz, Z, w, dt); a.gx = X; a.gy = Y; a.gz = Z; at.set(a.x[0], a.y[0], a.z[0]); gap = v.calm || v.inside ? 0 : Math.hypot(at.x - X, at.z - Z); }
  else { a.id = null; a.lx = a.lz = 0; const t = v.to; if (t) { const w = v.calm ? 14 : 4.5; chase(a.x, t.x, t.x, w, dt); chase(a.y, t.y, t.y, w, dt); chase(a.z, t.z, t.z, w, dt); at.set(a.x[0], a.y[0], a.z[0]); if (Math.hypot(at.x - t.x, at.y - t.y, at.z - t.z) < .02) v.to = null; } else a.x[1] = a.y[1] = a.z[1] = 0; }
  /* zoom runs on a scale of times nearer or farther, so it feels the same at any distance */
  if (Math.abs(Math.exp(a.d[0]) - v.dist) > .001 * v.dist) { a.d[0] = Math.log(v.dist); a.d[1] = 0; } const to = Math.log(Math.max(.05, v.want * Math.max(.6, f?.grow ?? 1) + Math.min(12, Math.max(0, gap - 4) * .2))); chase(a.d, to, to, v.calm ? 14 : 7.5, dt); v.dist = Math.exp(a.d[0]); };
/* turning the camera: v.yaw and v.pitch say where it should be, v.ya and v.pa where it is */
const orbit = (v, dt) => { dt = Math.max(dt, 1e-4); const y = CAM.yaw, p = CAM.pitch, w = v.calm ? 45 : 22; if (!Number.isFinite(v.ya)) { v.ya = v.yaw; v.pa = v.pitch; v.yawV = v.pitchV = 0; v.yawG = v.yaw; v.pitchG = v.pitch; } y[0] = v.ya; y[1] = v.yawV; p[0] = v.pa; p[1] = v.pitchV; const near = v.yawG + wrapA(v.yaw - v.yawG); y[0] = near + wrapA(y[0] - near); chase(y, v.yawG, near, w, dt); chase(p, v.pitchG, v.pitch, w, dt); v.ya = y[0]; v.yawV = y[1]; v.pa = p[0]; v.pitchV = p[1]; v.yawG = near; v.pitchG = v.pitch; };
