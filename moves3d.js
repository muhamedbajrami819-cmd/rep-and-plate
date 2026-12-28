/* Rep & Plate 3D coach. Takes the poses in moves.js and performs them with a solid, lit figure.
   Needs WebGL; when it is missing the flat drawings from moves.js stay in place.
   World axes: x forward, y up (floor = 0), z to the figure's right. Pose data keeps the moves.js
   convention (y down, floor at 142) and is converted by V(). */
import * as THREE from './three.module.min.js';
const MV = window.Moves, { M, poseAt, total, keyTime } = MV.core;
const { Vector3, Matrix4 } = THREE, RAD = Math.PI / 180, TOR = 38, ARM = 22, LEG = 28, SH = 12.5, HP = 6.3;
const V = (x, y, z = 0) => new Vector3(x - 100, 142 - y, z);
const d2 = a => new Vector3(Math.sin(a * RAD), -Math.cos(a * RAD), 0); // 0 down, 90 forward, 180 up
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

/* ---------- what 3D needs on top of the flat poses ----------
   az camera (0 front, 90 side, 180 back) · gz hand distance from the middle · fl elbow flare · sz foot distance · kf knee flare · toe toes out
   U arm by angles: [upper raise, upper forward turn, fore raise, fore turn] · H hand point [x,y,z] with elbow direction EP */
const SEAT = { h: [92, 106], t: 0, f: [119, 135] }, UP = { h: [95, 81], t: 0, f: [97, 135] };
const loop = (l1, m1, a, l2, m2, b, hold = 400) => { b = { ...a, ...b }; return [[l1, m1, a], ['', hold, b], [l2, m2, b], ['', 250, a]]; };
const X = {
bsq: { az: 48, gz: 19, sz: 12, kf: .35, toe: 18 }, fsq: { az: 42, gz: 13, sz: 12, kf: .35, toe: 18 }, gsq: { az: 42, gz: 3, sz: 12, kf: .35, toe: 18, fl: .3 }, hgs: { az: 50, gz: 3, sz: 9, kf: .2, fl: .3 }, tsq: { az: 48, sz: 12, kf: .35, toe: 18 },
lp: { az: 58, sz: 11, gz: 15 }, bss: { az: 58 }, ssq: { az: 55 }, rdl: { az: 122, gz: 15 }, drdl: { az: 122, gz: 13 }, dl: { az: 122, gz: 15 }, ht: { az: 36, gz: 16, sz: 10 }, slrdl: { az: 118 }, gb: { az: 75 },
bp: { az: 52, gz: 20, fl: 1.1 }, dbp: { az: 52, gz: 17, fl: 1 }, idp: { az: 48, gz: 16, fl: .9 }, pu: { az: 50, gz: 17, fl: .8 }, spu: { az: 50, gz: 17, fl: .8 }, fepu: { az: 50, gz: 17, fl: .8 }, dmp: { az: 42, gz: 3, fl: .5 }, dip: { az: 48, gz: 16, fl: .15, props: [['rod', 74, 95, 126, 95, 16], ['rod', 78, 95, 78, 142, 16], ['rod', 122, 95, 122, 142, 16]] },
ohp: { az: 38, gz: 16, fl: .35 }, ppu: { az: 58, gz: 16, fl: .7 }, eppu: { az: 58, gz: 16, fl: .7 }, bor: { az: 58, gz: 16, fl: .35 }, oar: { az: 62, fl: .1 }, cr: { az: 122, gz: 4, fl: .3 }, csr: { az: 120, fl: .4 }, ir: { az: 55, gz: 17, fl: .6 }, tr: { az: 125, gz: 4, fl: .2 },
chu: { az: 128, gz: 10, fl: .1 }, cn: { az: 50, gz: 10, fl: .1 }, dpo: { az: 55, gz: 2.5, fl: .4 }, rrw: { az: 48 }, wl: { az: 55 }, rl: { az: 58 }, su: { az: 58 },
le: { az: 55, gz: 11 }, slc: { az: 62, gz: 11 }, llc: { az: 112, gz: 11 }, dlc: { az: 112, gz: 11, sz: 3.5 }, sllc: { az: 60 }, nc: { az: 60 }, sis: { az: 55, gz: 3 }, ws: { az: 45 },
plr: { az: 60, gz: 25 }, fp: { az: 62, gz: 6, fl: 1.6 }, ezc: { az: 38, gz: 12 }, hc: { az: 40, gz: 14 }, bpc: { az: 42, gz: 4 }, idc: { az: 45, gz: 15, hold: 'dc' }, rpd: { az: 118, gz: 4, fl: .15 }, ohe: { az: 122, gz: 2.5, fl: .3 }, sk: { az: 55, gz: 9 }, bdp: { az: 60, gz: 14 },
scr: { az: 118, fr: loop('Rise high', 900, { ...UP, A: [0, 2] }, 'Lower slowly', 1500, { h: [101, 77], f: [104, 131.5], ft: 24 }, 700) }, slcr: { az: 118, gz: 3 }, secr: { az: 60, gz: 6 }, hkr: { az: 48, gz: 13 }, cc: { az: 58, gz: 5 }, plk: { az: 55, gz: 11 }, dbg: { az: 60 }, aw: { az: 55, gz: 7 }, bike: { az: 58, sz: 7, gz: 11 }, rowi: { az: 60, gz: 7 }, dsw: { az: 50, gz: 2.5, sz: 13, kf: .3, toe: 15 }, brp: { az: 55, gz: 15, fl: .5 },
spk: { az: 84, onSide: 1, fr: [['Lift your hips', 800, { h: [106, 126], t: -56, f: [160, 137], a: [70, 100] }], ['Hold, hips high', 3200, { h: [105.5, 118], t: -68.5, f: [160, 137] }], ['Lower', 900, { h: [105.5, 118], t: -68.5, f: [160, 137] }]] },
sdp: { az: 28, hold: 'dc', props: [['bench', 78, 106, 114], ['pad', 82, 112, 80, 64]], fr: loop('Press up', 1000, { ...SEAT, U: [68, 25, 176, 0] }, 'Lower', 1500, { U: [160, 25, 188, 0] }) },
arp: { az: 28, hold: 'dc', props: [['bench', 78, 106, 114], ['pad', 82, 112, 80, 64]], fr: [['Rotate and press', 700, { ...SEAT, U: [48, 82, 170, 80] }], ['Press up', 600, { U: [82, 20, 174, 0] }], ['', 300, { U: [160, 25, 188, 0] }], ['Lower', 700, { U: [160, 25, 188, 0] }], ['Rotate back', 800, { U: [82, 20, 174, 0] }]] },
lpd: { az: 142, hold: 'fbar', props: [['bench', 78, 106, 114], ['rail', 128, -14, 128, 142], ['rail', 128, -14, 100, -14], ['rod', 108, 96, 108, 96.1, 12]], cable: [100, -14], fr: loop('Elbows down', 1000, { ...SEAT, t: -7, H: [99, 30, 25], EP: [-.25, 1, .55] }, 'Let it rise slowly', 1600, { t: -14, H: [97, 64, 25] }) },
plu: { az: 145, props: [['grip', 100, 14]], fr: loop('Chin over the bar', 1100, { h: [97, 94], t: 0, L: [10, -75], H: [100, 14, 22], EP: [-.2, 1, .7] }, 'All the way down', 1600, { h: [101, 60], t: -8 }) },
cf: { az: 28, props: [['rod', 74, -8, 74, 142, 58]], side: [74, 6, 58], fr: loop('Hug a big tree', 1000, { ...UP, t: 6, U: [80, -8, 86, 15] }, 'Open slowly', 1600, { U: [58, 72, 72, 140] }, 500) },
pd: { az: 28, hold: 'post', props: [['bench', 78, 106, 114], ['pad', 82, 112, 80, 60]], fr: loop('Bring hands together', 1000, { ...SEAT, U: [86, -8, 88, 18] }, 'Stretch slowly', 1600, { U: [84, 66, 88, 128] }, 500) },
df: { az: 38, hold: 'd', props: [['bench', 34, 106, 109]], fr: loop('Wide arc down', 1700, { h: [98, 102], t: -90, f: [122, 135], U: [168, 0, 184, 0] }, 'Back up over chest', 1100, { U: [96, 0, 114, 0] }) },
lr: { az: 25, hold: 'd', fr: loop('Lead with your elbows', 1000, { ...UP, U: [8, 20, 5, 40] }, 'Lower slowly', 1700, { U: [88, 14, 80, 24] }) },
clr: { az: 25, props: [['rod1', 97, 50, 97, 142, -48]], side1: [97, 134, -48], fr: loop('Raise to shoulder height', 1000, { ...UP, U: [5, 50, -18, -20], U2: [38, -35, -52, -40] }, 'Lower slowly', 1700, { U: [88, 14, 80, 24] }) },
rf: { az: 38, hold: 'd', fr: loop('Raise out wide', 1000, { h: [82, 84], t: 66, f: [97, 135], U: [4, 0, 2, 0] }, 'Lower slowly', 1700, { U: [84, 0, 76, 0] }) },
ptr: { az: 38, fr: loop('Lift and squeeze', 900, { h: [76, 132], t: 90, L: [-90, -90], ft: -85, U: [90, 0, 90, 0] }, 'Lower', 1200, { t: 87, U: [110, 0, 114, 0] }, 1000) }
};
for (const id in M) {
  const x = X[id] = { ...M[id], ...X[id] };
  const base = x.fr[0][2]; x.fr = x.fr.map(([l, ms, p]) => [l, ms, { ...base, ...p }]);
}

