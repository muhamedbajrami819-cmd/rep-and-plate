/* Rep & Plate exercise animations.
   Each move is a short list of poses for a jointed figure. Limb lengths never change: hands and feet
   are placed with two-bone IK, so a planted foot stays planted and a gripped bar stays gripped.

   Side view faces right. Units are SVG user units, the floor is y=142, a standing ankle is y=135.
   Pose keys (side):  h hip [x,y] · t torso lean in degrees (0 upright, 90 face down, -90 face up) · hd head direction
     a / a2  hand target [x,y] (near / far)      A / A2  arm angles [upper, fore, scale, scale] (0 down, 90 forward, 180 up)
     g       hand relative to the shoulder, in the torso's own frame [forward, up]
     f / f2  ankle target       L / L2  leg angles      ft / ft2  foot angle
   Pose keys (front): h hip centre · ts torso scale · hy head offset · a hand [out from centre, y] · A arm angles
     E,W elbow and hand points · k knee, f ankle (both [out from centre, y])
   A frame is [caption while moving to the next frame, milliseconds, pose]; poses inherit from the first one. */
(() => {
const TOR = 38, ARM = 22, LEG = 28, RAD = Math.PI / 180;
const dir = a => [Math.sin(a * RAD), Math.cos(a * RAD)];
const step = (p, a, l) => { const d = dir(a); return [p[0] + d[0] * l, p[1] + d[1] * l]; };

function ik(r, t, l, s) {
  let dx = t[0] - r[0], dy = t[1] - r[1], d = Math.hypot(dx, dy) || .01;
  dx /= d; dy /= d; d = Math.min(d, 2 * l - .05);
  const h = Math.sqrt(Math.max(0, l * l - d * d / 4));
  return [[r[0] + dx * d / 2 + dy * h * s, r[1] + dy * d / 2 - dx * h * s], [r[0] + dx * d, r[1] + dy * d]];
}

/* ---------- pose helpers ---------- */
// Body in one straight line from the ankles to the shoulders. face: 1 face down (head right), -1 face up (head left).
const line = (ax, ay, sy, face = 1) => {
  const n = 2 * LEG - .1 + TOR, dy = ay - sy, dx = Math.sqrt(n * n - dy * dy) * face, k = (2 * LEG - .1) / n;
  return { f: [ax, ay], h: [ax + dx * k, ay - dy * k], t: Math.atan2(dx, dy) / RAD };
};
// Upper back resting at [sx,sy], hips at height hy.
const bridge = (sx, sy, hy) => { const dy = sy - hy, dx = Math.sqrt(TOR * TOR - dy * dy); return { h: [sx + dx, hy], t: Math.atan2(-dx, -dy) / RAD, hd: -90 }; };
const kneel = (kx, th) => ({ h: [kx + 28 * Math.sin(th * RAD), 136 - 28 * Math.cos(th * RAD)], t: th });

const STAND = { h: [95, 81], t: 2, f: [97, 135] };
const BENCH = [['bench', 34, 106, 109]];
const LIE = { h: [98, 102], t: -90, f: [122, 135] };
const FS = { h: [100, 81], k: [10, 108], f: [12, 135] };             // front, standing
const FSIT = { h: [100, 106], k: [15, 110], f: [15, 135] };          // front, seated
const HEADON = { h: [100, 104], ts: .1, hy: -3, k: null };           // seen from the head end, lying down
const pushup = (ax, ay, hx, low = 127, top = 96) => [{ ...line(ax, ay, top), a: [hx, 138], ft: 12 }, { ...line(ax, ay, low), a: [hx, 138] }];
const PU = pushup(35, 131, 124), FE = pushup(35, 102, 126), DM = pushup(35, 131, 117);
const two = (l1, m1, p1, l2, m2, p2, hold = 350) => [[l1, m1, p1], ['', hold, p2], [l2, m2, p2], ['', 250, p1]];

const pedal = Array.from({ length: 8 }, (_, i) => { const a = i * 45 * RAD, c = Math.cos(a) * 11, s = Math.sin(a) * 11;
  return [i < 4 ? 'Hard: 20 seconds' : 'Easy: 40 seconds', 95, { h: [84, 72], t: 38, a: [130, 68], f: [96 + c, 113 + s], f2: [96 - c, 113 - s] }]; });

/* ---------- the moves ---------- */
const M = {
bsq: { hold: 'bb', eb: 1, fr: two('Sit down', 1500, { ...STAND, g: [-4, 1] }, 'Drive up', 1000, { h: [75, 109], t: 35 }) },
fsq: { hold: 'bb', fr: two('Sit straight down', 1500, { ...STAND, g: [6, 5] }, 'Stand tall', 1000, { h: [80, 111], t: 20 }) },
gsq: { hold: 'v1', fr: two('Sit down tall', 1500, { ...STAND, g: [12, -7] }, 'Drive up', 1000, { h: [78, 111], t: 24 }) },
hgs: { hold: 'v1', props: [['box', 84, 136, 14, 6]], fr: two('Knees forward', 1500, { h: [94, 76], t: 2, f: [94, 130], ft: 60, g: [12, -7] }, 'Drive up', 1000, { h: [81, 108], t: 14 }) },
tsq: { fr: [['3 seconds down', 3000, { ...STAND, A: [4, 10] }], ['Pause', 1000, { h: [75, 110], t: 34, A: [84, 86] }], ['Up fast', 600, { h: [75, 110], t: 34, A: [84, 86] }], ['', 300, {}]] },
lp: { sole: 1, props: [['pad', 65, 129, 32, 101], ['pad', 66, 129, 84, 129], ['rail', 78, 138, 160, 56]], fr: two('Lower the sled', 1500, { h: [70, 118], t: -50, f: [107, 81], ft: 225, a: [82, 122] }, 'Press', 1000, { f: [90, 98] }) },
bss: { hold: 'd', props: [['bench', 34, 66, 115]], fr: two('Back knee down', 1400, { h: [92, 84], t: 6, f: [108, 135], f2: [58, 107], ft2: -82, A: [0, 2] }, 'Push through the heel', 1000, { h: [84, 107], t: 14 }) },
ssq: { props: [['box', 64, 137, 28, 5]], fr: two('Lower on one leg', 1700, { h: [95, 81], t: 4, f: [100, 135], f2: [74, 112], ft2: -40, A: [30, 34] }, 'Stand back up', 1100, { h: [82, 110], t: 38, f2: [56, 119], A: [84, 86] }) },
rdl: { hold: 'bb', fr: two('Hips back', 1700, { ...STAND, a: [103, 85] }, 'Stand and squeeze', 1000, { h: [78, 85], t: 72, a: [108, 113] }) },
drdl: { hold: 'd', fr: two('Hips back', 1700, { ...STAND, a: [102, 85] }, 'Stand and squeeze', 1000, { h: [78, 85], t: 72, a: [107, 113] }) },
dl: { hold: 'bb', fr: two('Push the floor away', 1100, { h: [72, 104], t: 60, f: [97, 135], a: [104, 128] }, 'Lower with control', 1400, { h: [95, 81], t: 0, a: [103, 85] }, 500) },
ht: { hold: 'bb', props: [['box', 28, 112, 34, 30]], fr: two('Drive hips up', 900, { ...bridge(57, 106, 126), f: [126, 135], a: [90, 115] }, 'Lower', 1400, { ...bridge(57, 106, 106), a: [94, 95] }, 1000) },
slrdl: { hold: 'd', fr: two('Hinge, leg long', 1700, { ...STAND, L2: [-6, -12], A: [0, 2] }, 'Return tall', 1200, { h: [88, 82], t: 78, L2: [-80, -82], ft2: 10 }) },
gb: { fr: two('Drive through the heel', 900, { ...bridge(50, 134, 133), f: [120, 135], L2: [128, 126], ft2: 210, A: [88, 90] }, 'Lower', 1300, { ...bridge(50, 134, 115), L2: [118, 116] }, 900) },
bp: { hold: 'bb', props: BENCH, fr: two('Lower to mid-chest', 1500, { ...LIE, a: [61, 59] }, 'Press up', 900, { a: [70, 90] }) },
dbp: { hold: 'dc', props: BENCH, fr: two('Lower', 1500, { ...LIE, a: [61, 59] }, 'Press up', 900, { a: [72, 92] }) },
idp: { hold: 'dc', props: [['pad', 100, 121, 52, 93], ['pad', 98, 122, 116, 122], ['rail', 78, 110, 78, 142]], fr: two('Lower to upper chest', 1500, { h: [96, 112], t: -59, f: [124, 135], a: [66, 50] }, 'Press up', 900, { a: [78, 82] }) },
pu: { fr: two('Lower', 1400, PU[0], 'Press the floor away', 900, PU[1], 150) },
spu: { fr: two('4 seconds down', 4000, PU[0], 'Press up', 900, PU[1], 1000) },
fepu: { props: [['box', 18, 113, 30, 29]], fr: two('Lower', 1400, FE[0], 'Press up', 900, FE[1], 150) },
dmp: { fr: two('Elbows close', 1400, DM[0], 'Press up', 900, DM[1], 150) },
dip: { props: [['rail', 100, 95, 100, 142], ['pad', 92, 95, 110, 95]], fr: two('Lower', 1500, { h: [92, 87], t: 12, a: [100, 92], L: [18, -80] }, 'Press up', 1000, { h: [91, 104], t: 28, L: [18, -92] }) },
ohp: { hold: 'bb', fr: two('Press overhead', 1000, { h: [95, 81], t: 0, f: [97, 135], a: [105, 40] }, 'Lower to shoulders', 1400, { a: [97, 0] }) },
ppu: { fr: two('Head toward the floor', 1500, { h: [85, 79], t: 120, f: [62, 130], ft: 40, a: [132, 138] }, 'Press back up', 1000, { h: [85, 89], t: 135 }) },
eppu: { props: [['box', 34, 110, 32, 32]], fr: two('Head toward the floor', 1500, { h: [90, 62], t: 150, f: [56, 100], ft: 40, a: [118, 138] }, 'Press back up', 1000, { h: [90, 80], t: 155 }) },
bor: { hold: 'bb', fr: two('Pull to your belly', 900, { h: [80, 84], t: 50, f: [97, 135], a: [110, 102] }, 'Lower slowly', 1400, { a: [101, 82] }) },
oar: { hold: 'dn', props: [['bench', 52, 146, 114]], fr: two('Pull to your hip', 900, { h: [84, 80], t: 78, f: [80, 135], L2: [4, -86], ft2: -90, a: [121, 115], a2: [126, 111] }, 'Lower slowly', 1400, { a: [102, 82] }) },
cr: { sole: 1, props: [['bench', 56, 104, 125], ['rail', 182, 60, 182, 142]], cable: [182, 92], fr: two('Pull to your stomach', 1000, { h: [80, 118], t: 14, f: [132, 121], ft: 172, a: [130, 92] }, 'Reach forward', 1400, { t: -5, a: [94, 98] }, 500) },
csr: { hold: 'd', props: [['pad', 80, 114, 116, 84], ['rail', 98, 100, 98, 142]], fr: two('Drive elbows back', 900, { h: [78, 100], t: 50, f: [54, 132], ft: 60, a: [109, 119] }, 'Lower slowly', 1500, { a: [96, 95] }, 500) },
ir: { props: [['rail', 96, 85, 96, 142], ['grip', 96, 85]], fr: two('Pull chest to the bar', 1000, { ...line(170, 133, 122, -1), ft: 172, a: [96, 85] }, 'Lower slowly', 1500, { ...line(170, 133, 98, -1) }) },
tr: { props: [['wall', 150], ['pad', 148, 74, 148, 82]], cable: [148, 78], fr: two('Row yourself in', 1000, { h: [103, 87], t: -30, f: [130, 135], a: [122, 73] }, 'Lean back slowly', 1500, { h: [118, 81], t: -12, a: [126, 62] }) },
chu: { props: [['grip', 104, 14]], fr: two('Chest to the bar', 1100, { h: [97, 95], t: 0, L: [10, -75], a: [104, 14] }, 'All the way down', 1600, { h: [100, 65], t: -9 }) },
cn: { props: [['grip', 104, 14]], fr: [['Lower for 5 seconds', 5000, { h: [100, 65], t: -9, L: [10, -75], a: [104, 14] }], ['', 300, { h: [97, 95], t: 0 }], ['Jump back up', 500, { h: [97, 95], t: 0 }], ['', 400, {}]] },
dpo: { hold: 'v1', props: BENCH, fr: two('Lower behind your head', 1700, { ...LIE, A: [174, 186] }, 'Pull back over', 1100, { A: [240, 258] }) },
rrw: { hold: 'd', fr: [['Row one side', 800, { ...line(35, 131, 98), ft: 12, a: [122, 135], a2: [127, 134] }], ['Lower', 900, { a: [102, 103] }], ['Row the other side', 800, {}], ['Lower', 900, { a2: [104, 103] }]] },
wl: { hold: 'd', fr: [['Long step, drop down', 1100, { h: [95, 81], t: 2, f: [97, 135], f2: [97, 135], ft2: 78, A: [0, 2] }], ['Drive forward', 900, { h: [95, 107], t: 5, f: [118, 135], f2: [72, 129], ft2: 40 }], ['Other leg', 1100, {}], ['Drive forward', 900, { h: [95, 107], t: 5, f: [72, 129], ft: 40, f2: [118, 135] }]] },
rl: { hold: 'd', fr: two('Step back and drop', 1300, { h: [108, 81], t: 2, f: [110, 135], f2: [110, 135], ft2: 78, A: [0, 2] }, 'Push through the front heel', 1000, { h: [88, 107], t: 8, f2: [65, 129], ft2: 40 }) },
su: { hold: 'd', props: [['box', 104, 119, 46, 23]], fr: two('Stand up on the box', 1100, { h: [88, 83], t: 16, f: [120, 112], f2: [84, 135], ft2: 78, A: [0, 2] }, 'Step down slowly', 1400, { h: [118, 58], t: 2, f2: [121, 112] }) },
le: { roll: 'front', props: [['pad', 72, 101, 104, 101], ['pad', 70, 98, 64, 56], ['rail', 88, 101, 88, 142]], fr: two('Straighten', 900, { h: [80, 92], t: -8, L: [90, 0], ft: 95, a: [86, 98] }, 'Lower slowly', 1700, { L: [90, 82], ft: 165 }, 1000) },
slc: { roll: 'back', props: [['pad', 72, 101, 100, 101], ['pad', 70, 98, 66, 56], ['rail', 86, 101, 86, 142]], fr: two('Curl all the way', 1000, { h: [80, 92], t: 4, L: [90, 80], ft: 165, a: [92, 90] }, 'Control the way back', 1700, { L: [90, -18], ft: 75 }, 500) },
llc: { roll: 'back', props: [['bench', 62, 140, 105]], fr: two('Curl up', 1000, { h: [88, 98], t: 90, L: [-90, -90], ft: -20, a: [136, 116] }, '3 seconds down', 3000, { L: [-90, -192], ft: -110 }) },
dlc: { ankleDb: 1, props: [['bench', 62, 140, 105]], fr: two('Curl up slowly', 1300, { h: [88, 98], t: 90, L: [-90, -92], ft: -60, a: [136, 116] }, 'Lower slowly', 1800, { L: [-90, -172], ft: -160 }) },
sllc: { slider: 1, fr: two('Slide heels in', 1100, { ...bridge(48, 134, 121), f: [138, 133], ft: 168, A: [88, 90] }, 'Slide out slowly', 1800, { ...bridge(48, 134, 113), f: [108, 133] }) },
nc: { props: [['box', 40, 126, 14, 16]], fr: [['Lower slowly', 1700, { ...kneel(80, 3), f: [52, 135], ft: -60, A: [15, 125] }], ['Keep fighting it', 1700, { ...kneel(80, 34), A: [30, 95] }], ['Push back up', 700, { ...kneel(80, 66), A: [25, 40] }], ['', 700, { ...kneel(80, 34), A: [20, 95] }]] },
sis: { props: [['rail', 126, 20, 126, 142]], fr: two('Knees travel forward', 1700, { h: [102, 81], t: 0, f: [102, 135], a: [126, 66] }, 'Rise back up', 1100, { h: [98, 103], t: -20, f: [100, 127], ft: 30 }) },
ws: { props: [['wall', 66]], still: 1, fr: [['Slide down', 1200, { h: [76, 88], t: 0, f: [104, 135], A: [8, 30] }], ['Hold: thighs parallel', 3500, { h: [76, 107], A: [20, 60] }], ['Stand', 900, { h: [76, 107], A: [20, 60] }]] },
plr: { fr: two('Lift arms in a Y', 900, { h: [76, 132], t: 90, L: [-90, -90], ft: -85, A: [88, 88] }, 'Lower', 1200, { t: 86, A: [114, 116], hd: 82 }, 1000) },
fp: { eb: 1, props: [['rail', 182, 10, 182, 142]], cable: [182, 30], fr: two('Pull to your forehead', 900, { h: [80, 81], t: -2, f: [83, 135], a: [121, 38] }, 'Reach forward', 1400, { a: [98, 28] }, 600) },
ezc: { hold: 'bs', fr: two('Curl up', 900, { ...STAND, A: [-2, 10] }, 'Lower for 2 seconds', 2000, { A: [4, 146] }) },
hc: { hold: 'd', fr: two('Curl up', 900, { ...STAND, A: [-2, 8] }, 'Lower slowly', 1800, { A: [4, 142] }) },
bpc: { hold: 'bag', fr: two('Curl up', 1000, { ...STAND, A: [-2, 12] }, 'Lower slowly', 1800, { A: [6, 128] }) },
idc: { hold: 'd', props: [['pad', 94, 121, 66, 78], ['pad', 94, 121, 114, 121], ['rail', 80, 100, 80, 142]], fr: two('Curl, elbows still', 1000, { h: [97, 111], t: -34, f: [126, 135], A: [0, 4] }, 'Lower slowly', 1800, { A: [2, 140] }) },
rpd: { props: [['rail', 132, -14, 132, 142]], cable: [122, -14], hold: 'rope', fr: two('Push down, spread', 900, { h: [88, 81], t: 10, f: [92, 135], A: [2, 112] }, 'Let it rise', 1500, { A: [0, 8] }, 500) },
ohe: { hold: 'v1', fr: two('Lower behind your head', 1600, { ...STAND, A: [178, 184] }, 'Extend', 1000, { A: [184, 300] }) },
sk: { hold: 'bs', props: BENCH, fr: two('Lower to your forehead', 1600, { ...LIE, A: [184, 180] }, 'Extend', 1000, { A: [188, 278] }) },
bdp: { props: [['box', 38, 111, 38, 31]], fr: two('Lower to 90 degrees', 1500, { h: [83, 104], t: -3, f: [128, 135], a: [71, 108] }, 'Press up', 1000, { h: [87, 126] }) },
scr: { hold: 'd', fr: two('Rise high', 900, { h: [95, 80], t: 0, f: [96, 135], A: [0, 2] }, 'Lower slowly', 1500, { h: [99, 73], f: [100, 128], ft: 32 }, 700) },
slcr: { props: [['box', 100, 129, 44, 13], ['rail', 134, 20, 134, 129]], fr: two('Rise high', 1000, { h: [95, 75], t: 0, f: [95, 129], ft: 108, L2: [14, -62], a: [134, 56] }, 'Stretch at the bottom', 1700, { h: [98, 63], f: [99, 118], ft: 35 }, 700) },
secr: { knee: 1, props: [['bench', 58, 92, 114], ['box', 108, 132, 30, 10]], fr: two('Squeeze up', 900, { h: [78, 107], t: 4, f: [105, 134], ft: 104, a: [102, 94] }, 'Lower and stretch', 1500, { f: [105, 125], ft: 55, a: [102, 86] }, 600) },
hkr: { props: [['grip', 100, 2]], fr: two('Curl knees up', 1000, { h: [100, 84], t: 0, L: [4, -12], a: [100, 2] }, 'Lower, no swing', 1500, { h: [105, 82], t: -9, L: [122, 24] }) },
cc: { props: [['rail', 140, -14, 140, 142]], cable: [130, -14], hold: 'rope', fr: two('Ribs toward hips', 1100, { h: [82, 108], t: 14, f: [56, 134], ft: -80, g: [10, 12] }, 'Rise slowly', 1500, { h: [79, 109], t: 80, hd: 105 }, 500) },
plk: { still: 1, fr: [['Hold and breathe', 1800, { ...line(35, 131, 115), ft: 12, A: [0, 90] }], ['Squeeze your glutes', 1800, { ...line(35, 131, 113.6) }]] },
dbg: { fr: [['Opposite arm and leg', 1500, { h: [98, 133], t: -90, A: [180, 180], A2: [180, 180], L: [180, 92], L2: [180, 92], ft: 180, ft2: 180 }], ['Back to the middle', 1100, { A: [258, 262], L2: [100, 96] }], ['Other side', 1500, {}], ['Back to the middle', 1100, { A2: [258, 262], L: [100, 96] }]] },
aw: { hold: 'wheel', fr: two('Roll out, back flat', 1800, { h: [76, 109], t: 70, f: [46, 134], ft: -80, a: [118, 133] }, 'Pull back in', 1300, { h: [92, 118], t: 84, a: [168, 133] }) },
spk: { still: 1, fr: [['Lift your hips', 800, { h: [105, 129], t: -63.4, hd: -78, f: [160, 134], ft: 150, A: [0, 90, 1, .45], A2: [178, 180] }], ['Hold, hips high', 3200, { ...line(160, 134, 112, -1), hd: -76 }], ['Lower', 900, { ...line(160, 134, 112, -1), hd: -76 }]] },
bike: { props: [['ring', 146, 118, 22], ['ring', 96, 118, 9], ['rail', 96, 118, 84, 82], ['pad', 76, 80, 92, 80], ['rail', 96, 118, 128, 84], ['rail', 128, 84, 132, 68], ['rail', 128, 84, 146, 118], ['rail', 64, 142, 170, 142]], fast: 1, fr: pedal },
rowi: { seat: 1, props: [['rail', 40, 130, 172, 130], ['ring', 172, 108, 18], ['pad', 146, 128, 152, 108]], cable: [172, 92], fr: [['Push with your legs', 550, { h: [106, 116], t: 20, f: [142, 119], ft: 150, a: [152, 92] }], ['Lean back and pull', 450, { h: [87, 116], t: 14, a: [134, 92] }], ['Arms, hips, then knees', 700, { h: [87, 116], t: -16, a: [92, 94] }], ['Slide forward', 650, { h: [89, 116], t: 14, a: [135, 92] }]] },
dsw: { hold: 'v1', fr: [['Snap your hips', 600, { h: [77, 90], t: 62, f: [97, 135], A: [-34, -36] }], ['', 120, { h: [96, 80], t: -3, A: [86, 88] }], ['Let it fall back', 700, { h: [96, 80], t: -3, A: [86, 88] }]] },
brp: { fr: [['Hands down', 500, { h: [95, 81], t: 0, f: [97, 135], a: [99, 86], ft: 78 }], ['Jump feet back', 450, { h: [84, 112], t: 62, a: [122, 137], ft: 60 }], ['Chest down', 500, { ...line(35, 131, 96), a: [122, 137], ft: 12 }], ['Push up', 450, { ...line(35, 131, 124), a: [122, 137], ft: 12 }], ['Jump feet in', 450, { ...line(35, 131, 96), a: [122, 137], ft: 12 }], ['Jump up', 400, { h: [84, 112], t: 62, a: [122, 137], ft: 60 }], ['Land soft', 350, { h: [97, 66], t: 0, f: [97, 121], ft: 25, a: [101, -12] }]] },
/* front views */
sdp: { v: 1, hold: 'd', props: [['back', 84, 58, 32, 54], ['bench', 78, 122, 114]], fr: two('Press up', 1000, { ...FSIT, a: [34, 52] }, 'Lower', 1500, { a: [17, 25] }) },
arp: { v: 1, hold: 'd', props: [['back', 84, 58, 32, 54], ['bench', 78, 122, 114]], fr: [['Rotate and press', 700, { ...FSIT, E: [15, 84], W: [10, 60] }], ['Press up', 600, { E: [34, 72], W: [32, 50] }], ['', 300, { E: [21, 48], W: [17, 26] }], ['Lower', 700, { E: [21, 48], W: [17, 26] }], ['Rotate back', 800, { E: [34, 72], W: [32, 50] }]] },
lpd: { v: 1, hold: 'fbar', topCable: 1, props: [['bench', 78, 122, 114]], fr: two('Elbows down', 1000, { ...FSIT, a: [33, 28] }, 'Let it rise slowly', 1600, { a: [33, 66] }) },
plu: { v: 1, props: [['hbar', 14]], fr: two('Chin over the bar', 1100, { h: [100, 94], k: [8, 121], f: [7, 129], a: [30, 14] }, 'All the way down', 1600, { h: [100, 59], k: [8, 86], f: [7, 94] }) },
cf: { v: 1, props: [['rail', 8, 6, 8, 142], ['rail', 192, 6, 192, 142]], cables: [[8, 12], [192, 12]], fr: two('Hug a big tree', 1000, { ...FS, E: [33, 50], W: [54, 44] }, 'Open slowly', 1600, { E: [22, 60], W: [4, 68] }, 500) },
pd: { v: 1, hold: 'post', props: [['back', 84, 52, 32, 60], ['bench', 78, 122, 114]], fr: two('Bring hands together', 1000, { ...FSIT, E: [34, 72], W: [55, 68] }, 'Stretch slowly', 1600, { E: [21, 78], W: [6, 72] }, 500) },
df: { v: 1, hold: 'd', props: [['back', 82, 110, 36, 8], ['rail', 90, 116, 90, 142], ['rail', 110, 116, 110, 142]], fr: two('Wide arc down', 1700, { ...HEADON, A: [172, 184] }, 'Back up over chest', 1100, { A: [98, 112] }) },
lr: { v: 1, hold: 'd', fr: two('Lead with your elbows', 1000, { ...FS, A: [6, 4] }, 'Lower slowly', 1700, { A: [88, 82] }) },
clr: { v: 1, props: [['rail', 30, 60, 30, 142]], cable1: [30, 134], fr: two('Raise to shoulder height', 1000, { ...FS, A: [-2, -14], A2: [38, -48] }, 'Lower slowly', 1700, { A: [88, 82] }) },
rf: { v: 1, hold: 'd', fr: two('Raise out wide', 1000, { ...FS, ts: .34, hy: 4, A: [2, 0] }, 'Lower slowly', 1700, { A: [84, 76] }) },
ptr: { v: 1, fr: two('Lift and squeeze', 900, { ...HEADON, h: [100, 133], A: [90, 90] }, 'Lower', 1200, { h: [100, 131], A: [112, 116] }, 1000) }
};

/* ---------- turn poses into shapes ---------- */
for (const id in M) { const fr = M[id].fr, base = fr[0][2]; M[id].fr = fr.map(([l, ms, p]) => [l, ms, { ...base, ...p }]); }
const lerp = (a, b, k) => typeof a === 'number' && typeof b === 'number' ? a + (b - a) * k : Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => v + (b[i] - v) * k) : a;
function poseAt(m, t) {
  const fr = m.fr; let i = 0; while (t >= fr[i][1] && i < fr.length - 1) { t -= fr[i][1]; i++; }
  const a = fr[i][2], b = fr[(i + 1) % fr.length][2], x = Math.min(1, t / fr[i][1]), k = m.fast ? x : (1 - Math.cos(Math.PI * x)) / 2, p = {};
  // a foot with no angle of its own is flat on the floor
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const dflt = key === 'hd' ? [a.t, b.t] : key === 'ft' || key === 'ft2' ? [78, 78] : [undefined, undefined];
    p[key] = lerp(a[key] ?? dflt[0] ?? b[key], b[key] ?? dflt[1] ?? a[key], k);
  }
  // an empty caption is a pause: keep showing the one before it
  let l = i; while (!fr[l][0] && l > 0) l--;
  return [p, fr[l][0]];
}
function zones(txt) {
  const s = (txt || '').toLowerCase(), z = {};
  if (/quad|hamstring|back of the body/.test(s)) z.thigh = 1;
  if (/glute|back of the body/.test(s)) z.hip = 1;
  if (/calves/.test(s)) z.shin = 1;
  if (/chest|back|lats|lungs/.test(s)) z.up = 1;
  if (/core|abs|obliq|back of the body/.test(s)) z.low = 1;
  if (/shoulder/.test(s)) z.sh = 1;
  if (/biceps|triceps/.test(s)) z.arm = 1;
  if (/forearm/.test(s)) z.fore = 1;
  return z;
}
// Shapes: ['line',class,x1,y1,x2,y2] ['circle',class,cx,cy,r] ['rect',class,x,y,w,h]. Same count every frame.
function shapes(m, p, z) {
  const o = [], L = (c, a, b) => o.push(['line', c, a[0], a[1], b[0], b[1]]), C = (c, a, r) => o.push(['circle', c, a[0], a[1], r]), R = (c, x, y, w, h) => o.push(['rect', c, x, y, w, h]);
  const hot = (k, c) => c + (z[k] ? ' mv-hot' : '');
  if (!(m.props || []).some(q => q[0] === 'wall')) L('mv-floor', [14, 143], [186, 143]);
  else { const w = m.props.find(q => q[0] === 'wall')[1]; L('mv-floor', [14, 143], [186, 143]); L('mv-floor', [w, 6], [w, 143]); }
  for (const [k, a, b, c, d] of m.props || []) {
    if (k === 'bench') { L('mv-frame', [a + 8, c], [a + 8, 142]); L('mv-frame', [b - 8, c], [b - 8, 142]); L('mv-pad', [a + 4, c + 1], [b - 4, c + 1]); }
    else if (k === 'pad') L('mv-pad', [a, b], [c, d]);
    else if (k === 'rail') L('mv-frame', [a, b], [c, d]);
    else if (k === 'box') R('mv-box', a, b, c, d);
    else if (k === 'back') R('mv-box', a, b, c, d);
    else if (k === 'ring') C('mv-ring', [a, b], c);
    else if (k === 'hbar') L('mv-steel', [46, a], [154, a]);
  }
  const item = (kind, hand, elbow) => {
    let dx = hand[0] - elbow[0], dy = hand[1] - elbow[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    const bar = (ux, uy, r) => { const A = [hand[0] - ux * r, hand[1] - uy * r], B = [hand[0] + ux * r, hand[1] + uy * r]; L('mv-steel', A, B); L('mv-iron', [A[0] + uy * 3, A[1] - ux * 3], [A[0] - uy * 3, A[1] + ux * 3]); L('mv-iron', [B[0] + uy * 3, B[1] - ux * 3], [B[0] - uy * 3, B[1] + ux * 3]); };
    if (kind === 'bb') { C('mv-plate', hand, 14); C('mv-hub', hand, 3); }
    else if (kind === 'bs') { C('mv-plate', hand, 9); C('mv-hub', hand, 2.5); }
    else if (kind === 'dc') { C('mv-plate', hand, 9); C('mv-hub', hand, 2); }
    else if (kind === 'd' || kind === 'dn') bar(-dy, dx, 8.5);
    else if (kind === 'v1') bar(dx * .3, 1, 8.5);
    else if (kind === 'post') L('mv-steel', [hand[0], hand[1] - 9], [hand[0], hand[1] + 9]);
    else if (kind === 'rope') L('mv-steel', [hand[0], hand[1] - 5], [hand[0], hand[1] + 5]);
    else if (kind === 'bag') { L('mv-steel', hand, [hand[0], hand[1] + 6]); R('mv-bag', hand[0] - 9, hand[1] + 6, 18, 23); }
    else if (kind === 'wheel') { C('mv-plate', hand, 8); C('mv-hub', hand, 2.5); }
  };
  if (m.v) { // front view
    const [cx, hy] = p.h, sy = hy - TOR * (p.ts ?? 1), sides = [-1, 1], pt = (s, q) => [cx + s * q[0], q[1]], arms = [];
    if (p.k) for (const s of sides) { const h = [cx + s * 7, hy], k = pt(s, p.k), f = pt(s, p.f); L(hot('thigh', 'mv-limb'), h, k); L(hot('shin', 'mv-limb'), k, f); L('mv-foot', f, [f[0] + s * 4, f[1] + 4]); }
    for (const s of sides) {
      const r = [13, sy + 2]; let e, w; const A = s < 0 && p.A2 ? p.A2 : p.A;
      if (p.E) { e = p.E; w = p.W; } else if (p.a) [e, w] = ik(r, p.a, ARM, -1); else { e = step(r, A[0], ARM); w = step(e, A[1], ARM); }
      arms.push([s, pt(s, r), pt(s, e), pt(s, w)]);
    }
    if (m.cables) arms.forEach((a, i) => L('mv-cable', m.cables[i], a[3]));
    if (m.cable1) L('mv-cable', m.cable1, arms[1][3]);
    const mid = (sy + hy) / 2;
    if (p.k) L(hot('low', 'mv-core'), [cx, mid], [cx, hy - 2]);
    L(hot('up', 'mv-chest'), [cx - 5, sy + 6], [cx + 5, sy + 6]);
    if (p.k) L(hot('up', 'mv-core'), [cx, sy + 7], [cx, Math.max(sy + 7, mid - 3)]);
    C('mv-head', [cx, sy - 14 + (p.hy ?? 0) + (p.ts ? 8 : 0)], 8.5);
    for (const [, r, e, w] of arms) { L('mv-halo', e, w); if (m.hold && m.hold !== 'fbar') item(m.hold, w, e); L(hot('arm', 'mv-limb'), r, e); L(hot('fore', 'mv-limb'), e, w); C(hot('sh', 'mv-joint'), r, 5.5); }
    if (m.hold === 'fbar') { const y = arms[0][3][1]; L('mv-steel', [cx - 46, y], [cx + 46, y]); if (m.topCable) L('mv-cable', [cx, -18], [cx, y]); }
    return o;
  }
  // side view
  const h = p.h, sh = step(h, 180 - p.t, TOR), hd = step(sh, 180 - (p.hd ?? p.t), 15), off = [3.5, -1.5];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const leg = (f, ang) => { if (ang) { const k = step(h, ang[0], LEG); return [k, step(k, ang[1], LEG)]; } return ik(h, f, LEG, 1); };
  const arm = (a, A) => { if (A) { const e = step(sh, A[0], ARM * (A[2] ?? 1)); return [e, step(e, A[1], ARM * (A[3] ?? 1))]; }
    if (!a) { const c = Math.cos(p.t * RAD), s = Math.sin(p.t * RAD); a = [sh[0] + p.g[0] * c + p.g[1] * s, sh[1] + p.g[0] * s - p.g[1] * c]; }
    return ik(sh, a, ARM, m.eb ?? -1); };
  const nl = leg(p.f, p.L), na = arm(p.a, p.A), sepL = p.f2 || p.L2, sepA = p.a2 || p.A2;
  const fl = sepL ? leg(p.f2, p.L2) : nl.map(q => add(q, off)), fa = sepA ? arm(p.a2, p.A2) : na.map(q => add(q, off));
  const fh = sepL ? h : add(h, off), fs = sepA ? sh : add(sh, off), ft = p.ft ?? 78, ft2 = p.ft2 ?? (sepL ? 78 : ft);
  if (m.cable) L('mv-cable', m.cable, na[1]);
  L('mv-far', fs, fa[0]); L('mv-far', fa[0], fa[1]);
  if (m.hold === 'd') item('d', fa[1], fa[0]);
  L('mv-far', fh, fl[0]); L('mv-far', fl[0], fl[1]); L('mv-foot mv-farfoot', fl[1], step(fl[1], ft2, 10));
  if (m.sole) { const d = dir(ft), n = [-d[1], d[0]], c = [nl[1][0] + n[0] * 8, nl[1][1] + n[1] * 8]; L('mv-pad', [c[0] - d[0] * 8, c[1] - d[1] * 8], [c[0] + d[0] * 18, c[1] + d[1] * 18]); }
  if (m.seat) L('mv-pad', [h[0] - 8, h[1] + 10], [h[0] + 8, h[1] + 10]);
  const at = k => [h[0] + (sh[0] - h[0]) * k, h[1] + (sh[1] - h[1]) * k];
  L(hot('low', 'mv-core'), at(.04), at(.42)); L(hot('up', 'mv-chest'), at(.56), at(.88));
  C('mv-head', hd, 8.5);
  L('mv-foot', nl[1], step(nl[1], ft, 10)); L(hot('shin', 'mv-limb'), nl[0], nl[1]); L(hot('thigh', 'mv-limb'), h, nl[0]); C(hot('hip', 'mv-joint'), h, z.hip ? 7.5 : 5);
  if (m.roll) { const d = dir(p.L[1]), s = m.roll === 'front' ? 1 : -1; C('mv-roll', [nl[1][0] + d[1] * 9 * s, nl[1][1] - d[0] * 9 * s], 5); }
  if (m.ankleDb) item('d', step(nl[1], p.L[1], 5), nl[0]);
  if (m.slider) L('mv-pad', [nl[1][0] - 7, 141], [nl[1][0] + 7, 141]);
  if (m.knee) L('mv-pad', [nl[0][0] - 10, nl[0][1] - 9], [nl[0][0] + 4, nl[0][1] - 9]);
  // a thin gap around the near arm keeps it readable in front of the body
  const gap = [sh[0] + (na[0][0] - sh[0]) * .35, sh[1] + (na[0][1] - sh[1]) * .35];
  L('mv-halo', gap, na[0]); L('mv-halo', na[0], na[1]);
  if (m.hold) item(m.hold, na[1], na[0]);
  L(hot('arm', 'mv-limb'), sh, na[0]); L(hot('fore', 'mv-limb'), na[0], na[1]); C(hot('sh', 'mv-joint'), sh, z.sh ? 6.5 : 4.5);
  for (const q of m.props || []) if (q[0] === 'grip') C('mv-grip', [q[1], q[2]], 5);
  return o;
}

/* ---------- drawing ---------- */
const NAMES = { line: ['x1', 'y1', 'x2', 'y2'], circle: ['cx', 'cy', 'r'], rect: ['x', 'y', 'width', 'height'] };
const n1 = v => Math.round(v * 10) / 10;
const markup = list => list.map(s => `<${s[0]} class="${s[1]}"${NAMES[s[0]].map((a, i) => ` ${a}="${n1(s[i + 2])}"`).join('')}${s[0] === 'rect' ? ' rx="3"' : ''}/>`).join('');
const total = m => m.fr.reduce((t, f) => t + f[1], 0);
// Time of the pose that shows the exercise best: the start of the second frame.
const keyTime = m => m.fast ? 0 : m.fr[0][1];
// Crop to the space the movement really uses, over the whole loop.
const boxes = {};
function box(id) {
  if (boxes[id]) return boxes[id];
  const m = M[id], T = total(m); let x0 = 1e3, x1 = -1e3, y0 = 1e3;
  for (let i = 0; i < 24; i++) for (const s of shapes(m, poseAt(m, T * i / 24)[0], {})) {
    if (s[1] === 'mv-floor') continue;
    const r = s[0] === 'circle' ? s[4] : 5, xs = s[0] === 'line' ? [s[2], s[4]] : s[0] === 'rect' ? [s[2], s[2] + s[4]] : [s[2]], ys = s[0] === 'line' ? [s[3], s[5]] : [s[3]];
    x0 = Math.min(x0, ...xs.map(v => v - r)); x1 = Math.max(x1, ...xs.map(v => v + r)); y0 = Math.min(y0, ...ys.map(v => v - r));
  }
  y0 = Math.max(-20, Math.min(y0 - 4, 56)); const h = 147 - y0, w = Math.max(x1 - x0 + 8, h * 1.1), c = (x0 + x1) / 2;
  return boxes[id] = [c - w / 2, y0, w, h].map(v => Math.round(v)).join(' ');
}
const svg = (id, inner) => `<svg class="mv" viewBox="${box(id)}" aria-hidden="true" focusable="false">${inner}</svg>`;
const still = (id, muscles) => M[id] ? svg(id, markup(shapes(M[id], poseAt(M[id], keyTime(M[id]))[0], zones(muscles)))) : '';

const live = new Set(); let raf = 0, last = 0;
const seen = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.target._mv) e.target._mv.visible = e.isIntersecting; })) : null;
function paint(pl) {
  const [p, label] = poseAt(pl.m, pl.t), list = shapes(pl.m, p, pl.z);
  list.forEach((s, i) => { const el = pl.nodes[i], nm = NAMES[s[0]]; for (let j = 0; j < nm.length; j++) el.setAttribute(nm[j], n1(s[j + 2])); });
  if (pl.onLabel && label !== pl.label) { pl.label = label; pl.onLabel(label); }
}
function frame(now) {
  const dt = Math.min(60, now - last); last = now; raf = 0;
  for (const pl of live) {
    if (!pl.el.isConnected) { live.delete(pl); if (seen) seen.unobserve(pl.el); continue; }
    if (pl.paused || !pl.visible) continue;
    pl.t = (pl.t + dt * pl.speed) % pl.total; paint(pl);
  }
  if (live.size) raf = requestAnimationFrame(frame);
}
// Start an animation inside el. Returns a player: { paused, speed }.
function play(el, id, muscles, opt = {}) {
  const m = M[id]; if (!m) return null;
  const pl = { el, m, z: zones(muscles), t: 0, total: total(m), speed: 1, visible: true, paused: matchMedia('(prefers-reduced-motion: reduce)').matches, onLabel: opt.onLabel };
  if (pl.paused) pl.t = keyTime(m);
  el.innerHTML = svg(id, markup(shapes(m, poseAt(m, pl.t)[0], pl.z)));
  pl.nodes = [...el.firstChild.children]; el._mv = pl; paint(pl);
  live.add(pl); if (seen) seen.observe(el);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  return pl;
}
window.Moves = { core: { M, poseAt, total, keyTime }, has: id => !!M[id], ids: Object.keys(M), still, play, at: (id, muscles, k) => svg(id, markup(shapes(M[id], poseAt(M[id], total(M[id]) * k)[0], zones(muscles)))), frames: (id, muscles) => { let t = 0; return M[id].fr.map(f => { const s = svg(id, markup(shapes(M[id], poseAt(M[id], t)[0], zones(muscles)))); t += f[1]; return s; }); } };
})();
