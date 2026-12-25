/**
 * مشهد الرئيسية الحي: ورق، وفتيل يشعل رسمة بعد رسمة مع التمرير، ثم يحترق الورق في الختام فيظهر
 * الفيديو تحته. لا نص هنا ولا شيء يحجب المحتوى: بلا هذا المشهد تظهر الرسومات صوراً ساكنة في أماكنها.
 */
import { Brush, type View } from './brush';
import { Drawing } from './drawing';
import { Fuse } from './fuse';
import { Kiln } from './kiln';
import { Pace, touch } from './pace';
import hole from './shaders/hole.glsl?raw';
import paper from './shaders/paper.glsl?raw';
import { createInk, Sheets, type Ink } from './sheets';

const share = (x: number): number => Math.min(1, Math.max(0, x));
/** بكسلات تُخبز في الإطار الواحد */
const SLICE = touch ? 32000 : 800000;

export class Stage {
  readonly #ink: Ink;
  readonly #brush: Brush;
  readonly #kiln: Kiln;
  readonly #sheets: Sheets;
  readonly #fuse: Fuse;
  readonly #pace = new Pace();
  readonly #paper: WebGLTexture;
  readonly #brand = document.querySelector<HTMLElement>('[data-brand]');
  readonly #finale = document.querySelector<HTMLElement>('[data-finale]');
  readonly #drawings: Drawing[];
  readonly #watcher = new ResizeObserver(() => this.#layout());
  #stopped = false;

  #width = 0;
  #height = 0;
  #sharpness = 1;
  #end = 1;
  #finaleTop: number | undefined;

  /** طول ما احترق من الفتيل، ومقدار ما احترق من الورق */
  #head = 0;
  #open = 0;
  #last = 0;
  #begun = 0;
  /** متى اكتمل احتراق الاسم: بعده ينزل الفتيل منه */
  #named = 0;
  /** آخر ما تحرك على الورق غير الشرارة */
  #busy = 0;
  #baking = false;
  /** الإطار السابق رسم على الورق */
  #drew = false;

  static async light(): Promise<void> {
    const { ink, gl } = createInk();
    if (!gl) throw new Error('بلا WebGL2');
    const texture = new Image();
    // الورقة نفسها التي خلف الصفحة، بعنوانها كما كتبه الـCSS
    texture.src = /url\("(.+?)"\)/.exec(getComputedStyle(document.body).backgroundImage)?.[1] ?? '';
    await Promise.all([document.fonts.load('400 80px Hazab', 'هضاب'), document.fonts.load('800 80px MiSans', '800'), texture.decode()]);
    new Stage(ink, gl, texture).#run();
  }