/* ---------- solving a pose ---------- */
// two equal bones from r to t, bending toward pole
function ik3(r, t, l, pole) {
  const d = t.clone().sub(r); let n = d.length() || .01; d.divideScalar(n); n = Math.min(n, 2 * l - .1);
  const p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
  return { mid: r.clone().addScaledVector(d, n / 2).addScaledVector(p, Math.sqrt(Math.max(0, l * l - n * n / 4))), end: r.clone().addScaledVector(d, n), pole: p };
}
const arc = (abd, turn, s) => new Vector3(Math.sin(abd * RAD) * Math.sin(turn * RAD), -Math.cos(abd * RAD), s * Math.sin(abd * RAD) * Math.cos(turn * RAD));
function solve(m, p) {
  const u = d2(180 - p.t), roll = !!m.onSide, f = roll ? new Vector3(0, 0, 1) : new Vector3(u.y, -u.x, 0), r = new Vector3().crossVectors(f, u);
  const hip = V(...p.h), sho = hip.clone().addScaledVector(u, TOR), J = { u, f, r, hip, sho, s: [] };
  J.headDir = d2(180 - (p.hd ?? p.t));
  for (const s of [1, -1]) {
    const o = { side: s }, sep = s < 0, S = o.S = sho.clone().addScaledVector(r, s * SH), H = o.H = hip.clone().addScaledVector(r, s * HP);
    /* leg */
    const L = sep && (p.f2 || p.L2) ? p.L2 : p.L, ft2 = sep && (p.f2 || p.L2) ? p.ft2 ?? 78 : p.ft ?? 78, F = sep && p.f2 ? p.f2 : p.f, th = 78 - ft2, sz = s * (m.sz ?? 7.5);
    const front = roll ? f : new Vector3(1, 0, 0);
    if (L) {
      const a = d2(L[0]), b = d2(L[1]), z = (sz - s * HP) / 2 / LEG; a.z = z; b.z = z; o.K = H.clone().addScaledVector(a, LEG); o.A = o.K.clone().addScaledVector(b, LEG);
      o.kp = new Vector3(-a.y, a.x, 0).normalize(); o.sp = new Vector3(-b.y, b.x, 0).normalize();
    } else {
      const A = V(F[0], F[1], roll ? 0 : sz);
      // a foot that is meant to stand on the floor touches it exactly
      const toeY = F[1] + 10 * Math.cos(ft2 * RAD), t = clamp(th, -90, 90) * RAD;
      if (!roll && toeY > 133.5 && toeY < 147 && th > -30 && th < 95) A.y = th >= 0 ? 8.5 * Math.sin(t) + 5.5 * Math.cos(t) + 1.5 : 4 * Math.sin(-t) + 7 * Math.cos(t);
      if (roll) A.addScaledVector(r, s * 3);
      const d = A.clone().sub(H), pole = roll ? f.clone() : new Vector3(-d.y, d.x, 0).normalize(); if (!roll) pole.z = s * (m.kf ?? .06);
      const q = ik3(H, A, LEG, pole); o.K = q.mid; o.A = q.end; o.kp = o.sp = q.pole;
    }
    o.th = th * RAD; o.toe = s * (m.toe ?? 6) * RAD;
    /* arm */
    const U = sep && p.U2 ? p.U2 : p.U;
    if (roll) { o.E = S.clone().add(new Vector3(0, s > 0 ? -ARM : ARM, 0)); o.W = o.E.clone().add(s > 0 ? new Vector3(-4, 0, ARM - 1) : new Vector3(0, ARM, 0)); o.ep = new Vector3(0, 0, -1); if (s > 0) o.ep.set(0, 0, -1); }
    else if (U) { const a = arc(U[0], U[1], s), b = arc(U[2], U[3], s); o.E = S.clone().addScaledVector(a, ARM); o.W = o.E.clone().addScaledVector(b, ARM); o.ep = a.clone().sub(b); if (o.ep.lengthSq() < .02) o.ep.add(new Vector3(-.3, 0, 0)); }
    else if (p.H) { const q = ik3(S, V(p.H[0], p.H[1], s * p.H[2]), ARM, new Vector3(p.EP[0], -p.EP[1], s * p.EP[2])); o.E = q.mid; o.W = q.end; o.ep = q.pole; }
    else {
      const A = sep && (p.a2 || p.A2) ? p.A2 : p.A; let w, bend; const eb = m.eb ?? -1;
      if (A) { const e = d2(A[0]).multiplyScalar(ARM), g = d2(A[1]).multiplyScalar(ARM); w = sho.clone().add(e).add(g); bend = e.sub(g).multiplyScalar(.5); }
      else { const a = sep && p.a2 ? p.a2 : p.a; w = a ? V(...a) : sho.clone().addScaledVector(f, p.g[0]).addScaledVector(u, p.g[1]); w.z = 0; bend = new Vector3(); }
      const d = w.clone().sub(sho); d.z = 0; const n = Math.min(d.length(), 2 * ARM), h = Math.sqrt(Math.max(1, ARM * ARM - n * n / 4));
      if (!A) bend.set(-d.y, d.x, 0).normalize().multiplyScalar(h * eb);
      else if (bend.length() < 2) bend.add(new Vector3(-d.y, d.x, 0).normalize().multiplyScalar(-2));
      bend.z = s * (m.fl ?? .15) * h;
      w.z = s * (m.gz ?? 13.5);
      const q = ik3(S, w, ARM, bend); o.E = q.mid; o.W = q.end; o.ep = q.pole;
    }
    J.s.push(o);
  }
  return J;
}

