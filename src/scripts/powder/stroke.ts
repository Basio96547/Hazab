/** خط بارود بيد الزائر: حبّات متتالية، ثم نار تجري عليها من أولها، وانفجار في آخرها. */
export interface Boom {
  x: number;
  y: number;
  size: number;
  /** موضعه على طول الخط: ينفجر حين تصله النار */
  at: number;
  look: number;
  burnt: number;
}

export const GRAIN = 6;
/** بكسلات تقطعها النار في الثانية */
const SPEED = 620;
/** ثوانٍ يبقى فيها الأثر ثم يخفت: النص تحته يعود واضحاً بسرعة */
const STAY = 2.3;
const FADE = 1.6;

const luck = Math.random;
const share = (x: number): number => Math.min(1, Math.max(0, x));

export class Stroke {
  readonly booms: Boom[] = [];
  readonly #grains: number[] = [];
  readonly #tone = luck();
  length = 0;
  fire = -60;
  lit = false;
  /** كومة تحت إصبع ثابت، من 0 إلى 1 */
  pile = 0;
  #age = 0;

  constructor(public x: number, public y: number, readonly ghost: boolean) {
    this.sow(x, y, 11);
  }

  get count(): number {
    return this.#grains.length / GRAIN;
  }

  get ink(): number {
    return 1 - share((this.#age - STAY) / FADE);
  }

  /** الحبّات كما تقرؤها البطاقة، وتكبر حين تشتعل. */
  get grains(): Float32Array {
    const data = new Float32Array(this.#grains);
    if (this.lit) for (let i = 2; i < data.length; i += GRAIN) data[i] = (data[i] ?? 0) * 1.5;
    return data;
  }

  sow(x: number, y: number, size: number): void {
    this.#grains.push(x + (luck() - 0.5) * 9, y + (luck() - 0.5) * 9, size * (0.75 + luck() * 0.75), this.length, luck(), this.#tone);
  }

  /** الجرّ السريع خط رفيع، والبطيء كومة عريضة. room ما بقي من الحبّات. */
  extend(x: number, y: number, room: number): void {
    const [dx, dy] = [x - this.x, y - this.y];
    const far = Math.hypot(dx, dy);
    if (far < 7) return;
    const count = Math.floor(far / 7);
    for (let step = 1; step <= count; step += 1) {
      this.length += far / count;
      if (step <= room) this.sow(this.x + (dx * step) / count, this.y + (dy * step) / count, Math.max(15, 40 - far * 0.35));
    }
    [this.x, this.y] = [x, y];
  }

  /** إصبع ثابت يكوّم البارود، وكلما طال كبر الانفجار. */
  heap(seconds: number, room: number): void {
    this.pile = Math.min(1, this.pile + seconds / 1.5);
    const turn = luck() * 6.283;
    const away = Math.sqrt(luck()) * 62 * this.pile;
    if (room > 1) for (const step of [0, 2]) this.sow(this.x + Math.cos(turn + step) * away, this.y + Math.sin(turn + step) * away, 20);
  }

  /** biggest أكبر نصف قطر يسعه عرض الصفحة. */
  ignite(biggest: number, look: () => number): void {
    if (this.lit) return;
    this.lit = true;
    this.booms.push({ x: this.x, y: this.y, size: Math.min(biggest, 70 + this.length * 0.22 + this.pile * 150), at: this.length, look: look(), burnt: 0 });
    for (let at = 210; at < this.length - 130; at += 230) {
      for (let i = 0; i < this.#grains.length; i += GRAIN) {
        if ((this.#grains[i + 3] ?? 0) < at) continue;
        this.booms.push({ x: this.#grains[i] ?? 0, y: (this.#grains[i + 1] ?? 0) - 6, size: 44 + luck() * 46, at, look: look(), burnt: 0 });
        break;
      }
    }
  }

  burn(seconds: number): void {
    if (!this.lit) return;
    this.fire += seconds * SPEED;
    for (const boom of this.booms) if (this.fire > boom.at) boom.burnt = share(boom.burnt + seconds / 1.15);
    if (this.fire > this.length) this.#age += seconds;
  }

  /** يخفت الآن: خط أحدث يحتاج مكانه. */
  retire(): void {
    this.lit = true;
    this.#age = Math.max(this.#age, STAY);
  }
}
