import { calm } from '../calm';
import { Mark } from './marks';
import { Sparks } from './sparks';
import { stamps, type Front, type Stamps } from './stamps';

const EMBER = '#e2520a';

/**
 * رسمة بارود حيّة. الصورة هي الرسمة كاملة، وكل انفجار يكشف مكانه منها بالتناوب.
 * تعمل وهي ظاهرة فقط، وتبدأ من الصفر كلما خرجت كلها من الشاشة ثم رجع إليها الزائر.
 */
class PowderArt extends HTMLElement {
  readonly #canvas = document.createElement('canvas');
  readonly #context = this.#canvas.getContext('2d');
  readonly #sparks = new Sparks();
  #marks: Mark[] = [];
  #stamps: Stamps | undefined;
  #front: Front = 'out';
  #frame = 0;
  #last = 0;
  /** ألوان الرسمة مصغّرة، يؤخذ منها لون الشرر. */
  #colors: ImageData | undefined;

  connectedCallback(): void {
    const image = this.querySelector('img');
    if (calm || !image || !this.#context) return;
    this.#front = this.dataset['front'] as Front;
    const places = JSON.parse(this.dataset['marks'] ?? '[]') as [number, number, number][];
    const turns = places.map((_, index) => index / places.length).sort(() => Math.random() - 0.5);
    this.#marks = places.map(([x, y, reach], index) => new Mark(x / 100, y / 100, reach / 100, turns[index] ?? 0, places.length, this.#front === 'out' ? 2.2 : 0.7));

    let full = this.dataset['first'] === 'true';
    if (!full) this.dataset['live'] = '';
    this.append(this.#canvas);
    new ResizeObserver(() => this.#resize(image)).observe(this);
    new IntersectionObserver(async ([entry]) => {
      cancelAnimationFrame(this.#frame);
      this.#frame = 0;
      if (!entry?.isIntersecting) return;
      try {
        await image.decode();
      } catch {
        return;
      }
      this.#prepare(image);
      this.#sparks.clear();
      for (const mark of this.#marks) mark.reset(full);
      full = false;
      this.#last = performance.now();
      cancelAnimationFrame(this.#frame);
      this.#frame = requestAnimationFrame((now) => this.#tick(now, image));
    }).observe(this);
    this.addEventListener('click', (event) => this.#touch(event));
  }

  #resize({ naturalWidth }: HTMLImageElement): void {
    const { clientWidth, clientHeight } = this;
    if (!clientWidth) return;
    // لا فائدة من نقاط أكثر مما في الصورة نفسها
    const scale = Math.max(1, Math.min(devicePixelRatio, (naturalWidth || clientWidth) / clientWidth));
    const width = Math.round(clientWidth * scale);
    const height = Math.round(clientHeight * scale);
    if (this.#canvas.width === width && this.#canvas.height === height) return;
    this.#canvas.width = width;
    this.#canvas.height = height;
  }

  #prepare(image: HTMLImageElement): void {
    this.#resize(image);
    this.#stamps ??= stamps(this.#front);
    if (this.#colors) return;
    const small = document.createElement('canvas');
    small.width = 64;
    small.height = 64;
    const context = small.getContext('2d', { willReadFrequently: true });
    context?.drawImage(image, 0, 0, 64, 64);
    this.#colors = context?.getImageData(0, 0, 64, 64);
  }

  #color(x: number, y: number): string {
    const { width, height } = this.#canvas;
    const at = (Math.floor((y / height) * 64) * 64 + Math.floor((x / width) * 64)) * 4;
    const [red, green, blue, alpha] = this.#colors?.data.subarray(at, at + 4) ?? [];
    return alpha && alpha > 120 ? `rgb(${red} ${green} ${blue})` : EMBER;
  }

  #burst(mark: Mark): void {
    const { width, height } = this.#canvas;
    const reach = mark.reach * width;
    for (let i = 0; i < 26; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      if (this.#front === 'out') {
        const speed = reach * (1.6 + Math.random() * 1.6);
        const x = mark.x * width;
        const y = mark.y * height;
        const color = this.#color(x + Math.cos(angle) * reach * 0.7, y + Math.sin(angle) * reach * 0.7);
        this.#sparks.add(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, color);
      } else {
        const up = this.#front === 'up' ? -1 : 1;
        const x = (mark.x + (Math.random() - 0.5) * mark.reach) * width;
        this.#sparks.add(x, mark.y * height + up * height * 0.06, Math.cos(angle) * reach * 0.5, up * height * (0.5 + Math.random() * 1.6), this.#color(x, height * 0.5));
      }
    }
  }

  /** لمسة الزائر تفجّر أقرب مكان. */
  #touch(event: MouseEvent): void {
    const box = this.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    const far = (mark: Mark): number => Math.hypot((mark.x - x) * box.width, this.#front === 'out' ? (mark.y - y) * box.height : 0);
    const [nearest] = this.#marks.toSorted((a, b) => far(a) - far(b));
    if (!nearest || !this.#frame) return;
    nearest.ignite();
    this.#burst(nearest);
  }

  #stamp(context: CanvasRenderingContext2D, stamp: HTMLCanvasElement, mark: Mark, grown = mark.size): void {
    const { width, height } = this.#canvas;
    const reach = mark.reach * width;
    const x = mark.x * width;
    const y = mark.y * height;
    if (this.#front === 'out') {
      const size = reach * grown;
      context.drawImage(stamp, x - size, y - size, size * 2, size * 2);
      return;
    }
    // العمود أطول من الرسمة قليلاً كي تخرج حافته المسنّنة منها
    const length = height * 1.3 * grown;
    context.save();
    context.translate(x, y);
    if (this.#front === 'up') context.scale(1, -1);
    context.drawImage(stamp, -reach, 0, reach * 2, length);
    if (this.#front === 'up') context.drawImage(stamp, 0, 0, stamp.width, 1, -reach, -height * 0.1, reach * 2, height * 0.1 + 1);
    context.restore();
  }

  #tick(now: number, image: HTMLImageElement): void {
    const context = this.#context;
    if (!context || !this.#stamps) return;
    const seconds = Math.min(0.05, (now - this.#last) / 1000);
    this.#last = now;
    const { width, height } = this.#canvas;
    context.clearRect(0, 0, width, height);
    for (const mark of this.#marks) {
      if (mark.step(seconds)) this.#burst(mark);
      if (mark.burnt && this.#front !== 'out') {
        // العمود يخفت ولا يختفي، وإلا بان مكانه مقصوصاً بين جيرانه
        context.globalAlpha = 0.4;
        this.#stamp(context, this.#stamps.shape, mark, 1);
      }
      if (mark.size === 0 || mark.strength === 0) continue;
      context.globalAlpha = mark.strength;
      this.#stamp(context, this.#stamps.shape, mark);
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-in';
    context.drawImage(image, 0, 0, width, height);
    context.globalCompositeOperation = 'source-atop';
    for (const mark of this.#marks) {
      if (mark.heat === 0) continue;
      context.globalAlpha = mark.heat;
      this.#stamp(context, this.#stamps.glow, mark);
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
    this.#sparks.draw(context, seconds, width / this.clientWidth);
    this.dataset['live'] = '';
    this.#frame = requestAnimationFrame((next) => this.#tick(next, image));
  }
}

customElements.define('powder-art', PowderArt);
