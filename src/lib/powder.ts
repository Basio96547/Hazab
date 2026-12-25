/**
 * أماكن الانفجارات في كل رسمة، بالنسبة المئوية من الصورة: [أفقي، عمودي، نصف قطر أو نصف عرض].
 * out ينفجر من مركزه إلى الخارج، وup وdown عمود يصعد من قاعدته أو ينزل منها.
 */
export interface Scene {
  width: number;
  height: number;
  front: 'out' | 'up' | 'down';
  marks: [number, number, number][];
}

const digit = (x: number): Scene['marks'] => [[x - 6, 28, 12.5], [x + 6, 28, 12.5], [x - 6, 72, 12.5], [x + 6, 72, 12.5]];

export const scenes = {
  home: { width: 1200, height: 522, front: 'out', marks: [[17, 41, 20], [31, 60, 19], [56, 30, 21], [50, 71, 17], [84, 40, 20], [70, 68, 21]] },
  n800: { width: 1200, height: 448, front: 'out', marks: [...digit(23.5), ...digit(50), ...digit(76.5)] },
  air: { width: 940, height: 887, front: 'out', marks: [[50, 41.5, 44], [20, 76.5, 19], [83, 79, 17]] },
  smoke: { width: 940, height: 783, front: 'up', marks: [[11, 97, 20], [31, 97, 18], [51, 97, 18], [70, 97, 17], [90, 97, 20]] },
  fall: { width: 940, height: 553, front: 'down', marks: [5, 15, 25, 35, 45, 55, 65, 75, 85, 95].map((x): [number, number, number] => [x, 0, 11]) },
} satisfies Record<string, Scene>;
