/**
 * الصفحة أولاً والرسم بعدها: يبدأ الجهاز بدقة متوسطة، ويصعد وهو ساكن إن كان قادراً، وينزل إن
 * ثقل عليه. ومع حركة الإصبع تقل الرسمات على غير القادر.
 */
const STEPS = [[2, 31], [1.6, 31], [1.3, 31], [1, 31], [0.8, 47], [0.65, 64]] as const;
/** الدرجة التي لم يثبت جهازها أنه قادر */
const PLAIN = 3;
const REST = 160;

export const touch = matchMedia('(pointer: coarse)').matches;

export class Pace {
  #best = touch ? 0 : 1;
  #step = touch ? PLAIN : 1;
  #moved = -1e9;
  #last = 0;
  #drew = 0;
  /** أسرع إطار شوهد هو إيقاع الشاشة نفسها، فوضع توفير الطاقة ليس ضعفاً */
  #beat = 34;
  #count = 0;
  #late = 0;

  constructor() {
    addEventListener('scroll', () => (this.#moved = performance.now()), { passive: true, capture: true });
  }

  /** إصبع يمرّر الصفحة. الحاسوب يرسم أثناء التمرير كما وهو ساكن. */
  get rolling(): boolean {
    return touch && performance.now() - this.#moved < REST;
  }

  /** بكسلات الرسم لكل بكسل صفحة. */
  get sharpness(): number {
    return Math.min(devicePixelRatio || 1, this.#now[0]);
  }

  get #now(): readonly [number, number] {
    return STEPS[this.#step] ?? STEPS[PLAIN];
  }

  /** يُنادى كل إطار: هل حان وقت رسمة؟ busy إطار فيه خبز فلا يُحكم به، وquiet لا شيء يتغيّر إلا الشرارة. */
  due(now: number, busy: boolean, quiet: boolean): boolean {
    const gap = now - this.#last;
    this.#last = now;
    if (gap > 5 && gap < 400) {
      this.#beat = Math.max(16.7, Math.min(this.#beat, gap));
      if (this.rolling || busy) this.#count = this.#late = 0;
      else this.#judge(gap);
    }
    const wait = this.rolling && this.#step >= PLAIN ? 80 : !this.rolling && quiet ? 64 : this.#now[1];
    if (now - this.#drew < wait) return false;
    this.#drew = now;
    return true;
  }

  /** يصعد درجة كل ثانية ونصف سلسة، ولا يعود إلى درجة أثقلته. */
  #judge(gap: number): void {
    if (gap > this.#beat * 1.6) this.#late += 1;
    this.#count += 1;
    if (this.#count < 90) return;
    if (this.#late > 20 && this.#step < STEPS.length - 1) this.#best = this.#step += 1;
    else if (this.#late < 4 && this.#step > this.#best) this.#step -= 1;
    this.#count = this.#late = 0;
  }
}
