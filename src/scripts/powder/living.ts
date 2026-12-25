/**
 * رسمة لا تحترق مرة وتجمد: كل جزء يشتعل، ويبقى قليلاً، ثم يخفت وينفجر من جديد بالتناوب، فلا
 * تخلو الرسمة ولا تسكن. وحين تخرج من الشاشة تعود إلى الصفر، فتشتعل كلما رجع إليها الزائر.
 */
import type { Box, Brush, View } from './brush';
import type { Bake, Job } from './kiln';
import show from './shaders/show.glsl?raw';

interface Part {
  texture: WebGLTexture;
  keep: boolean;
  order: number;
  state: 'wait' | 'burn' | 'hold' | 'sweep' | 'fade';
  /** ما بقي من الانتظار أو البقاء بالثواني */
  left: number;
  burnt: number;
  ink: number;
  sweep: number;
  again: boolean;
}

interface Options {
  /** ثوانٍ يحترق فيها الجزء */
  burn?: number;
  /** ثوانٍ بين جزء والذي يليه في أول ظهور */
  gap?: number;
  /** تُنادى حين يكتمل الخبز أو تُحذف الرسمة قبله */
  free?: () => void;
}

const FADE = 0.9;
const SWEEP = 2.1;
const share = (value: number): number => Math.min(1, Math.max(0, value));
export const showProgram = (brush: Brush): ReturnType<Brush['program']> => brush.program('show', show);

export class Living {
  readonly #parts: Part[] = [];
  readonly #queue: Job[];
  readonly #burn: number;
  readonly #gap: number;
  readonly #moving: number;
  #free: (() => void) | undefined;
  #baking: { job: Job; bake: Bake } | undefined;

  constructor(readonly brush: Brush, jobs: Job[], { burn = 1.7, gap = 0.22, free }: Options = {}) {
    this.#queue = [...jobs];
    this.#burn = burn;
    this.#gap = gap;
    this.#free = free;
    this.#moving = Math.max(1, jobs.filter(({ keep }) => !keep).length);
  }

  get ready(): boolean {
    return this.#queue.length === 0 && !this.#baking;
  }

  /** كم احترق من الجزء الثابت: الاسم نفسه مثلاً. */
  get main(): number {
    return this.#parts.find(({ keep }) => keep)?.burnt ?? 0;
  }

  bake(rolling: boolean): void {
    if (!this.#baking) {
      if (!this.#queue[0]?.ready(rolling)) return;
      const job = this.#queue.shift();
      if (job) this.#baking = { job, bake: job.start() };
    }
    if (!this.#baking?.bake.step()) return;
    const { job, bake } = this.#baking;
    this.#baking = undefined;
    this.#parts.push(this.#fresh({ texture: bake.texture, keep: job.keep, order: this.#parts.length }));
    if (this.ready) this.#release();
  }

  #release(): void {
    this.#free?.();
    this.#free = undefined;
  }

  #fresh(part: Pick<Part, 'texture' | 'keep' | 'order'>): Part {
    return Object.assign(part, { state: 'wait' as const, left: part.order * this.#gap, burnt: 0, ink: 1, sweep: -1, again: false });
  }

  reset(): void {
    for (const part of this.#parts) this.#fresh(part);
  }

  /** بعد أول ظهور ينفجر جزء من جديد كل ثانية ونصف تقريباً، والبقية ظاهرة. */
  #stay({ keep, again, order }: Part): number {
    if (keep) return 3.2;
    return again ? Math.max(3.4, this.#moving * 1.5) : 1.4 + order * 1.5;
  }

  /** lit: هل وصلت إليها النار؟ يعيد true إن تغيّر شيء ظاهر. */
  update(seconds: number, lit: boolean): boolean {
    let moved = false;
    for (const part of this.#parts) moved = (lit ? this.#live(part, seconds) : this.#die(part, seconds)) || moved;
    return moved;
  }

  #die(part: Part, seconds: number): boolean {
    if (part.burnt === 0) return false;
    part.ink = share(part.ink - seconds / 0.6);
    if (part.ink === 0) this.#fresh(part);
    return true;
  }

  #live(part: Part, seconds: number): boolean {
    switch (part.state) {
      case 'wait':
        part.left -= seconds;
        if (part.left <= 0) Object.assign(part, { state: 'burn', burnt: 0, ink: 1 });
        return false;
      case 'burn':
        part.burnt = share(part.burnt + seconds / this.#burn);
        part.ink = 1;
        if (part.burnt === 1) Object.assign(part, { state: 'hold', left: this.#stay(part) });
        return true;
      case 'hold':
        part.left -= seconds;
        if (part.left <= 0) Object.assign(part, part.keep ? { state: 'sweep', sweep: 0 } : { state: 'fade' });
        return false;
      case 'sweep':
        part.sweep += seconds / SWEEP;
        if (part.sweep >= 1) Object.assign(part, { state: 'hold', sweep: -1, left: this.#stay(part), again: true });
        return true;
      case 'fade':
        part.ink = share(part.ink - seconds / FADE);
        if (part.ink === 0) Object.assign(part, { state: 'wait', left: 0.15, burnt: 0, again: true });
        return true;
    }
  }

  draw(box: Box, view: View, ember: boolean): void {
    const program = showProgram(this.brush);
    for (const part of this.#parts) {
      const burnt = ember && part.state !== 'burn' ? part.sweep : part.burnt;
      if (burnt <= 0 || (ember && burnt >= 1)) continue;
      this.brush.quad(program, box, view).whole('ember', ember).set('burnt', burnt).set('ink', part.ink);
      this.brush.bind(part.texture);
      this.brush.fill();
    }
  }

  dispose(): void {
    const { gl } = this.brush;
    this.#queue.length = 0;
    if (this.#baking) gl.deleteTexture(this.#baking.bake.texture);
    this.#baking = undefined;
    this.#release();
    for (const { texture } of this.#parts.splice(0)) gl.deleteTexture(texture);
  }
}
