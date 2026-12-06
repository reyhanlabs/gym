import { FLOOR, LS, LT, LTO, type Pose } from '../lib/figure'

// ---- scenery + props -----------------------------------------------------------------
export type Shape = { r: [number, number, number, number] } | { l: [number, number, number, number, number] }
export type Prop = 'db' | 'bb' | 'bbs' | 'bbsmall' | 'wheel' | { cable: [number, number] }
export interface Move { a: Pose; b: Pose; scene?: Shape[]; prop?: Prop }

const DEG = 180 / Math.PI
/** Body-straight plank/push-up family (figure faces left, feet on the right). */
function plank(ankle: [number, number], shoulderY: number, hand: [number, number], bend: 1 | -1): Pose {
  const dy = ankle[1] - shoulderY
  const al = Math.asin(Math.max(-1, Math.min(1, dy / (LT + LS + LTO))))
  const hip: [number, number] = [ankle[0] - (LT + LS) * Math.cos(al), ankle[1] - (LT + LS) * Math.sin(al)]
  const leg = Math.atan2(Math.cos(al), Math.sin(al)) * DEG
  const t = Math.atan2(-Math.cos(al), Math.sin(al)) * DEG
  return { h: hip, t, l: [leg, leg], la: [hand[0], hand[1], bend], fo: 60 }
}
const bar = (x1: number, y: number, x2: number): Shape => ({ l: [x1, y, x2, y, 5] })
const bench = (x: number, y: number, w: number): Shape[] => [{ r: [x, y, w, 9] }, { r: [x + 6, y + 9, 5, FLOOR - y - 9] }, { r: [x + w - 11, y + 9, 5, FLOOR - y - 9] }]
const box = (x: number, y: number, w: number): Shape => ({ r: [x, y, w, FLOOR - y] })

// ---- templates -----------------------------------------------------------------------
const stand = (t: number, l: [number, number], a: [number, number], f = 112): Pose => ({ f, t, l, a })
const hang = (hipY: number, a?: [number, number], legs: [number, number] = [0, -100]): Pose => ({ h: [112, hipY], t: 0, l: legs, la: [112, 14, -1], ...(a ? { a } : {}) })
const HANGBAR = bar(78, 14, 146)

