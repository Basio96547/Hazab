/**
 * أوراق الرسم: لوحات متلاصقة مثبتة في أماكنها من الصفحة، يحملها المتصفح مع النص في اللحظة نفسها.
 * لوحة مخفية ترسم ورقة ورقة وتسلّمها كما هي. القاعدة: لا تُنقل ورقة إلا وهي خارج الشاشة، ولا تظهر في
 * مكانها الجديد إلا بعد أن يصل رسمها. لوحة واحدة تلحق بالشاشة تجعل الرسومات تقفز على الجوال.
 */
export type Ink = OffscreenCanvas | HTMLCanvasElement;

export function createInk(): { ink: Ink; gl: WebGL2RenderingContext | null } {
  const options: WebGLContextAttributes = { antialias: false, powerPreference: 'low-power' };
  if (typeof OffscreenCanvas === 'function' && 'ImageBitmapRenderingContext' in window) {
    const ink = new OffscreenCanvas(8, 8);
    const gl = ink.getContext('webgl2', options);
    if (gl) return { ink, gl };
  }
  // Safari قبل 17 بلا WebGL في OffscreenCanvas: لوحة عادية وتُنسخ
  const ink = document.createElement('canvas');
  return { ink, gl: ink.getContext('webgl2', options) };
}

/** الورقة نصف شاشة: ثلاث تغطي الشاشة، وواحدة تنتظر فوقها وواحدة تحتها. */
const COUNT = 5;
/** إطارات تبقى فيها الورقة مخفية بعد رسمها في مكان جديد. */
const SETTLE = 3;

class Sheet {
  readonly box = document.createElement('div');
  readonly canvas = document.createElement('canvas');
  readonly #hang: () => void;
  /** ترتيبها من أول الصفحة، و-1 لم توضع بعد */
  at = -1;
  blank = true;
  stale = true;
  #wait = 0;

  constructor(ink: Ink) {
    if ('transferToImageBitmap' in ink) {
      const context = this.canvas.getContext('bitmaprenderer');
      this.#hang = () => context?.transferFromImageBitmap(ink.transferToImageBitmap());
    } else {
      const context = this.canvas.getContext('2d');
      this.#hang = () => {
        context?.clearRect(0, 0, this.canvas.width, this.canvas.height);
        context?.drawImage(ink, 0, 0);
      };
    }
    this.box.append(this.canvas);
    this.lift();
  }

  lift(): void {
    this.at = -1;
    this.box.style.visibility = 'hidden';
  }

  move(at: number, top: number): void {
    this.box.style.visibility = 'hidden';
    this.box.style.transform = `translateY(${top}px)`;
    this.at = at;
    this.blank = true;
    this.#wait = SETTLE;
  }

  settle(): void {
    if (this.blank || !this.#wait) return;
    this.#wait -= 1;
    if (!this.#wait) this.box.style.visibility = 'visible';
  }

  hang(): void {
    this.#hang();
    this.blank = this.stale = false;
  }
}

export class Sheets {
  readonly element = document.createElement('div');
  readonly #ink: Ink;
  readonly #list: Sheet[];
  #height = 1;
  /** صف زائد في كل طرف يقصّه الإطار: بلاه يظهر خط رفيع بين ورقتين */
  #edge = 0;
  #end = 1;

  constructor(ink: Ink) {
    this.#ink = ink;
    this.#list = Array.from({ length: COUNT }, () => new Sheet(ink));
    this.element.className = 'sheets';
    this.element.ariaHidden = 'true';
    this.element.append(...this.#list.map(({ box }) => box));
  }

  fit(width: number, height: number, sharpness: number, end: number): void {
    // مضاعفات 8: حدّ الورقة يقع على بكسل كامل مع كثافات الشاشات المعروفة
    const tall = Math.ceil(height / 16) * 8;
    const columns = Math.round(width * sharpness);
    const rows = Math.round(tall * sharpness);
    if (tall !== this.#height) {
      for (const sheet of this.#list) {
        sheet.lift();
        sheet.box.style.height = `${tall}px`;
      }
    }
    this.#height = tall;
    this.#edge = tall / rows;
    this.#end = end;
    this.element.style.height = `${end}px`;
    if (this.#ink.width === columns && this.#ink.height === rows + 2) return;
    this.#ink.width = columns;
    this.#ink.height = rows + 2;
    for (const { canvas } of this.#list) {
      canvas.width = columns;
      canvas.height = rows + 2;
      canvas.style.top = `${-this.#edge}px`;
      canvas.style.height = `${tall + 2 * this.#edge}px`;
    }
    this.spoil();
  }

  /** تغيّر الرسم بين هذين الموضعين. ورقة لم يتغيّر فيها شيء لا يُعاد رسمها. */
  spoil(from = -Infinity, to = Infinity): void {
    for (const sheet of this.#list) if (sheet.at * this.#height < to && (sheet.at + 1) * this.#height > from) sheet.stale = true;
  }

  /** يضع الأوراق حول الشاشة، ويظهر ما وصل رسمه. */
  follow(y: number): void {
    for (const sheet of this.#list) sheet.settle();
    const first = Math.floor(y / this.#height) - 1;
    for (let at = Math.max(0, first); at < first + COUNT && at * this.#height < this.#end; at += 1) {
      const sheet = this.#list[at % COUNT];
      if (sheet && sheet.at !== at) sheet.move(at, at * this.#height);
    }
  }

  /**
   * في كل إطار ورقة لم تُرسم بعد في مكانها (الظاهرة أولاً) كي تجهز قبل أن تصلها الشاشة، ومعها حين يحين
   * الرسم كل ما تغيّر على الشاشة. يعيد: هل رسم شيئاً؟
   */
  print(y: number, height: number, due: boolean, rolling: boolean, paint: (top: number, height: number) => void): boolean {
    const seen = ({ at }: Sheet): boolean => at * this.#height < y + height && (at + 1) * this.#height > y;
    const placed = this.#list.filter(({ at }) => at >= 0);
    const next = placed.find((sheet) => sheet.blank && seen(sheet))
      ?? placed.find(({ blank }) => blank)
      ?? placed.find((sheet) => !due && rolling && sheet.stale && !seen(sheet));
    const wet = placed.filter((sheet) => sheet === next || (due && sheet.stale && !sheet.blank && seen(sheet)));
    for (const sheet of wet) {
      paint(sheet.at * this.#height - this.#edge, this.#height + 2 * this.#edge);
      sheet.hang();
    }
    return wet.length > 0;
  }
}
