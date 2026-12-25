/**
 * الفتيل: يبدأ من نقطة الباء، وينزل على حافة الصفحة مع التمرير، ويدخل كل رسمة فيشعلها ثم يعود إلى
 * الحافة، حتى يصل إلى الورق الذي يحترق في الختام.
 */
import type { Brush, View } from './brush';
import type { Drawing } from './drawing';
import fuse from './shaders/fuse.glsl?raw';
import fuseVertex from './shaders/fuse.vert.glsl?raw';
import spark from './shaders/spark.glsl?raw';

type Stop = readonly [x: number, y: number, lights?: Drawing];
interface Point {
  x: number;
  y: number;
  /** طول الفتيل حتى هنا */
  length: number;
  /** أدنى ما وصل إليه حتى هنا: الفتيل يصعد أحياناً داخل الرسمة */
  low: number;
}
/** ما يعرفه المسار عن الصفحة. */
export interface Ground {
  width: number;
  screen: number;
  /** أول قسم الختام، إن وُجد */
  finale: number | undefined;
}

const share = (x: number, from = 0, to = 1): number => Math.min(to, Math.max(from, x));
const START: Point = { x: 0, y: 0, length: 0, low: 0 };

export class Fuse {
  readonly #brush: Brush;
  readonly #edges: WebGLBuffer;
  readonly #lights = new Map<Drawing, number>();
  #path: Point[] = [START];
  /** نصف عرض الحبل وما يتركه حوله، ونصف قطر الشرارة */
  #wide = 30;
  #spark = 110;

  constructor(brush: Brush) {
    this.#brush = brush;
    this.#edges = brush.gl.createBuffer();
  }

  get end(): Point {
    return this.#path.at(-1) ?? START;
  }

  /** طول الفتيل عند إشعال هذه الرسمة. */
  lights(drawing: Drawing): number {
    return this.#lights.get(drawing) ?? 0;
  }

  lay(drawings: Drawing[], ground: Ground): void {
    const small = ground.width < 821;
    const edge = small ? 6 : Math.max(16, (ground.width - Math.min(ground.width - 40, 1240)) * 0.17);
    this.#wide = small ? 13 : 30;
    this.#spark = small ? 65 : 110;
    const stops = drawings.flatMap((drawing) => route(drawing, edge, small, ground.width));
    if (ground.finale !== undefined) {
      stops.push([edge, ground.finale - ground.screen * 0.5], [edge + ground.width * 0.06, ground.finale - 60], [ground.width * 0.5, ground.finale + ground.screen * 0.4]);
    }
    this.#measure(this.#curve(stops, small));
  }