/* ---------- the figure ---------- */
const Z = { quad: 1, ham: 2, glute: 3, calf: 4, chest: 5, traps: 6, lats: 7, delt: 8, bi: 9, tri: 10, fore: 11, abs: 12, obl: 13, low: 14 };
const hot = { value: new Float32Array(16) };
const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 });
bodyMat.onBeforeCompile = sh => {
  sh.uniforms.hot = hot;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 zone;uniform float hot[16];varying float vHot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHot=hot[int(zone.x+.5)]*zone.y;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHot;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat hk=smoothstep(.25,.75,vHot);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.05,.02),hk);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.2,.015,.0)*hk;');
};
const SKIN = new THREE.Color('#cdb09e'), CLOTH = new THREE.Color('#38323f'), HAIR = new THREE.Color('#2a2329'), SHOE = new THREE.Color('#f3efec');
// rings: [y, front, back, side]; paint(angle, y) returns [zone, weight, colour]. x is the front of the part.
function loft(rings, paint, N = 28) {
  const R = [], P = [], C = [], G = [], I = [];
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < 4; k++) {
    const a = rings[Math.max(0, i - 1)], b = rings[i], c = rings[i + 1], d = rings[Math.min(rings.length - 1, i + 2)], t = k / 4;
    R.push(b.map((_, j) => j ? Math.max(.05, .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) : mix(b[0], c[0], t)));
  }
  R.push(rings[rings.length - 1]);
  for (const [y, f, b, s] of R) for (let k = 0; k < N; k++) {
    const a = k / N * 2 * Math.PI, c = Math.cos(a), [z = 0, w = 0, col = SKIN] = paint(Math.abs(a > Math.PI ? a - 2 * Math.PI : a) / RAD, y) || [];
    P.push(c * (c > 0 ? f : b), y, Math.sin(a) * s); C.push(col.r, col.g, col.b); G.push(z, w);
  }
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < N; k++) { const a = i * N + k, b = i * N + (k + 1) % N, c = a + N, d = b + N; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('zone', new THREE.Float32BufferAttribute(G, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function blob(rx, ry, rz, pos, zone = 0, col = SKIN, seg = 22) {
  const g = new THREE.SphereGeometry(1, seg, 16); g.scale(rx, ry, rz); g.translate(...pos); const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [col.r, col.g, col.b][i % 3]), 3)); g.setAttribute('zone', new THREE.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => i % 2 ? (zone ? 1 : 0) : zone), 2)); return g;
}
const band = (y, a, b, e = 2) => smooth(a - e, a + e, y) * (1 - smooth(b - e, b + e, y));
const G = {
  thigh: loft([[-6, .1, .1, .1], [-4.5, 4, 4, 4], [0, 6.6, 6.6, 6.2], [7, 7.1, 6.6, 6.4], [16, 6.1, 5.4, 5.3], [23, 4.5, 4.2, 4.2], [28, 4.2, 3.9, 4], [31, 2.9, 2.7, 2.9], [32.2, .1, .1, .1]],
    (a, y) => a < 90 ? [Z.quad, band(y, -8, 25) * (1 - smooth(66, 82, a)), y < 14 ? CLOTH : SKIN] : [Z.ham, band(y, -8, 25) * smooth(98, 114, a), y < 14 ? CLOTH : SKIN]),
  shin: loft([[-4, .1, .1, .1], [-3, 2.7, 2.7, 2.7], [0, 4, 3.8, 3.9], [6, 3.8, 5.3, 4.4], [11, 3.5, 5.4, 4.3], [19, 2.9, 3.5, 3], [25, 2.5, 2.7, 2.4], [28, 2.6, 2.8, 2.5], [30, .1, .1, .1]], (a, y) => [Z.calf, band(y, 1, 19) * smooth(68, 86, a), y > 24.5 ? CLOTH : SKIN]),
  uarm: loft([[-4, .1, .1, .1], [-3, 2.7, 2.7, 2.7], [0, 4.3, 4.3, 3.9], [7, 4.8, 4.6, 3.9], [13, 4.5, 4.1, 3.6], [19, 3, 3.1, 3], [22, 2.8, 3.1, 2.9], [24.4, .1, .1, .1]], (a, y) => a < 90 ? [Z.bi, band(y, 4, 19) * (1 - smooth(68, 84, a))] : [Z.tri, band(y, 3, 19) * smooth(96, 112, a)]),
  fore: loft([[-3, .1, .1, .1], [-2, 2.4, 2.4, 2.4], [0, 3, 3, 3], [5, 3.7, 3.7, 3.6], [12, 2.9, 2.9, 2.9], [18, 1.8, 1.8, 2.1], [20, 1.8, 1.8, 2.1], [21, .1, .1, .1]], (a, y) => [Z.fore, band(y, 1, 14)]),
  torso: loft([[-7, .1, .1, .1], [-6, 4, 4, 6], [-2, 6.2, 6.4, 9.4], [3, 6.3, 6.4, 9.7], [10, 5.7, 5.5, 8.5], [17, 5.7, 5.4, 8.7], [25, 6.8, 6.6, 10.8], [32, 7.2, 7.1, 12.2], [37, 6.1, 6.6, 12.3], [41, 4.4, 5.3, 9.6], [44, 3.5, 4.1, 5.4], [49, 2.9, 3.3, 3.3], [52, .1, .1, .1]], (a, y) => {
    const c = y < 5 ? CLOTH : SKIN;
    if (a < 48) return y < 24.5 ? [Z.abs, band(y, 6, 24, 1) * (1 - smooth(36, 47, a)), c] : [Z.chest, band(y, 25, 36) * .9, c];
    if (a < 104) return y < 21 ? [Z.obl, band(y, 6, 20) * smooth(50, 60, a) * (1 - smooth(92, 103, a)), c] : y < 34 ? [Z.lats, band(y, 21, 34, 1) * smooth(76, 92, a), c] : [0, 0, c];
    return y < 15 ? [Z.low, band(y, 5, 14, 1) * smooth(116, 130, a), c] : y < 30.5 ? [Z.lats, band(y, 15, 31, 1) , c] : [Z.traps, band(y, 30, 45, 1), c];
  }, 44),
  pec: [1, -1].map(s => blob(2.2, 5, 6.6, [5.35, 31.8, s * 4.6], Z.chest)), glute: [1, -1].map(s => blob(5, 5.6, 5, [-3.6, -.6, s * 4.7], Z.glute, CLOTH)),
  delt: blob(4.75, 7.6, 4.35, [0, 3, 0], Z.delt), hand: blob(2.1, 3.3, 2.6, [0, 21, 0]),
  head: blob(6.9, 8.2, 6, [0, 0, 0]), hair: blob(7.1, 7.6, 6.35, [-1.2, 1.6, 0], 0, HAIR), nose: blob(1.3, 1.5, 1.1, [6.9, -.9, 0]), ear: [1, -1].map(s => blob(1.4, 1.9, .8, [-.3, -.6, s * 6], 0, SKIN)),
  heel: blob(6.6, 3.5, 3.2, [2.2, -3.6, 0], 0, SHOE), toe: blob(4.6, 2.2, 3.4, [2.2, .6, 0], 0, SHOE)
};
const scene = new THREE.Scene(), man = new THREE.Group(); scene.add(man);
const mesh = (g, mat = bodyMat, parent = man) => { const o = new THREE.Mesh(g, mat); o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o; };
const B = { trunk: [mesh(G.torso), ...G.pec.map(g => mesh(g)), ...G.glute.map(g => mesh(g))], head: [mesh(G.head), mesh(G.hair), mesh(G.nose), ...G.ear.map(g => mesh(g))], s: [0, 1].map(() => ({ thigh: mesh(G.thigh), shin: mesh(G.shin), uarm: mesh(G.uarm), delt: mesh(G.delt), fore: mesh(G.fore), hand: mesh(G.hand), heel: mesh(G.heel), toe: mesh(G.toe) })) };
// place a part: y along the bone, x toward its front
function put(o, at, y, x) { y = y.clone().normalize(); x = x.clone().addScaledVector(y, -x.dot(y)); if (x.lengthSq() < 1e-6) x.set(y.y, -y.x, .01); x.normalize(); const z = new Vector3().crossVectors(x, y); for (const q of Array.isArray(o) ? o : [o]) { q.matrix.makeBasis(x, y, z).setPosition(at); q.matrixWorldNeedsUpdate = true; } }
function dress(J) {
  put(B.trunk, J.hip, J.u, J.f);
  const hd = J.headDir, hf = J.s[0] && Math.abs(J.f.z) > .5 ? J.f : new Vector3(hd.y, -hd.x, 0);
  put(B.head, J.sho.clone().addScaledVector(J.u, 6).addScaledVector(hd, 9.5).addScaledVector(hf, .8), hd, hf);
  J.s.forEach((o, i) => {
    const b = B.s[i], ua = o.E.clone().sub(o.S), fa = o.W.clone().sub(o.E), back = o.ep;
    put(b.thigh, o.H, o.K.clone().sub(o.H), o.kp); put(b.shin, o.K, o.A.clone().sub(o.K), o.sp);
    put([b.uarm, b.delt], o.S, ua, back.clone().negate()); put([b.fore, b.hand], o.E, fa, back.clone().negate());
    // shoe: the ball of the foot bends so raised heels keep their toes on the ground
    const fr = (t, w) => new Vector3(Math.cos(t) * Math.cos(w), -Math.sin(t), Math.cos(t) * Math.sin(w)), up = (t, w) => new Vector3(Math.sin(t) * Math.cos(w), Math.cos(t), Math.sin(t) * Math.sin(w));
    let x = fr(o.th, o.toe), y = up(o.th, o.toe), ty = y, tx = x;
    if (Math.abs(J.f.z) > .5) { x = tx = J.f; y = ty = o.K.clone().sub(o.A).normalize(); }
    else if (o.th > 0) { const t = o.th * smooth(80, 112, o.th / RAD); tx = fr(t, o.toe); ty = up(t, o.toe); }
    put(b.heel, o.A, y, x); put(b.toe, o.A.clone().addScaledVector(x, 7.6).addScaledVector(y, -5.5), ty, tx);
  });
}