  private constructor(ink: Ink, gl: WebGL2RenderingContext, texture: HTMLImageElement) {
    this.#ink = ink;
    this.#brush = new Brush(gl);
    this.#kiln = new Kiln(this.#brush, SLICE);
    this.#paper = this.#brush.picture(texture, { repeat: true });
    this.#fuse = new Fuse(this.#brush);
    this.#sheets = new Sheets(ink);
    this.#drawings = [...document.querySelectorAll<HTMLElement>('[data-powder]')].map((element) => new Drawing(element, this.#brand));
    ink.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.#stop();
    });
  }

  #run(): void {
    document.body.prepend(this.#sheets.element);
    this.#guard(() => this.#layout());
    this.#watcher.observe(document.body);
    addEventListener('resize', () => this.#guard(() => this.#layout()), { passive: true });
    addEventListener('scroll', () => this.#wake(), { passive: true });
    const frame = (now: number): void => {
      if (this.#stopped) return;
      requestAnimationFrame(frame);
      if (!document.hidden) this.#guard(() => this.#frame(now));
    };
    requestAnimationFrame(frame);
  }

  /** أي عطل يعيد الصور الساكنة. */
  #guard(job: () => void): void {
    if (this.#stopped) return;
    try {
      job();
    } catch (error) {
      this.#stop();
      console.warn('powder:', error);
    }
  }

  #stop(): void {
    this.#stopped = true;
    this.#watcher.disconnect();
    this.#sheets.element.remove();
    this.#brand?.classList.remove('burnt');
    document.documentElement.classList.remove('live', 'night');
  }

  #wake(): void {
    this.#busy = performance.now();
  }

  #layout(): void {
    const { element } = this.#sheets;
    // بلا ارتفاع مكتوب تأخذ الحاوية ارتفاع الشاشة من الـCSS
    element.style.height = '';
    [this.#width, this.#height] = [element.clientWidth, element.clientHeight];
    if (!this.#width || !this.#height) return;
    this.#end = Math.floor(document.body.getBoundingClientRect().bottom + scrollY);
    this.#fit();
    this.#sheets.spoil();
    for (const drawing of this.#drawings) drawing.measure();
    this.#finaleTop = this.#finale ? this.#finale.getBoundingClientRect().top + scrollY : undefined;
    this.#fuse.lay(this.#drawings, { width: this.#width, screen: this.#height, finale: this.#finaleTop });
    this.#wake();
  }

  #fit(): void {
    this.#sharpness = this.#pace.sharpness;
    this.#sheets.fit(this.#width, this.#height, this.#sharpness, this.#end);
  }

  #frame(now: number): void {
    const y = scrollY;
    this.#sheets.follow(y);
    const { rolling } = this.#pace;
    const waiting = this.#waiting(y, rolling);
    // على جهاز بطيء يحين الرسم في كل إطار، فيتناوبان كي لا تتأخر رسمة لم تُخبز
    const due = this.#pace.due(now, this.#baking, now - this.#busy > 1200) && !(this.#drew && waiting);
    if (due) {
      if (this.#pace.sharpness !== this.#sharpness) this.#fit();
      this.#move(now, y);
    }
    this.#drew = this.#sheets.print(y, this.#height, due, rolling, (top, height) => this.#paint(top, height)) || due;
    // إطار للرسم وإطار للخبز، لا الاثنان معاً
    this.#baking = !this.#drew && waiting !== undefined;
    if (waiting && !this.#drew) this.#bake(waiting, rolling);
  }

  /** أقرب رسمة لم تكتمل. ومع التمرير لا يُخبز إلا ما يوشك أن يظهر. */
  #waiting(y: number, rolling: boolean): Drawing | undefined {
    const away = (drawing: Drawing): number => drawing.away(y, this.#height);
    const [next] = this.#drawings.filter(({ done }) => !done).sort((a, b) => away(a) - away(b));
    return next && rolling && (away(next) > this.#height * 0.8 || next.kind === '800') ? undefined : next;
  }

  #bake(drawing: Drawing, rolling: boolean): void {
    if (drawing.stale) {
      drawing.prepare(this.#kiln, this.#sharpness);
      this.#sheets.spoil(drawing.y, drawing.bottom);
    }
    drawing.living?.bake(rolling);
  }

  #move(now: number, y: number): void {
    const seconds = Math.min(0.12, (now - this.#last) / 1000);
    this.#last = now;
    this.#begun ||= now;
    this.#burnFuse(seconds, now, y);
    for (const drawing of this.#drawings) this.#moveDrawing(drawing, seconds, now, y);
    this.#burnPaper(y);
  }

  #find(kind: Drawing['kind']): Drawing | undefined {
    return this.#drawings.find((drawing) => drawing.kind === kind);
  }

  #burnFuse(seconds: number, now: number, y: number): void {
    const word = this.#find('word');
    const burnt = (word?.living?.main ?? 0) > 0.86;
    this.#brand?.classList.toggle('burnt', burnt);
    if (burnt) this.#named ||= now;
    // رأس الفتيل عند ثلثي الشاشة تقريباً، وينخفض عند الدخان كي يشتعل والرسمة كلها ظاهرة
    const past = (y - (this.#find('smoke')?.y ?? -1e9)) / this.#height;
    const dip = 0.2 * share(past * 2 + 1.2) * share(1.6 - past / 0.8);
    const line = 0.64 + 0.1 * share(y / Math.max(1, this.#end - this.#height)) + dip;
    let goal = this.#fuse.reach(y + this.#height * line);
    if (y < 6 && word) goal *= this.#named ? share((now - this.#named) / 2400) : 0;
    const from = this.#head;
    this.#head += (goal - from) * (1 - Math.exp(-seconds * 4.5));
    if (Math.abs(goal - this.#head) > 2) this.#wake();
    this.#sheets.spoil(...this.#fuse.touched(from, this.#head));
  }

  #moveDrawing(drawing: Drawing, seconds: number, now: number, y: number): void {
    const { living } = drawing;
    if (!living) return;
    const seen = drawing.away(y, this.#height) === 0;
    if (!seen) {
      if (!drawing.shown) return;
      // خرجت كلها من الشاشة: تعود إلى الصفر فتشتعل من جديد حين يرجع إليها الزائر
      living.reset();
    } else {
      const lit = drawing.kind === 'word' ? now - this.#begun > 300 : this.#head >= this.#fuse.lights(drawing);
      if (!living.update(seconds, lit)) return;
      this.#wake();
    }
    drawing.shown = seen;
    this.#sheets.spoil(drawing.y, drawing.bottom);
  }

  #burnPaper(y: number): void {
    if (this.#finaleTop === undefined || !this.#finale) return;
    const open = share((y + this.#height * 0.55 - this.#finaleTop) / (this.#height * 0.62));
    if (open !== this.#open || (open > 0 && open < 1)) this.#sheets.spoil();
    if (open > 0 !== this.#open > 0) this.#finale.dispatchEvent(new CustomEvent('powder:open', { detail: open > 0 }));
    this.#open = open;
    document.documentElement.classList.toggle('night', open > 0.72);
  }

  /** يرسم من الصفحة ورقة تبدأ عند top. */
  #paint(top: number, height: number): void {
    const brush = this.#brush;
    const view: View = [this.#width, height];
    brush.gl.viewport(0, 0, this.#ink.width, this.#ink.height);
    brush.gl.disable(brush.gl.BLEND);
    brush.clear(0, 0, 0, 0);
    if (this.#open >= 1) return;

    brush.bind(this.#paper);
    brush.quad(brush.program('paper', paper), [0, 0, ...view], view).set('top', top);
    brush.fill();
    brush.multiply();
    this.#fuse.draw(view, top, this.#head);
    const here = this.#drawings.filter((drawing) => drawing.y <= top + height && drawing.bottom >= top);
    for (const drawing of here) drawing.living?.draw(drawing.at(top), view, false);
    brush.above();
    for (const drawing of here) drawing.living?.draw(drawing.at(top), view, true);
    if (this.#head > 1 && this.#open < 0.5) this.#fuse.drawSpark(view, top, this.#head, this.#last / 1000);
    if (this.#open > 0) this.#paintHole(view, top);
  }

  #paintHole(view: View, top: number): void {
    const brush = this.#brush;
    const { x, y } = this.#fuse.end;
    for (const ember of [false, true]) {
      if (ember) brush.above();
      else brush.multiply();
      brush.quad(brush.program('hole', hole), [0, 0, ...view], view)
        .set('top', top)
        .set('open', this.#open)
        .set('now', this.#last / 1000)
        .set('size', Math.max(this.#width, this.#height))
        .set('center', x, y)
        .whole('ember', ember);
      brush.fill();
    }
  }
}
