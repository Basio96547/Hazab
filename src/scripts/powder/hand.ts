/**
 * «ارسم بالبارود»: يجرّ الزائر إصبعه أو الفأرة على الورق فيُنثر خط بارود، ويرفع يده فتجري النار عليه
 * وينفجر آخره. وما دام ساكناً ترسم يد خفية خطاً كل بضع ثوانٍ، فيفهم الحركة ولا تسكن الصفحة.
 * اللوحة خلف المحتوى وتُضرب في الورق، ولا تظهر إلا وعليها خط، ولا تُنقل من مكانها وهي ظاهرة.
 */
import { Blotter } from './blotter';
import { Brush, type View } from './brush';
import { Kiln, type Bake } from './kiln';
import { showProgram } from './living';
import { Pace, touch } from './pace';
import grain from './shaders/grain.glsl?raw';
import grainVertex from './shaders/grain.vert.glsl?raw';
import { GRAIN, Stroke } from './stroke';

const TONES = [['magenta', 'orange'], ['cyan', 'violet'], ['orange', 'yellow'], ['violet', 'magenta'], ['green', 'yellow']] as const;
const MOST_GRAINS = 640;
const MOST_STROKES = 3;
/** ضلع نسيج الانفجار */
const SIDE = touch ? 300 : 460;
const root = document.documentElement;

/** لوحة الخطوط: تُوضع حيث بدأ الخط من الصفحة وتمشي معها. */
class Slate {
  readonly canvas = document.createElement('canvas');
  readonly #brush: Brush;
  readonly #kiln: Kiln;
  readonly #blotter: Blotter;
  readonly pace = new Pace();
  readonly #blooms: WebGLTexture[] = [];
  #baking: Bake | undefined;
  #strokes: Stroke[] = [];
  #width = 0;
  #height = 0;
  #top = 0;
  #looks = 0;
  #running = false;
  #last = 0;
  /** إطارات تبقى فيها مخفية بعد نقلها، فلا يظهر رسم قديم في غير مكانه */
  #settle = 0;
  /** الإصبع يمرّر الصفحة: تُرفع اللوحة، فمزجها بالصفحة أثقل ما في التمرير */
  #away = false;
  dead = false;
  /** خط تحت يد الزائر الآن، ومتى بدأ */
  held: { stroke: Stroke; since: number } | undefined;