export const T: Record<string, Move> = {
  squat: { a: stand(0, [0, 0], [85, 85]), b: stand(38, [88, -42], [85, 85]) },
  goblet: { a: stand(0, [0, 0], [20, 130]), b: stand(38, [88, -42], [20, 130]), prop: 'db' },
  backsquat: { a: stand(0, [0, 0], [-50, -160]), b: stand(40, [88, -42], [-50, -160]), prop: 'bbs' },
  pistol: { a: { ...stand(0, [0, 0], [85, 85]), l2: [82, 82] }, b: { ...stand(45, [95, -50], [85, 85]), l2: [88, 88] } },
  legpress: {
    a: { h: [70, 168], t: -60, l: [150, 40], a: [60, 70] }, b: { h: [70, 168], t: -60, l: [128, 130], a: [60, 70] },
    scene: [{ l: [70, 168, 22, 140, 12] }, { l: [62, 176, 120, 176, 8] }]
  },
  split: {
    a: { f: 140, t: 5, l: [40, -10], la2: [48, 160, -1], a: [0, 0] }, b: { f: 140, t: 5, l: [88, -3], la2: [48, 160, -1], a: [0, 0] },
    scene: [{ r: [28, 164, 40, 8] }, { r: [34, 172, 5, 40] }], prop: 'db'
  },
  lunge: { a: stand(0, [0, 0], [0, 0]), b: { f: 132, t: 5, l: [80, -5], l2: [-35, -100], a: [0, 0] }, prop: 'db' },
  stepup: {
    a: { f: 132, t: 8, heel: 36, fo: 90, l: [75, -10], ll2: [90, FLOOR - 6, -1], a: [0, 0] },
    b: { f: 132, t: 0, heel: 36, fo: 90, l: [0, 0], l2: [80, -15], a: [0, 0] },
    scene: [box(112, 176, 52)], prop: 'db'
  },
  legext: {
    a: { h: [95, 150], t: -8, l: [90, 0], a: [40, 20] }, b: { h: [95, 150], t: -8, l: [90, 90], a: [40, 20] },
    scene: [{ r: [70, 158, 60, 8] }, { l: [70, 160, 62, 108, 12] }, { r: [82, 166, 6, 46] }]
  },

  rdl: { a: stand(0, [0, 0], [0, 0]), b: stand(75, [20, -8], [-30, -25]), prop: 'bb' },
  deadlift: { a: stand(52, [75, -20], [-8, -8]), b: stand(0, [0, 0], [0, 0]), prop: 'bb' },
  swing: { a: stand(68, [20, -8], [-25, -30]), b: stand(0, [0, 0], [88, 88]), prop: 'db' },
  hipthrust: {
    a: { h: [95, 195], t: -55, ll: [140, FLOOR - 6, -1], a: [75, 75] }, b: { h: [108, 160], t: -85, ll: [140, FLOOR - 6, -1], a: [75, 75] },
    scene: [{ r: [30, 168, 46, FLOOR - 168] }], prop: 'bb'
  },
  bridge: { a: { h: [100, 196], t: -90, ll: [140, FLOOR - 6, -1], a: [85, 85] }, b: { h: [100, 162], t: -125, ll: [140, FLOOR - 6, -1], a: [85, 85] } },
  singlebridge: {
    a: { h: [100, 196], t: -90, ll: [140, FLOOR - 6, -1], l2: [120, 120], a: [85, 85] },
    b: { h: [100, 162], t: -125, ll: [140, FLOOR - 6, -1], l2: [125, 125], a: [85, 85] }
  },
  towelcurl: {
    a: { h: [100, 162], t: -125, ll: [168, FLOOR - 6, -1], a: [85, 85] }, b: { h: [100, 162], t: -125, ll: [128, FLOOR - 6, -1], a: [85, 85] }
  },
  legcurl: {
    a: { h: [112, 184], t: -90, l: [90, 90], a: [40, 40] }, b: { h: [112, 184], t: -90, l: [90, 168], a: [40, 40] },
    scene: [{ r: [40, 192, 120, 9] }, { r: [46, 201, 6, 11] }, { r: [148, 201, 6, 11] }]
  },
  nordic: {
    a: { h: [110, 162], t: 0, l: [0, -90], a: [0, 0] }, b: { h: [150, 187], t: 65, l: [-65, -90], a: [90, 90] },
    scene: [{ r: [40, 206, 40, 6] }]
  },
  backext: {
    a: { h: [100, 135], t: 70, l: [-35, -35], a: [20, 110] }, b: { h: [100, 135], t: 0, l: [-35, -35], a: [20, 110] },
    scene: [{ l: [118, 118, 92, 152, 14] }]
  },
  superman: {
    a: { h: [107, 196], t: -90, l: [90, 90], a: [-90, -90] }, b: { h: [107, 196], t: -80, l: [90, 118], a: [-110, -110] }
  },

  pushup: { a: plank([192, 204], 148, [63, 206], -1), b: plank([192, 204], 190, [58, 206], -1) },
  inclinepush: {
    a: plank([192, 204], 106, [63, 160], -1), b: plank([192, 204], 145, [58, 160], -1), scene: [{ r: [34, 160, 54, FLOOR - 160] }]
  },
  declinepush: {
    a: plank([192, 168], 142, [63, 206], -1), b: plank([192, 168], 190, [58, 206], -1), scene: [{ r: [176, 170, 52, FLOOR - 170] }]
  },
  kneepush: {
    a: { h: [130, 179.5], t: -53, l: [53, 130], la: [88, 206, -1] }, b: { h: [121.6, 198.7], t: -80.4, l: [80.4, 130], la: [66, 206, -1] }
  },
  pike: {
    a: { h: [115, 126], t: -129, ll: [155, 205, -1], la: [72, 206, -1] }, b: { h: [112, 135], t: -141, ll: [155, 205, -1], la: [72, 206, -1] }
  },

  bench: {
    a: { h: [115, 156], t: -90, l: [80, -5], a: [165, 177] }, b: { h: [115, 156], t: -90, l: [80, -5], a: [80, 180] },
    scene: bench(36, 164, 140), prop: 'bb'
  },
  incline: {
    a: { h: [115, 152], t: -50, l: [80, -5], a: [170, 178] }, b: { h: [115, 152], t: -50, l: [80, -5], a: [85, 182] },
    scene: [{ l: [124, 158, 70, 100, 12] }, { r: [96, 164, 50, 8] }, { r: [112, 172, 6, 40] }, { r: [60, 160, 6, 52] }], prop: 'bb'
  },
  fly: {
    a: { h: [115, 156], t: -90, l: [80, -5], a: [175, 178] }, b: { h: [115, 156], t: -90, l: [80, -5], a: [128, 138] },
    scene: bench(36, 164, 140), prop: 'db'
  },
  cablefly: {
    a: { ...stand(10, [0, 0], [40, 40]) }, b: { ...stand(10, [0, 0], [88, 88]) }, prop: 'db'
  },
  skull: {
    a: { h: [115, 156], t: -90, l: [80, -5], a: [180, 180] }, b: { h: [115, 156], t: -90, l: [80, -5], a: [180, -75] },
    scene: bench(36, 164, 140), prop: 'bbsmall'
  },
  pullover: {
    a: { h: [115, 156], t: -90, l: [80, -5], a: [180, 180] }, b: { h: [115, 156], t: -90, l: [80, -5], a: [-100, -100] },
    scene: bench(36, 164, 140), prop: 'db'
  },
  dips: {
    a: { h: [91, 113], t: 8, l: [30, -60], la: [98, 120, -1] }, b: { h: [91, 151], t: 8, l: [30, -60], la: [98, 120, -1] },
    scene: [{ l: [70, 120, 130, 120, 6] }, { r: [64, 120, 6, 92] }]
  },
  benchdip: {
    a: { h: [91, 159], t: -8, l: [60, 60], la: [80, 164, 1] }, b: { h: [91, 191], t: -8, l: [80, 80], la: [80, 164, 1] },
    scene: bench(56, 164, 48)
  },

  ohp: { a: stand(0, [0, 0], [10, 180]), b: stand(0, [0, 0], [178, 180]), prop: 'bb' },
  dbohp: { a: stand(0, [0, 0], [10, 180]), b: stand(0, [0, 0], [178, 180]), prop: 'db' },
  seatedpress: {
    a: { h: [100, 160], t: -4, l: [80, 0], a: [10, 180] }, b: { h: [100, 160], t: -4, l: [80, 0], a: [178, 180] },
    scene: [{ r: [76, 168, 56, 8] }, { l: [84, 168, 76, 90, 12] }, { r: [86, 176, 6, 36] }], prop: 'db'
  },
  latraise: { a: stand(0, [0, 0], [0, 0]), b: stand(0, [0, 0], [72, 78]), prop: 'db' },
  rearfly: { a: stand(70, [20, -8], [0, 0]), b: stand(70, [20, -8], [-35, -35]), prop: 'db' },
  facepull: {
    a: { ...stand(0, [0, 0], [85, 85]), }, b: { ...stand(0, [0, 0], [10, 150]) },
    prop: { cable: [212, 80] }
  },
  shrug: { a: stand(0, [0, 0], [0, 0]), b: { ...stand(0, [0, 0], [0, 0]), sy: 9 }, prop: 'db' },

  dbrow: {
    a: { f: 100, t: 75, l: [20, -8], a: [0, 0], la2: [165, 150, -1] }, b: { f: 100, t: 75, l: [20, -8], a: [-50, 0], la2: [165, 150, -1] },
    scene: bench(150, 150, 54), prop: 'db'
  },
  bbrow: { a: stand(65, [25, -15], [0, 0], 105), b: stand(65, [25, -15], [-65, 10], 105), prop: 'bb' },
  cablerow: {
    a: { h: [100, 180], t: 0, l: [75, 75], a: [85, 85] }, b: { h: [100, 180], t: -6, l: [75, 75], a: [-40, 95] },
    scene: [{ r: [60, 188, 150, 6] }], prop: { cable: [226, 168] }
  },
  invrow: {
    a: plank([192, 205], 198, [70, 140], -1), b: plank([192, 205], 150, [70, 140], -1), scene: [{ l: [52, 140, 92, 140, 5] }, { r: [46, 140, 6, 72] }, { r: [92, 140, 6, 72] }]
  },
  pulldown: {
    a: { h: [115, 162], t: -10, l: [85, 0], a: [175, 178] }, b: { h: [115, 162], t: -10, l: [85, 0], a: [12, 170] },
    scene: [{ r: [92, 170, 56, 8] }], prop: { cable: [118, 10] }
  },
  straightarm: {
    a: { ...stand(18, [0, 0], [160, 170]) }, b: { ...stand(18, [0, 0], [12, 12]) }, prop: { cable: [150, 8] }
  },
  pullup: { a: hang(122), b: { ...hang(88), t: -6 }, scene: [HANGBAR] },
  hangknee: { a: { ...hang(122), l: [0, 0] }, b: { ...hang(122), l: [95, -5] }, scene: [HANGBAR] },
  hangleg: { a: { ...hang(122), l: [0, 0] }, b: { ...hang(122), l: [90, 90] }, scene: [HANGBAR] },

  curl: { a: stand(0, [0, 0], [0, 0]), b: stand(0, [0, 0], [0, 150]), prop: 'db' },
  barbellcurl: { a: stand(0, [0, 0], [0, 0]), b: stand(0, [0, 0], [0, 150]), prop: 'bbsmall' },
  inclinecurl: {
    a: { h: [118, 160], t: -45, l: [80, 0], a: [0, 0] }, b: { h: [118, 160], t: -45, l: [80, 0], a: [0, 150] },
    scene: [{ l: [124, 164, 70, 112, 12] }, { r: [96, 168, 50, 8] }, { r: [112, 176, 6, 36] }], prop: 'db'
  },
  pushdown: { a: stand(0, [0, 0], [0, 130]), b: stand(0, [0, 0], [0, 0]), prop: { cable: [128, 10] } },
  ohtri: { a: stand(0, [0, 0], [175, -30]), b: stand(0, [0, 0], [178, 180]), prop: 'db' },

  calf: { a: stand(0, [0, 0], [0, 0]), b: { ...stand(0, [0, 0], [0, 0]), heel: 12, fo: 50 }, prop: 'db' },
  calfsingle: {
    a: { ...stand(0, [0, 0], [0, 0]), l2: [-10, -110] }, b: { ...stand(0, [0, 0], [0, 0]), l2: [-10, -110], heel: 12, fo: 50 }, prop: 'db'
  },

  plank: { a: { ...plank([192, 204], 172, [100, 204], -1), la: undefined, a: [0, 90] }, b: { ...plank([192, 204], 166, [100, 204], -1), la: undefined, a: [0, 90] } },
  deadbug: {
    a: { h: [110, 198], t: -90, l: [180, 90], a: [180, 180] },
    b: { h: [110, 198], t: -90, l: [180, 90], l2: [100, 100], a: [-100, -100], a2: [180, 180] }
  },
  birddog: {
    a: { h: [80, 160], t: 79, l: [0, -90], la: [132, 206, -1] }, b: { h: [80, 160], t: 79, l: [-90, -90], l2: [0, -90], a: [90, 90], a2: [0, 0] }
  },
  crunch: {
    a: { h: [105, 198], t: -90, l: [150, 10], a: [-100, -100] }, b: { h: [105, 198], t: -58, l: [150, 10], a: [-100, -100] }
  },
  legraise: { a: { h: [105, 198], t: -90, l: [100, 100], a: [90, 90] }, b: { h: [105, 198], t: -90, l: [170, 170], a: [90, 90] } },
  russian: {
    a: { h: [105, 196], t: -35, l: [125, 30], a: [55, 55] }, b: { h: [105, 196], t: -35, l: [125, 30], a: [105, 105] }, prop: 'db'
  },
  mountain: {
    a: { ...plank([192, 204], 148, [63, 206], -1), l2: [-79, 40] }, b: { ...plank([192, 204], 148, [63, 206], -1), l: [-79, 40], l2: [66, 66] }
  },
  cablecrunch: {
    a: { h: [110, 162], t: 0, l: [0, -90], a: [10, 170] }, b: { h: [110, 162], t: 58, l: [0, -90], a: [10, 170] }, prop: { cable: [118, 10] }
  },
  abwheel: {
    a: { h: [110, 162], t: 40, l: [0, -90], la: [150, 198, -1] }, b: { h: [140, 190], t: 78, l: [-78, -90], la: [212, 203, -1] }, prop: 'wheel'
  }
}

