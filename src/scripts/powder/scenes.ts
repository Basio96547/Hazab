/**
 * مشاهد «بارود على ورق»: وصف كل رسمة أرقاماً، ويرسمها `kiln.ts`. أفقي وعمودي من 0 إلى 1
 * من أعلى اليسار، والأنصاف والأطوال بنسبة ارتفاع الرسمة.
 */
const colors = {
  magenta: [0.9, 0.06, 0.42], orange: [1, 0.4, 0.03], yellow: [1, 0.77, 0.06], cyan: [0.02, 0.62, 0.86], violet: [0.36, 0.13, 0.85],
  green: [0.05, 0.68, 0.42], forest: [0.02, 0.4, 0.24], lime: [0.45, 0.76, 0.2], maroon: [0.5, 0.1, 0.12], ochre: [0.88, 0.58, 0.18],
  teal: [0, 0.56, 0.56], navy: [0.12, 0.2, 0.6], pink: [0.98, 0.5, 0.66], sand: [0.84, 0.68, 0.45], rose: [0.85, 0.32, 0.3],
  sky: [0.35, 0.72, 0.95], brown: [0.55, 0.35, 0.2],
} as const;
type Color = keyof typeof colors;

type Burst = [x: number, y: number, size: number, color: Color, rays: number, core: 0 | 1, inner?: Color];
type Trail = [x0: number, y0: number, x1: number, y1: number];
type Curtain = [y: number, length: number, color: Color, second: Color, from: number, to: number];
type Smoke = [x: number, y: number, height: number, width: number, color: Color];
type Ring = [x: number, y: number, size: number, color: Color];
type Hill = [y: number, height: number, waves: number, color: Color, sharp: 0 | 1];
type Wave = [y: number, color: Color];

export interface Scene {
  /** العرض ÷ الارتفاع */
  ratio: number;
  bursts?: Burst[];
  trails?: Trail[];
  curtains?: Curtain[];
  smoke?: Smoke[];
  rings?: Ring[];
  hills?: Hill[];
  waves?: Wave[];
}
/** جزء من مشهد يحترق في وقته. */
export interface Layer extends Scene {
  /** الأرض تبقى ولا تنفجر من جديد */
  keep?: boolean;
  /** رقم كل انفجار في مشهده، فيبقى شكله كما في الصورة الساكنة */
  seeds?: number[];
}

export const scenes = {
  air: {
    ratio: 1.06,
    bursts: [[0.5, 0.42, 0.34, 'magenta', 58, 1, 'orange'], [0.5, 0.42, 0.38, 'violet', 34, 0], [0.2, 0.77, 0.16, 'cyan', 36, 1], [0.83, 0.79, 0.14, 'yellow', 30, 1, 'magenta']],
  },
  fall: { ratio: 1.7, curtains: [[0.07, 0.8, 'orange', 'yellow', 0, 1]] },
  smoke: {
    ratio: 1.2,
    smoke: [[0.14, 0.9, 0.9, 1, 'violet'], [0.32, 0.9, 0.95, 1, 'cyan'], [0.5, 0.9, 0.9, 1, 'green'], [0.68, 0.9, 0.95, 1, 'orange'], [0.86, 0.9, 0.9, 1, 'magenta']],
  },
} satisfies Record<string, Scene>;
export type SceneName = keyof typeof scenes;

/** يقسم المشهد: الأرض وحدها، وكل ستارة وعمود دخان وانفجار (ومعه أثر صعوده) جزء يشتعل في وقته. */
export function layers({ ratio, bursts = [], trails = [], curtains = [], smoke = [], rings, hills, waves }: Scene): Layer[] {
  const list: Layer[] = [];
  if (hills || waves) list.push({ ratio, hills: hills ?? [], waves: waves ?? [], keep: true });
  if (rings) list.push({ ratio, rings });
  for (const item of curtains) list.push({ ratio, curtains: [item] });
  for (const item of smoke) list.push({ ratio, smoke: [item] });
  // المشهد الكثيف يُضمّ كل انفجارين منه في جزء: ثمانية أجزاء تكفي عيناً وذاكرة
  const room = Math.max(1, 8 - list.length);
  const groups = Math.min(bursts.length, room);
  for (let group = 0; group < groups; group += 1) {
    const seeds = bursts.map((_, index) => index).filter((index) => index % groups === group);
    list.push({ ratio, seeds, bursts: seeds.flatMap((index) => bursts[index] ? [bursts[index]] : []), trails: seeds.flatMap((index) => trails[index] ? [trails[index]] : []) });
  }
  return list;
}

type List = [name: string, size: number, values: number[]];
export interface Packed {
  kind: 'hills' | 'waves' | 'rings' | 'trails' | 'curtains' | 'smoke' | 'bursts';
  count: number;
  lists: List[];
}

/** المشهد أرقاماً كما يقرؤها برنامج الرسم، والعمودي فيه من الأسفل. */
export function pack({ bursts = [], trails = [], curtains = [], smoke = [], rings = [], hills = [], waves = [], seeds = [] }: Layer): Packed[] {
  const all: Packed[] = [
    { kind: 'hills', count: hills.length, lists: [['hill', 4, hills.flatMap(([y, height, step, , sharp]) => [1 - y, height, step, sharp])], ['hillColor', 3, hills.flatMap(([, , , color]) => colors[color])]] },
    { kind: 'waves', count: waves.length, lists: [['wave', 4, waves.flatMap(([y, color]) => [...colors[color], 1 - y])]] },
    { kind: 'rings', count: rings.length, lists: [['ring', 3, rings.flatMap(([x, y, size]) => [x, 1 - y, size])], ['ringColor', 3, rings.flatMap(([, , , color]) => colors[color])]] },
    { kind: 'trails', count: trails.length, lists: [['trail', 4, trails.flatMap(([x0, y0, x1, y1]) => [x0, 1 - y0, x1, 1 - y1])]] },
    {
      kind: 'curtains',
      count: curtains.length,
      lists: [
        ['curtain', 4, curtains.flatMap(([y, length, , , from, to]) => [1 - y, length, from, to])],
        ['curtainColor', 3, curtains.flatMap(([, , color]) => colors[color])],
        ['curtainSecond', 3, curtains.flatMap(([, , , second]) => colors[second])],
      ],
    },
    { kind: 'smoke', count: smoke.length, lists: [['column', 4, smoke.flatMap(([x, y, height, width]) => [x, 1 - y, height, width])], ['smokeColor', 3, smoke.flatMap(([, , , , color]) => colors[color])]] },
    {
      kind: 'bursts',
      count: bursts.length,
      lists: [
        ['blast', 4, bursts.flatMap(([x, y, size, , rays]) => [x, 1 - y, size, rays])],
        ['blastColor', 4, bursts.flatMap(([, , , color, , core]) => [...colors[color], core])],
        ['blastInner', 4, bursts.flatMap(([x, , , , , , inner], index) => [...(inner ? colors[inner] : [1, 1, 1]), (seeds[index] ?? index) * 13.7 + 2 + x * 9])],
      ],
    },
  ];
  return all.filter(({ count }) => count > 0);
}