/* ---------- equipment ---------- */
const mat = (c, r = .5, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const STEEL = mat('#a9aab2', .32, .55), IRON = mat('#2f2c35', .55, .1), PLATE = mat('#ffc23d', .5), PAD = mat('#4a4452', .75), FRAME = mat('#8c8893', .5, .3), WOOD = mat('#b99b7a', .8), WALL = mat('#d8d0ca', .95);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 24), cube = new THREE.BoxGeometry(1, 1, 1);
const between = (o, a, b, r) => { const d = b.clone().sub(a), n = d.length() || .01; d.divideScalar(n); const x = Math.abs(d.z) > .9 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1); x.addScaledVector(d, -x.dot(d)).normalize(); const z = new Vector3().crossVectors(x, d); o.matrix.makeBasis(x.multiplyScalar(r), d.multiplyScalar(n), z.multiplyScalar(r)).setPosition(a.clone().add(b).multiplyScalar(.5)); o.matrixWorldNeedsUpdate = true; };
function slab(o, a, b, hw, th) { const d = b.clone().sub(a), n = d.length(); d.normalize(); const z = new Vector3(0, 0, 1), y = new Vector3().crossVectors(z, d); o.matrix.makeBasis(d.multiplyScalar(n), y.multiplyScalar(th), z.multiplyScalar(hw * 2)).setPosition(a.clone().add(b).multiplyScalar(.5)); o.matrixWorldNeedsUpdate = true; }
const off = v => new Vector3(0, 0, v), Zax = off(1);
// Builds the kit for one move once; update(J) moves whatever is being held.
function kit(m) {
  const g = new THREE.Group(), up = [], add = (geo, mt) => mesh(geo, mt, g);
  const rod = (a, b, r, mt = FRAME) => { const o = add(cyl, mt); between(o, a, b, r); return o; };
  for (const [k, a, b, c, d, e] of m.props || []) {
    if (k === 'bench') { slab(add(cube, PAD), V(a, c + 2), V(b, c + 2), 8, 5); for (const x of [a + 8, b - 8]) { rod(V(x, c + 4), V(x, 141), 1.4); rod(V(x, 141, -9), V(x, 141, 9), 1.4); } }
    else if (k === 'pad') slab(add(cube, PAD), V(a, b), V(c, d), 8, 4.5);
    else if (k === 'rail') rod(V(a, b), V(c, d), 1.5);
    else if (k === 'rod') for (const s of [1, -1]) rod(V(a, b, s * e), V(c, d, s * e), 1.5);
    else if (k === 'rod1') rod(V(a, b, e), V(c, d, e), 1.5);
    else if (k === 'box') slab(add(cube, WOOD), V(a, b + d / 2), V(a + c, b + d / 2), 17, d);
    else if (k === 'ring') { const o = add(new THREE.TorusGeometry(c, 1.6, 10, 36), IRON); o.matrix.setPosition(V(a, b)); }
    else if (k === 'wall') { slab(add(cube, WALL), V(a - (a < 100 ? 3 : -3), 142), V(a - (a < 100 ? 3 : -3), 8), 32, 4); }
    else if (k === 'grip') { rod(V(a, b, -34), V(a, b, 34), 1.3, STEEL); for (const s of [1, -1]) rod(V(a, b, s * 34), V(a, 142, s * 34), 1.6); }
  }
  const w = (J, i) => J.s[i].W, aim = (J, i) => J.s[i].W.clone().sub(J.s[i].E).normalize(), grip = (J, i) => w(J, i).clone().addScaledVector(aim(J, i), -.6);
  const mids = J => grip(J, 0).add(grip(J, 1)).multiplyScalar(.5);
  const bell = (get, r = 4.2, l = 6.5) => { const bar = add(cyl, STEEL), a = add(cyl, PLATE), b = add(cyl, PLATE); up.push(J => { const [c, x] = get(J); between(bar, c.clone().addScaledVector(x, -l), c.clone().addScaledVector(x, l), 1); between(a, c.clone().addScaledVector(x, l - 2.4), c.clone().addScaledVector(x, l + 2), r); between(b, c.clone().addScaledVector(x, -l - 2), c.clone().addScaledVector(x, -l + 2.4), r); }); };
  const long = (half, plates) => { const bar = add(cyl, STEEL), ps = plates.flatMap(([z, r, t, mt]) => [1, -1].map(s => [add(cyl, mt), s * z, r, t])); up.push(J => { const c = mids(J); c.z = 0; between(bar, c.clone().add(off(-half)), c.clone().add(off(half)), 1.1); for (const [o, z, r, t] of ps) between(o, c.clone().add(off(z - t)), c.clone().add(off(z + t)), r); }); };
  const h = m.hold;
  if (h === 'bb') long(45, [[37, 14, 1.4, PLATE], [40.4, 11, 1.2, IRON]]);
  else if (h === 'bs') long(29, [[24, 8.5, 1.4, PLATE]]);
  else if (h === 'fbar') long(34, []);
  else if (h === 'wheel') { long(12, []); const o = add(cyl, PLATE); up.push(J => { const c = mids(J); c.z = 0; between(o, c.clone().add(off(-2.5)), c.clone().add(off(2.5)), 8.5); }); }
  else if (h === 'd' || h === 'dc' || h === 'dn') for (const i of h === 'dn' ? [0] : [0, 1]) bell(J => { const a = aim(J, i); let x; if (h === 'dc') x = Zax.clone().addScaledVector(a, -a.z); else { x = new Vector3().crossVectors(a, Zax); if (x.length() < .08) x = new Vector3(1, 0, 0); } return [grip(J, i), x.normalize()]; });
  else if (h === 'v1') bell(J => { const c = mids(J), x = m.fr[0][2].g ? new Vector3(0, 1, 0) : aim(J, 0).add(aim(J, 1)).normalize(); return [m.fr[0][2].g ? c : c.addScaledVector(x, 5), x]; }, 5, 7);
  else if (h === 'post') for (const i of [0, 1]) { const o = rod(V(0, 0), V(0, 1), 1.4, STEEL), arm = rod(V(0, 0), V(0, 1), 1.4); up.push(J => { const c = grip(J, i); between(o, c.clone().add(new Vector3(0, -7, 0)), c.clone().add(new Vector3(0, 7, 0)), 1.4); between(arm, c.clone().add(new Vector3(0, 7, 0)), V(78, 30, (i ? -1 : 1) * 9), 1.4); }); }
  else if (h === 'rope') for (const i of [0, 1]) { const o = add(cyl, IRON); up.push(J => { const c = grip(J, i); between(o, c.clone().add(new Vector3(0, -4, 0)), c.clone().add(new Vector3(0, 6, 0)), 1.2); }); }
  else if (h === 'bag') { const o = add(cube, PLATE), s = add(cyl, IRON); up.push(J => { const c = mids(J); between(s, c, c.clone().add(new Vector3(0, -7, 0)), 1.2); slab(o, c.clone().add(new Vector3(-6, -18, 0)), c.clone().add(new Vector3(6, -18, 0)), 9, 24); }); }
  const wire = (from, to) => { const o = add(cyl, IRON); up.push(J => between(o, from, to(J), .45)); };
  if (m.cable) { wire(V(...m.cable), J => { const c = mids(J); return c; }); if (!h && m.gz) { const o = add(cyl, STEEL); up.push(J => between(o, grip(J, 0), grip(J, 1), 1.1)); } }
  if (m.side) for (const i of [0, 1]) wire(V(m.side[0], m.side[1], (i ? -1 : 1) * m.side[2]), J => grip(J, i));
  if (m.side1) wire(V(...m.side1), J => grip(J, 0));
  const ank = J => J.s[0].A.clone().add(J.s[1].A).multiplyScalar(.5);
  if (m.roll === 'front' || m.roll === 'back') { const o = add(cyl, PAD), arm = rod(V(0, 0), V(0, 1), 1.3); up.push(J => { const k = J.s[0], sh = k.A.clone().sub(k.K).normalize(), c = ank(J).addScaledVector(k.sp, m.roll === 'front' ? 6 : -6).addScaledVector(sh, -2), kn = J.s[0].K.clone(); c.z = 0; between(o, c.clone().add(off(-14)), c.clone().add(off(14)), 3.4); kn.z = 16; c.z = 16; between(arm, kn, c, 1.3); }); }
  if (m.sole) { const o = add(cube, IRON); up.push(J => { const t = J.s[0].th, x = new Vector3(Math.cos(t), -Math.sin(t), 0), y = new Vector3(Math.sin(t), Math.cos(t), 0), c = ank(J).addScaledVector(y, -8.5); slab(o, c.clone().addScaledVector(x, -9), c.clone().addScaledVector(x, 18), 19, 2.5); }); }
  if (m.seat) { const o = add(cube, PAD); up.push(J => slab(o, J.hip.clone().add(new Vector3(-8, -9, 0)), J.hip.clone().add(new Vector3(8, -9, 0)), 8, 4)); }
  if (m.slider) for (const i of [0, 1]) { const o = add(cube, PLATE); up.push(J => { const c = J.s[i].A.clone(); c.y = .6; slab(o, c.clone().add(new Vector3(-6, 0, 0)), c.clone().add(new Vector3(6, 0, 0)), 5, 1.2); }); }
  if (m.ankleDb) bell(J => { const x = J.s[0].A.clone().sub(J.s[0].K).normalize(); return [ank(J).addScaledVector(x, 4), x]; }, 4.2, 6);
  if (m.knee) { const o = add(cyl, PAD); up.push(J => { const c = J.s[0].K.clone().add(new Vector3(-5, 8, 0)); between(o, c.clone().setZ(-15), c.clone().setZ(15), 3.6); }); }
  if (m === X.bike) { const o = add(cyl, STEEL), q = add(cyl, STEEL); up.push(J => { const c = V(96, 119); between(o, c.clone().setZ(4), J.s[0].A.clone().setZ(4).add(new Vector3(3, -7, 0)), 1); between(q, c.clone().setZ(-4), J.s[1].A.clone().setZ(-4).add(new Vector3(3, -7, 0)), 1); }); rod(V(132, 68, -13), V(132, 68, 13), 1.4, STEEL); }
  g.visible = false; scene.add(g); return { g, update: J => up.forEach(f => f(J)) };
}