/** exercise id → template */
export const MOVE_OF: Record<string, string> = {
  'bw-squat': 'squat', 'goblet-squat': 'goblet', 'back-squat': 'backsquat', 'leg-press': 'legpress', 'split-squat': 'split', lunge: 'lunge',
  'step-up': 'stepup', 'pistol-squat': 'pistol', 'leg-ext': 'legext',
  'db-rdl': 'rdl', rdl: 'rdl', deadlift: 'deadlift', 'dumbbell-swing': 'swing', 'hip-thrust': 'hipthrust', 'glute-bridge': 'bridge',
  'single-bridge': 'singlebridge', 'towel-curl': 'towelcurl', 'leg-curl': 'legcurl', 'nordic-curl': 'nordic', 'back-ext': 'backext', superman: 'superman',
  'knee-pushup': 'kneepush', 'incline-pushup': 'inclinepush', pushup: 'pushup', 'decline-pushup': 'declinepush', 'diamond-pushup': 'pushup',
  'pike-pushup': 'pike', hspu: 'pike',
  'db-bench': 'bench', bench: 'bench', 'incline-bench': 'incline', 'db-incline': 'incline', 'machine-chest': 'bench', 'db-fly': 'fly', 'cable-fly': 'cablefly',
  'bench-dip': 'benchdip', dips: 'dips', cgbp: 'bench', 'skull-crusher': 'skull', 'db-pullover': 'pullover',
  ohp: 'ohp', 'db-ohp': 'dbohp', 'machine-sp': 'seatedpress', 'lat-raise': 'latraise', 'cable-lat-raise': 'latraise', 'rear-fly': 'rearfly',
  'face-pull': 'facepull', shrug: 'shrug',
  'db-row': 'dbrow', 'barbell-row': 'bbrow', 'cable-row': 'cablerow', 'machine-row': 'cablerow', 'inverted-row': 'invrow', 'lat-pulldown': 'pulldown',
  'straight-arm': 'straightarm', 'assist-pullup': 'pullup', 'negative-pullup': 'pullup', chinup: 'pullup', pullup: 'pullup', 'db-pullover-x': 'pullover',
  'db-curl': 'curl', 'hammer-curl': 'curl', 'barbell-curl': 'barbellcurl', 'incline-curl': 'inclinecurl', pushdown: 'pushdown', 'oh-tri-ext': 'ohtri',
  'calf-raise': 'calf', 'single-calf': 'calfsingle', 'calf-machine': 'calf',
  plank: 'plank', 'side-plank': 'plank', 'dead-bug': 'deadbug', 'bird-dog': 'birddog', crunch: 'crunch', 'leg-raise': 'legraise',
  'russian-twist': 'russian', 'mountain-climber': 'mountain', 'hanging-knee': 'hangknee', 'hanging-leg': 'hangleg', 'cable-crunch': 'cablecrunch', 'ab-wheel': 'abwheel'
}
/** per-exercise overrides of the template prop */
export const PROP_OF: Record<string, Prop | null> = {
  'bw-squat': null, 'machine-chest': null, 'cable-lat-raise': null, 'machine-row': null, cgbp: 'bb', 'db-bench': 'db', 'db-incline': 'db',
  'hammer-curl': 'db', 'single-calf': null, 'calf-raise': null, 'calf-machine': null, 'pike-pushup': null
}