  constructor() {
    this.canvas.className = 'slate';
    this.canvas.ariaHidden = 'true';
    const gl = this.canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('بلا WebGL2');
    this.#brush = new Brush(gl);
    this.#kiln = new Kiln(this.#brush, touch ? 32000 : 400000);
    this.#blotter = new Blotter(this.#brush, this.canvas);
    document.body.append(this.canvas);
    this.canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.#die();
    });
    addEventListener('resize', () => this.#running && this.#fit(), { passive: true });
    this.#fit();
    requestAnimationFrame(() => this.#prepare());
  }

  #die(error?: unknown): void {
    this.dead = true;
    this.canvas.remove();
    if (error) console.warn('powder:', error);
  }

  get width(): number {
    return this.#width;
  }

  get #biggest(): number {
    return Math.min(this.#width * 0.42, 260);
  }

  get #room(): number {
    return MOST_GRAINS - this.#strokes.reduce((sum, { count }) => sum + count, 0);
  }

  #fit(): void {
    const [width, height] = [innerWidth, this.canvas.clientHeight || innerHeight];
    if (width === this.#width && Math.abs(height - this.#height) < 2) return;
    [this.#width, this.#height] = [width, height];
    const scale = Math.min(devicePixelRatio || 1, touch ? 1 : 1.5, 1700 / Math.max(width, height));
    this.#blotter.resize(Math.round(width * scale), Math.round(height * scale));
  }

  /** تُخبز أشكال الانفجار قبل أول خط، شريحة في كل إطار والإصبع ساكن. */
  #prepare(): void {
    const tones = TONES[this.#blooms.length];
    if (this.dead || !tones) return;
    requestAnimationFrame(() => this.#prepare());
    if (this.pace.rolling || document.hidden) return;
    try {
      const job = this.#kiln.layer({ ratio: 1, bursts: [[0.5, 0.5, 0.4, tones[0], 50, 0, tones[1]], [0.5, 0.5, 0.36, tones[0], 34, 0]] }, SIDE, SIDE);
      if (!this.#baking && !job.ready(false)) return;
      this.#baking ??= job.start();
      if (!this.#baking.step()) return;
      this.#blooms.push(this.#baking.texture);
      this.#baking = undefined;
    } catch (error) {
      this.#die(error);
    }
  }

  #show(): void {
    this.canvas.style.visibility = this.#settle || this.#away ? 'hidden' : 'visible';
  }

  begin(x: number, y: number, ghost = false): Stroke {
    this.#fit();
    const stroke = new Stroke(x, y, ghost);
    // لمسة التمرير السابقة لم تحترق: واحدة تكفي حين يقف الإصبع
    this.#strokes = this.#away ? [stroke] : [...this.#strokes, stroke];
    if (this.#strokes.length > MOST_STROKES + 1) this.#strokes[0]?.retire();
    // لوحة عليها خطوط لا تُنقل. وإن وقع الخط الجديد خارجها رُفع ما كان عليها ونُقلت
    const above = this.#top <= scrollY || y - this.#top > this.#biggest;
    const below = this.#top >= scrollY || this.#top + this.#height - y > this.#biggest;
    if (this.#strokes.length === 1 || !above || !below) {
      this.#strokes = [stroke];
      this.#top = Math.max(0, Math.min(scrollY, document.body.offsetHeight - this.#height));
      this.canvas.style.top = `${this.#top}px`;
      this.#settle = 3;
      this.#show();
    }
    this.#run();
    return stroke;
  }

  extend(stroke: Stroke, x: number, y: number): void {
    stroke.extend(x, y, this.#room);
    this.#run();
  }

  ignite(stroke: Stroke): void {
    stroke.ignite(this.#biggest, () => (this.#looks += 1) % TONES.length);
  }

  #run(): void {
    if (this.#running || this.dead) return;
    this.#running = true;
    this.#away = false;
    this.#last = performance.now();
    this.#show();
    const frame = (now: number): void => {
      if (this.dead) return;
      try {
        this.#frame(now);
      } catch (error) {
        return this.#die(error);
      }
      if (this.#running) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  #frame(now: number): void {
    const { rolling } = this.pace;
    if (rolling !== this.#away) {
      this.#away = rolling;
      if (!rolling) this.#strokes = this.#strokes.filter(({ y }) => y > scrollY && y < scrollY + this.#height);
      this.#last = now;
      this.#show();
    }
    if (this.#away || (touch && !this.pace.due(now, true, false))) return;
    const seconds = Math.min(0.05, (now - this.#last) / 1000);
    this.#last = now;
    if (this.held && this.held.stroke.length < 24 && now - this.held.since > 180 && this.held.stroke.pile < 1) this.held.stroke.heap(seconds, this.#room);
    for (const stroke of this.#strokes) stroke.burn(seconds);
    this.#strokes = this.#strokes.filter(({ ink }) => ink > 0);
    if (!this.#strokes.length || document.hidden) {
      this.#blotter.clean();
      this.#running = false;
      this.canvas.style.visibility = 'hidden';
      return;
    }
    this.#blotter.print((ember) => this.#strokes.forEach((stroke) => this.#paint(stroke, ember)), false);
    if (this.#settle && !(this.#settle -= 1)) this.#show();
  }

  #paint(stroke: Stroke, ember: boolean): void {
    const brush = this.#brush;
    const view: View = [this.#width, this.#height];
    brush.program('grain', grain, grainVertex).use().set('view', ...view).set('top', this.#top).set('fire', stroke.fire).set('ink', stroke.ink).whole('ember', ember);
    brush.stamps(stroke.grains, GRAIN);
    for (const { x, y, size, look, burnt } of stroke.booms) {
      const bloom = this.#blooms[look];
      if (burnt <= 0 || (ember && burnt >= 1) || !bloom) continue;
      brush.quad(showProgram(brush), [x - size, y - size - this.#top, size * 2, size * 2], view).whole('ember', ember).set('burnt', burnt).set('ink', stroke.ink);
      brush.bind(bloom);
      brush.fill();
    }
  }
}

/** ليس ورقاً: كل ما يُضغط أو يُكتب فيه أو يُشغَّل. */
const CONTROLS = 'a, button, input, textarea, select, label, summary, video, audio, iframe, dialog, [popover], body > header, footer';
/** نص يُقرأ أو يُنسخ: الفأرة تحدّده ولا ترسم فوقه، إلا اسم «هضاب» نفسه. */
const TEXT = 'p, h1, h2, h3, h4, li, dt, dd, th, td, address, figcaption';
const over = ({ target }: Event, where: string): boolean => target instanceof Element && target.closest(where) !== null;

export function lendHand(): void {
  const slate = new Slate();
  const stage = document.querySelector<HTMLElement>('[data-stage]');
  let touched = -1e9;
  let rest = 0;

  const finish = (): void => {
    if (!slate.held) return;
    slate.ignite(slate.held.stroke);
    slate.held = undefined;
    touched = performance.now();
  };
  const begin = (event: PointerEvent): void => {
    touched = performance.now();
    slate.held = { stroke: slate.begin(event.pageX, event.pageY), since: touched };
  };
  addEventListener('pointerdown', (event) => {
    const mouse = event.pointerType === 'mouse';
    if (slate.dead || event.button || over(event, CONTROLS) || (mouse && over(event, TEXT) && !over(event, '[data-brand]'))) return;
    root.classList.add('touched');
    finish();
    begin(event);
  }, { passive: true });
  addEventListener('pointermove', (event) => {
    const mouse = event.pointerType === 'mouse';
    // الفأرة تنثر البارود بمجرد مرورها على أول الصفحة، بلا ضغط
    if (!slate.held && !slate.dead && mouse && over(event, '[data-stage]')) begin(event);
    if (!slate.held) return;
    touched = performance.now();
    slate.extend(slate.held.stroke, event.pageX, event.pageY);
    if (!mouse || event.buttons) return;
    clearTimeout(rest);
    if (slate.held.stroke.length > 1500) finish();
    else rest = window.setTimeout(finish, 260);
  }, { passive: true });
  // الجرّ رسم لا تحديد، وتمرير عمودي بدأ يشعل ما نُثر فلا يبقى معلّقاً
  document.addEventListener('selectstart', (event) => slate.held && event.preventDefault());
  addEventListener('pointerup', finish, { passive: true });
  addEventListener('pointercancel', finish, { passive: true });

  if (stage) haunt(slate, stage, () => performance.now() - touched > 6500);
}

/** اليد الخفية: ترسم خطاً مختلفاً كل مرة ما دام أول الصفحة ظاهراً والزائر ساكناً. */
function haunt(slate: Slate, stage: HTMLElement, idle: () => boolean): void {
  const hand = document.createElement('span');
  hand.className = 'ghost';
  hand.ariaHidden = 'true';
  document.body.append(hand);
  let seen = false;
  let turn = 0;
  new IntersectionObserver(([entry]) => (seen = entry?.isIntersecting ?? false), { rootMargin: '0px 0px -45% 0px' }).observe(stage);

  const draw = (): void => {
    if (slate.dead) return;
    window.setTimeout(draw, 7200);
    if (!seen || document.hidden || slate.held || slate.pace.rolling || !idle()) return;
    turn += 1;
    const art = (stage.querySelector('[data-brand], [data-art]') ?? stage).getBoundingClientRect();
    const wide = Math.min(art.width * 0.92, slate.width * 0.9);
    const left = art.left + (art.width - wide) / 2;
    const line = scrollY + Math.min(art.top + art.height * (0.55 + 0.2 * (turn % 3)), innerHeight * 0.86);
    const waves = 1 + (turn % 3) * 0.5;
    const tall = Math.min(64, art.height * 0.16);
    let stroke: Stroke | undefined;
    let start = 0;
    const move = (now: number): void => {
      start ||= now;
      const time = Math.min(1, (now - start) / 1250);
      // الزائر بدأ يرسم: تنسحب اليد الخفية فوراً
      if (slate.held || slate.dead || time === 1) {
        hand.classList.remove('on');
        if (stroke) slate.ignite(stroke);
        return;
      }
      const eased = time * time * (3 - 2 * time);
      const across = turn % 2 ? eased : 1 - eased;
      const x = left + wide * across;
      const y = line + Math.sin(across * Math.PI * 2 * waves + turn) * tall;
      if (stroke) slate.extend(stroke, x, y);
      else {
        stroke = slate.begin(x, y, true);
        hand.classList.add('on');
      }
      hand.style.translate = `${x}px ${y - scrollY}px`;
      // العبارة لا تخرج من حافة الشاشة حين تقترب اليد منها
      hand.style.setProperty('--lean', `${x < 95 ? 95 - x : Math.min(0, slate.width - 95 - x)}px`);
      requestAnimationFrame(move);
    };
    requestAnimationFrame(move);
  };
  window.setTimeout(draw, 3600);
}