  /** منحنى يمر بالمحطات كلها، ومعه موضع كل رسمة عليه. */
  #curve(stops: Stop[], small: boolean): [number, number][] {
    const points: [number, number][] = [];
    this.#lights.clear();
    stops.forEach((from, index) => {
      const to = stops[index + 1];
      if (!to) return void points.push([from[0], from[1]]);
      const before = stops[index - 1] ?? from;
      const after = stops[index + 2] ?? to;
      const span = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const count = Math.max(6, Math.floor(span / 8));
      if (from[2]) this.#lights.set(from[2], points.length);
      // قطعة طويلة على الحافة تبقى مشدودة: لا يزيد أثر جارتيها على طولها
      const near = (value: number, origin: number): number => share(value, origin - span, origin + span);
      for (let step = 0; step < count; step += 1) {
        const [x, y] = ([0, 1] as const).map((axis) => between(near(before[axis], from[axis]), from[axis], to[axis], near(after[axis], to[axis]), step / count)) as [number, number];
        points.push([x + Math.sin(points.length * 0.11) * (small ? 1.2 : 2.4), y]);
      }
    });
    return points;
  }

  /** الأطوال على المسار، وشريط بعرض الحبل حوله ترسمه البطاقة. */
  #measure(points: [number, number][]): void {
    const strip: number[] = [];
    let length = 0;
    let low = -Infinity;
    this.#path = points.map(([x, y], index) => {
      const [x0, y0] = points[index - 1] ?? [x, y];
      const [x1, y1] = points[index + 1] ?? [x, y];
      length += Math.hypot(x - x0, y - y0);
      low = Math.max(low, y);
      const long = Math.hypot(x1 - x0, y1 - y0) || 1;
      const [dx, dy] = [((y0 - y1) / long) * this.#wide, ((x1 - x0) / long) * this.#wide];
      strip.push(x + dx, y + dy, length, -1, x - dx, y - dy, length, 1);
      return { x, y, length, low };
    });
    for (const [drawing, index] of this.#lights) this.#lights.set(drawing, this.#path[index]?.length ?? 0);
    const { gl } = this.#brush;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#edges);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
  }

  /** طول ما احترق حين يصل رأس الفتيل إلى هذا الارتفاع من الصفحة. */
  reach(y: number): number {
    return this.#path[this.#first('low', y)]?.length ?? 0;
  }

  /** أول نقطة على المسار تبلغ هذه القيمة. */
  #first(key: 'low' | 'length', value: number): number {
    let from = 0;
    let to = this.#path.length - 1;
    while (from < to) {
      const middle = (from + to) >> 1;
      if ((this.#path[middle]?.[key] ?? 0) < value) from = middle + 1;
      else to = middle;
    }
    return from;
  }

  /** ما يتغيّر على الورق بين طولين: ما احترق بينهما، والشرارة. */
  touched(from: number, to: number): [top: number, bottom: number] {
    const burnt = this.#path.slice(this.#first('length', Math.min(from, to)), this.#first('length', Math.max(from, to)) + 1).map(({ y }) => y);
    return [Math.min(...burnt) - this.#spark - this.#wide, Math.max(...burnt) + this.#spark + this.#wide];
  }

  draw(view: View, top: number, head: number): void {
    const { gl } = this.#brush;
    const program = this.#brush.program('fuse', fuse, fuseVertex).use();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#edges);
    gl.disableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    program.set('view', ...view).set('top', top).set('head', head).set('wide', this.#wide).set('total', this.end.length);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.#path.length * 2);
  }

  drawSpark(view: View, top: number, head: number, now: number): void {
    const { x, y } = this.#path[this.#first('length', head)] ?? START;
    const size = this.#spark;
    this.#brush.quad(this.#brush.program('spark', spark), [x - size, y - top - size, size * 2, size * 2], view).set('now', now);
    this.#brush.fill();
  }
}

/** منحنى ناعم بين الثانية والثالثة من أربع قيم. */
function between(a: number, b: number, c: number, d: number, t: number): number {
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}

/** كيف يدخل الفتيل كل رسمة ويخرج منها إلى الحافة. */
function route(drawing: Drawing, edge: number, small: boolean, page: number): Stop[] {
  const { x, y, width, height } = drawing;
  const at = (across: number, down: number): [number, number] => drawing.point(across, down);
  switch (drawing.kind) {
    case 'word': {
      const box = drawing.word()?.box;
      if (!box) return [];
      const [left, bottom, wide, tall] = [x + box.left, y + box.bottom, box.right - box.left, box.bottom - box.top];
      return [
        [left + wide * 0.19, bottom - tall * 0.06],
        [left - (small ? 4 : wide * 0.02), bottom - tall * (small ? 0.02 : 0.1)],
        [edge + (small ? 6 : page * 0.045), bottom + tall * (small ? 0.08 : -0.04)],
        [edge, bottom + tall * 0.4],
      ];
    }
    case 'air':
      return [[edge, y - 30], at(0.2, 0.2), [...at(0.5, 0.42), drawing], at(0.52, 0.86), [edge + width * 0.16, y + height * 1.02], [edge, y + height * 1.14]];
    case 'fall':
      return [[edge, y - 50], [edge * 0.8, y + height * 0.075, drawing], [edge, y + height * 0.3]];
    case 'smoke':
      // يشتعل حين يصل الفتيل إلى جانب الرسمة: قاعدتها تحت الشاشة حين يقف الزائر عند العنوان
      return [[edge, y + height * 0.45, drawing], at(0.05, 0.86), at(0.14, 0.905), at(0.5, 0.905), at(0.87, 0.895), at(0.93, 0.98), at(0.7, 1.035), [edge + 20, y + height * 1.02], [edge, y + height * 1.12]];
    case '800':
      return [[edge, y], [...at(small ? 0.02 : 0.025, 0.5), drawing], [edge, y + height * 1.02]];
  }
}