/* ---------- light, camera, drawing ---------- */
let renderer; const SIZE = 1024;
scene.add(new THREE.HemisphereLight('#ffffff', '#b9a79c', 1.7));
const sun = new THREE.DirectionalLight('#fff3e6', 2.3), rim = new THREE.DirectionalLight('#dfe6ff', .9); scene.add(sun, sun.target, rim, rim.target);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 520 }); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .6;
const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 40), new THREE.ShadowMaterial({ opacity: .28 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.05; floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(26, 1, 10, 2000), TAN = Math.tan(13 * RAD);
const kits = {}, clouds = {};
const getKit = id => kits[id] || (kits[id] = kit(X[id]));
// every point the move reaches, used to frame it from any angle
function cloud(id) {
  if (clouds[id]) return clouds[id]; const m = X[id], T = total(m), P = [];
  for (let i = 0; i < 16; i++) { const J = solve(m, poseAt(m, T * i / 16)[0]); P.push(J.sho.clone().addScaledVector(J.u, 6).addScaledVector(J.headDir, 18)); for (const o of J.s) P.push(o.S, o.E, o.W, o.K, o.A, o.H); if (m.hold === 'bb') { const c = J.s[0].W; for (const z of [-41, 41]) for (const y of [-13, 13]) P.push(new Vector3(c.x, Math.max(0, c.y + y), z)); } }
  for (const [k, a, b, c] of m.props || []) if (k === 'ring') P.push(V(a - c, b), V(a + c, b), V(a, b - c)); else if (k === 'grip') P.push(V(a, b, -30), V(a, b, 30));
  P.push(new Vector3(P[0].x, 0, 0)); return clouds[id] = P;
}
function frameUp(id, az, el, asp) {
  const a = az * RAD, e = el * RAD, dir = new Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), rt = new Vector3(Math.sin(a), 0, -Math.cos(a)), upv = new Vector3().crossVectors(dir, rt);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const P = cloud(id).map(p => { const q = [p.dot(rt), p.dot(upv), p.dot(dir)]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); return q; });
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let D = 0; for (const [x, y, z] of P) D = Math.max(D, z + (Math.abs(x - cx) + 7) / (TAN * asp), z + (Math.abs(y - cy) + 7) / TAN);
  const at = rt.clone().multiplyScalar(cx).addScaledVector(upv, cy); D = Math.max(D, 235);
  cam.aspect = asp; cam.position.copy(at).addScaledVector(dir, D); cam.up.set(0, 1, 0); cam.lookAt(at); cam.updateProjectionMatrix();
  // light travels with the camera so the working side is never dark
  const L = new Vector3(Math.cos(a - .7), 1.35, Math.sin(a - .7)).normalize(); sun.target.position.set(at.x, 30, at.z); sun.position.copy(sun.target.position).addScaledVector(L, 260); rim.target.position.copy(sun.target.position); rim.position.copy(rim.target.position).add(new Vector3(-Math.cos(a - .5), .7, -Math.sin(a - .5)).multiplyScalar(200));
}
function zones(txt) {
  const s = (txt || '').toLowerCase(), h = hot.value.fill(0), on = (re, ...k) => { if (re.test(s)) for (const q of k) h[Z[q]] = 1; };
  on(/quad/, 'quad'); on(/hamstring/, 'ham'); on(/glute/, 'glute'); on(/calves/, 'calf'); on(/chest/, 'chest'); on(/upper back|mid back/, 'traps'); on(/lats|mid back/, 'lats'); on(/(^|, )back/, 'lats', 'traps'); on(/shoulder/, 'delt'); on(/biceps/, 'bi'); on(/triceps/, 'tri'); on(/forearm/, 'fore'); on(/abs|core/, 'abs'); on(/obliq/, 'obl', 'abs'); on(/lungs/, 'quad', 'glute'); on(/whole back of the body/, 'ham', 'glute', 'low', 'lats', 'traps');
}
function draw(cv, id, muscles, t, az, el = 10) {
  const w = Math.min(cv.width, SIZE), h = Math.min(cv.height, SIZE), m = X[id], [p, label] = poseAt(m, t), J = solve(m, p), k = getKit(id);
  dress(J); k.update(J); for (const q in kits) kits[q].g.visible = q === id;
  zones(muscles); frameUp(id, az, el, w / h);
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true); renderer.render(scene, cam);
  const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(renderer.domElement, 0, SIZE - h, w, h, 0, 0, cv.width, cv.height);
  return label;
}

