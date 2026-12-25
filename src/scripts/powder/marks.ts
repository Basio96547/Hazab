/** عمر انفجار واحد: يشتعل، ويثبت، ويخفت، ثم ينفجر من جديد. الأوقات بالثواني. */
const GROW = 1.3;
const FADE = 1.5;
const GAP = 0.3;

export class Mark {
  readonly #every: number;
  #age = 0;
  #hold = 0;
  #burnt = false;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly reach: number,
    /** دوره بين جيرانه، من صفر إلى واحد. */
    readonly turn: number,
    count: number,
    /** مدة اشتعال الرسمة كلها أول مرة. */
    readonly spread: number,
  ) {
    this.#every = Math.max(8, count * 1.8);
  }

  /** من الصفر: تشتعل كلها تباعاً ثم تتناوب. أو كاملة من البداية ثم تتناوب. */
  reset(full: boolean): void {
    this.#burnt = full;
    this.#age = full ? GROW : -this.turn * this.spread;
    this.#hold = 1.5 + this.turn * this.#every;
  }

  ignite(): void {
    this.#age = 0;
    this.#hold = this.#every;
  }

  /** يرجع true في اللحظة التي يبدأ فيها الانفجار. */
  step(seconds: number): boolean {
    const before = this.#age;
    this.#age += seconds;
    this.#burnt ||= this.#age >= GROW;
    if (this.#age > GROW + this.#hold + FADE + GAP) {
      this.ignite();
      return true;
    }
    return before < 0 && this.#age >= 0;
  }

  /** اشتعل مرة على الأقل منذ ظهور الرسمة. */
  get burnt(): boolean {
    return this.#burnt;
  }

  /** كم وصل من مداه: سريع في أوله ثم يهدأ. */
  get size(): number {
    return this.#age <= 0 ? 0 : 1 - (1 - Math.min(1, this.#age / GROW)) ** 3;
  }

  get strength(): number {
    return Math.min(1, Math.max(0, 1 - (this.#age - GROW - this.#hold) / FADE));
  }

  get heat(): number {
    return this.#age <= 0 ? 0 : Math.max(0, 1 - this.#age / GROW);
  }
}
