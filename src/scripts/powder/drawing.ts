import type { Box } from './brush';
import type { Bounds, Kiln } from './kiln';
import { Living } from './living';
import { touch } from './pace';
import { scenes, type SceneName } from './scenes';

const BRAND = 'هضاب';
export type Kind = 'word' | '800' | SceneName;

/** الكلمة كما يرسمها المتصفح في عنوان الصفحة، بمواضع داخل رسمتها. */
interface Word {
  size: number;
  /** نهاية السطر من اليمين، وخط الأساس */
  right: number;
  base: number;
  box: { left: number; right: number; top: number; bottom: number };
}

/** رسمة في مكانها من الصفحة: تقيس نفسها، وتطلب خبزها، وتعرف هل هي على الشاشة. */
export class Drawing {
  readonly kind: Kind;
  x = 0;
  y = 0;
  width = 0;
  height = 0;
  /** تغيّر مقاسها فتُخبز من جديد */
  stale = true;
  shown = false;
  living: Living | undefined;
  #baked = [0, 0];

  constructor(readonly element: HTMLElement, readonly brand: HTMLElement | null) {
    this.kind = element.dataset['powder'] as Kind;
  }

  get bottom(): number {
    return this.y + this.height;
  }

  get done(): boolean {
    return !this.stale && (this.living?.ready ?? true);
  }

  measure(): void {
    const box = this.element.getBoundingClientRect();
    [this.x, this.y, this.width, this.height] = [box.left, box.top + scrollY, box.width, box.height];
    const [width = 0, height = 0] = this.#baked;
    if (Math.abs(width - this.width) > 2 || Math.abs(height - this.height) > 60) this.stale = true;
  }

  /** بُعدها عن الشاشة، وصفر إن كانت عليها. */
  away(y: number, screen: number): number {
    return Math.max(0, this.y - y - screen, y - this.bottom);
  }

  at(top: number): Box {
    return [this.x, this.y - top, this.width, this.height];
  }

  point(x: number, y: number): [number, number] {
    return [this.x + this.width * x, this.y + this.height * y];
  }

  /** من مقاييس الخط وصندوق السطر، فيقع البارود على حبر العنوان نفسه. */
  word(): Word | undefined {
    const line = this.brand?.getClientRects()[0];
    const context = document.createElement('canvas').getContext('2d');
    if (!this.brand || !line || !context) return undefined;
    const size = parseFloat(getComputedStyle(this.brand).fontSize);
    write(context, size);
    const text = context.measureText(BRAND);
    const right = line.right - this.x;
    const base = line.top + scrollY - this.y + (line.height + text.fontBoundingBoxAscent - text.fontBoundingBoxDescent) / 2;
    return {
      size,
      right,
      base,
      box: { left: right - text.actualBoundingBoxLeft, right: right + text.actualBoundingBoxRight, top: base - text.actualBoundingBoxAscent, bottom: base + text.actualBoundingBoxDescent },
    };
  }

  prepare(kiln: Kiln, sharpness: number): void {
    this.dispose();
    this.stale = false;
    this.#baked = [this.width, this.height];
    const long = Math.max(this.width, this.height);
    const scale = touch ? Math.min(devicePixelRatio || 1, 1.5, 620 / long) : Math.min(sharpness, 1500 / long);
    const size = (value: number, share = 1): number => Math.max(8, Math.round(value * scale * share));
    const [width, height] = [size(this.width), size(this.height)];
    if (this.kind === 'word') this.living = this.#burnWord(kiln, width, height);
    else if (this.kind === '800') this.living = new Living(kiln.brush, [kiln.number('800', 800, width, height)], { burn: 2.6 });
    else this.living = new Living(kiln.brush, kiln.scene(scenes[this.kind], width, height));
  }

  #burnWord(kiln: Kiln, width: number, height: number): Living | undefined {
    const word = this.word();
    if (!word) return undefined;
    const { box } = word;
    const letters = (w: number, h: number): HTMLCanvasElement => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (context) {
        context.scale(w / this.width, h / this.height);
        write(context, word.size);
        context.fillStyle = '#fff';
        context.fillText(BRAND, word.right, word.base);
      }
      return canvas;
    };
    const bounds: Bounds = [box.left / this.width, 1 - box.bottom / this.height, box.right / this.width, 1 - box.top / this.height];
    const soft = Math.min(1, (touch ? 620 : 900) / Math.max(width, height));
    const { jobs, free } = kiln.word(letters, [width, height], [Math.round(width * soft), Math.round(height * soft)], (box.bottom - box.top) / this.height, bounds);
    return new Living(kiln.brush, jobs, { burn: 2, gap: 0.3, free });
  }

  dispose(): void {
    this.living?.dispose();
    this.living = undefined;
  }
}

function write(context: CanvasRenderingContext2D, size: number): void {
  context.direction = 'rtl';
  context.textAlign = 'right';
  context.font = `${size}px Hazab`;
}