/* ---------- same interface as moves.js ---------- */
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
const live = new Set(); let raf = 0, last = 0;
const seen = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.target._mv) e.target._mv.visible = e.isIntersecting; })) : null;
function paint(pl) { const l = draw(pl.cv, pl.id, pl.muscles, pl.t, pl.az, pl.el3); if (pl.onLabel && l !== pl.label) { pl.label = l; pl.onLabel(l); } pl.dirty = false; }
function tick(now) {
  const dt = Math.min(80, now - last); last = now; raf = 0; const list = [];
  for (const pl of live) { if (!pl.el.isConnected) { live.delete(pl); if (seen) seen.unobserve(pl.el); } else list.push(pl); }
  const sheet = document.querySelector('#sheet .sheet');
  for (const pl of list) {
    if (!pl.visible || sheet && !sheet.contains(pl.el)) continue; // nothing moves behind an open sheet
    if (!pl.paused) { pl.t = (pl.t + dt * pl.speed) % pl.total; pl.wait -= dt; if (!pl.small || pl.wait <= 0) { pl.dirty = true; pl.wait = 60; } } // small previews run at about 15 fps to save battery
    if (pl.dirty) paint(pl);
  }
  if (live.size) raf = requestAnimationFrame(tick);
}
function play(el, id, muscles, opt = {}) {
  const m = X[id]; if (!m) return null;
  const small = el.clientWidth < 140, cv = document.createElement('canvas'), W = el.clientWidth || 300, H = small ? el.clientHeight || W : Math.round(Math.min(W * .98, innerHeight * .44)); cv.className = 'mv3'; cv.width = Math.round((small ? W - 6 : W) * dpr()); cv.height = Math.round((small ? H - 6 : H) * dpr()); cv.style.aspectRatio = cv.width + '/' + cv.height; el.replaceChildren(cv);
  const pl = { el, cv, id, muscles, small, t: 0, total: total(m), speed: 1, az: m.az ?? 55, el3: 10, visible: true, wait: 0, dirty: true, paused: matchMedia('(prefers-reduced-motion: reduce)').matches, onLabel: opt.onLabel };
  if (pl.paused) pl.t = keyTime(m); el._mv = pl;
  if (!small) { // drag sideways to turn the figure
    let x = null; cv.style.touchAction = 'pan-y'; cv.style.cursor = 'grab';
    cv.addEventListener('pointerdown', e => { x = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
    cv.addEventListener('pointermove', e => { if (x == null) return; pl.az += (e.clientX - x) * .7; x = e.clientX; pl.dirty = true; });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { x = null; });
  }
  pl.turn = d => { pl.az += d; pl.dirty = true; };
  paint(pl); live.add(pl); if (seen) seen.observe(el); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  return pl;
}
// Stills are placeholders filled in a few per frame, then remembered.
const shots = {}, todo = []; let busy = false;
const still = (id, muscles) => X[id] ? `<canvas class="mv3" width="264" height="232" data-still="${id}" data-m="${String(muscles).replace(/"/g, '')}"></canvas>` : '';
function fill() {
  busy = false; const t0 = performance.now();
  while (todo.length && performance.now() - t0 < 12) { const c = todo.shift(); if (!c.isConnected) { delete c.dataset.ok; continue; } const id = c.dataset.still; if (!shots[id]) { const s = shots[id] = document.createElement('canvas'); s.width = c.width; s.height = c.height; draw(s, id, c.dataset.m, keyTime(X[id]), X[id].az ?? 55); } c.getContext('2d').drawImage(shots[id], 0, 0); }
  if (todo.length) { busy = true; requestAnimationFrame(fill); }
}
function hydrate() { document.querySelectorAll('canvas[data-still]:not([data-ok])').forEach(c => { c.dataset.ok = 1; todo.push(c); }); if (todo.length && !busy) { busy = true; requestAnimationFrame(fill); } }
try {
  const glc = document.createElement('canvas'); renderer = new THREE.WebGLRenderer({ canvas: glc, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1); renderer.setSize(SIZE, SIZE, false); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const flat = { still: MV.still, play: MV.play };
  Object.assign(MV, { still, play, is3d: true, shot: draw, X });
  new MutationObserver(hydrate).observe(document.body, { childList: true, subtree: true });
  // if the phone drops the graphics context, go back to the flat drawings
  glc.addEventListener('webglcontextlost', () => { live.clear(); Object.assign(MV, flat, { is3d: false }); dispatchEvent(new Event('moves3d')); });
  dispatchEvent(new Event('moves3d'));
} catch (e) { console.info('3D coach is not available here, using flat drawings'); }
