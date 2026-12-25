/**
 * يخبز الرسمة في نسيج: اللون في RGB ولحظة الاحتراق في A. الحساب الثقيل مرة واحدة، شريحة
 * في كل إطار كي لا يتجمّد التمرير، ثم تُعرض الرسمة بقراءة نسيجها.
 */
import type { Brush, Program } from './brush';
import { layers, pack, type Layer, type Packed, type Scene } from './scenes';
import burst from './shaders/burst.glsl?raw';
import bursts from './shaders/bursts.glsl?raw';
import curtains from './shaders/curtain.glsl?raw';
import hills from './shaders/hills.glsl?raw';
import mark from './shaders/mark.glsl?raw';
import markVertex from './shaders/mark.vert.glsl?raw';
import rings from './shaders/rings.glsl?raw';
import scene from './shaders/scene.glsl?raw';
import smoke from './shaders/smoke.glsl?raw';
import trails from './shaders/trails.glsl?raw';
import waves from './shaders/waves.glsl?raw';
import word from './shaders/word.glsl?raw';

export interface Bake {
  texture: WebGLTexture;
  /** يخبز شريحة، ويعيد true حين تكتمل الرسمة. */
  step(): boolean;
  /** تُركت قبل أن تكتمل. */
  cancel(): void;
}
export interface Job {
  /** جزء لا يختفي: يمر عليه الجمر ولا يُمحى */
  keep: boolean;
  /** هل ترجمت البطاقة برنامجه؟ ومع التمرير لا يُخبز إلا ببرنامج رسم من قبل. */
  ready(rolling: boolean): boolean;
  start(): Bake;
}
/** حدود الكلمة داخل رسمتها، من 0 إلى 1 من أسفل اليسار. */
export type Bounds = [left: number, bottom: number, right: number, top: number];
export type Letters = (width: number, height: number) => HTMLCanvasElement;

const code: Record<Packed['kind'], string> = { hills, waves, rings, trails, curtains, smoke, bursts };

export class Kiln {
  readonly #used = new Set<Program>();

  /** area بكسلات الشريحة الواحدة */
  constructor(readonly brush: Brush, readonly area: number) {}

  #job(keep: boolean, program: Program, width: number, height: number, paint: (program: Program) => void): Job {
    return {
      keep,
      ready: (rolling) => (!rolling || this.#used.has(program)) && program.ready,
      start: () => this.#bake(width, height, () => {
        this.#used.add(program);
        paint(program);
      }),
    };
  }

  #bake(width: number, height: number, paint: () => void): Bake {
    const { gl } = this.brush;
    const texture = this.brush.texture(width, height);
    const frame = gl.createFramebuffer();
    const rows = Math.max(1, Math.ceil(this.area / width));
    let y = 0;
    return {
      texture,
      step: () => {
        // النسيج لا يبقى مربوطاً للقراءة وهو يُرسم
        this.brush.bind(null, 1);
        this.brush.bind(null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.viewport(0, 0, width, height);
        gl.disable(gl.BLEND);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, y, width, rows);
        paint();
        gl.disable(gl.SCISSOR_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        y += rows;
        if (y < height) return false;
        gl.deleteFramebuffer(frame);
        this.brush.bind(texture);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        return true;
      },
      cancel: () => {
        gl.deleteFramebuffer(frame);
        gl.deleteTexture(texture);
      },
    };
  }

  /** المشهد أجزاءً يحترق كل منها في وقته. */
  scene(scene: Scene, width: number, height: number): Job[] {
    return layers(scene).map((layer) => this.layer(layer, width, height));
  }

  layer(layer: Layer, width: number, height: number): Job {
    const parts = pack(layer);
    const kinds = parts.map(({ kind }) => kind);
    const calls = kinds.map((kind) => `${kind}(p, v, paper, time);`).join('\n');
    const program = this.brush.program(
      `scene ${kinds.join(' ')}`,
      `${burst}${scene}${kinds.map((kind) => code[kind]).join('')}
      void main() {
        vec2 p = vec2(v.x * ratio, v.y);
        vec3 paper = vec3(1.);
        float time = 1.;
        ${calls}
        color = finish(p, paper, time);
      }`,
    );
    return this.#job(Boolean(layer.keep), program, width, height, () => {
      this.brush.quad(program)
        .set('ratio', width / height)
        .set('margin', layer.smoke ? 0.09 : 0.06)
        .set('wide', layer.curtains?.[0]?.[4] === 0 ? 1 : 0);
      for (const { kind, count, lists } of parts) {
        program.whole(`${kind.replace(/s$/, '')}Count`, count);
        for (const [name, size, values] of lists) program.list(name, size, values);
      }
      this.brush.fill();
    });
  }

  /** الكلمة أولاً وحدها، ثم ستة انفجارات ملوّنة خلفها بدقة أقل: لا تفاصيل دقيقة فيها. */
  word(letters: Letters, [width, height]: [number, number], [softWidth, softHeight]: [number, number], high: number, bounds: Bounds): { jobs: Job[]; free: () => void } {
    const { brush } = this;
    const { gl } = brush;
    const program = brush.program('word', burst + word);
    let mold: { near: WebGLTexture; mask: WebGLTexture } | undefined;
    const paint = (part: number, w: number, h: number) => (): void => {
      mold ??= { near: outlineTexture(brush, letters, width / height), mask: brush.picture(letters(width, height), { flip: true }) };
      brush.quad(program).set('ratio', w / h).set('high', high).set('bounds', ...bounds).whole('part', part).whole('near', 0).whole('mask', 1);
      brush.bind(mold.mask, 1);
      brush.bind(mold.near);
      brush.fill();
    };
    return {
      jobs: [
        this.#job(true, program, width, height, paint(6, width, height)),
        ...[0, 1, 2, 3, 4, 5].map((part) => this.#job(false, program, softWidth, softHeight, paint(part, softWidth, softHeight))),
      ],
      free: () => {
        if (!mold) return;
        gl.deleteTexture(mold.near);
        gl.deleteTexture(mold.mask);
        mold = undefined;
      },
    };
  }

  /** رقم مكتوب بعدد مطابق له من آثار البارود. */
  number(label: string, count: number, width: number, height: number): Job {
    const program = this.brush.program('mark', mark, markVertex);
    let marks: Float32Array | undefined;
    return this.#job(true, program, width, height, () => {
      marks ??= scatter(label, count, width, height);
      this.brush.clear(1, 1, 1, 1);
      program.use().set('view', width, height);
      this.brush.multiply();
      this.brush.gl.blendFuncSeparate(this.brush.gl.DST_COLOR, this.brush.gl.ZERO, this.brush.gl.ONE, this.brush.gl.ZERO);
      this.brush.stamps(marks, 4);
      this.brush.gl.disable(this.brush.gl.BLEND);
    });
  }
}

/**
 * لكل نقطة أقرب نقطة على حافة الحرف وبُعدها، فتخرج منها أشعة البارود عمودية على الحرف.
 * تمر على الصورة مرتين، وتأخذ كل نقطة أقرب ما وجدته جاراتها.
 */
function outlineTexture(brush: Brush, letters: Letters, ratio: number): WebGLTexture {
  const height = 300;
  const width = Math.max(8, Math.round(height * ratio));
  const pixels = letters(width, height).getContext('2d')?.getImageData(0, 0, width, height).data;
  if (!pixels) throw new Error('لم تُرسم الكلمة');
  const dx = new Float32Array(width * height).fill(9e3);
  const dy = new Float32Array(width * height).fill(9e3);
  const inside = (i: number): boolean => (pixels[i * 4 + 3] ?? 0) > 127;
  const each = (from: number, to: number, job: (at: number) => void): void => {
    const way = from < to ? 1 : -1;
    for (let at = from; at !== to; at += way) job(at);
  };
  each(1, height - 1, (y) => each(1, width - 1, (x) => {
    const i = y * width + x;
    if (inside(i) && !(inside(i - 1) && inside(i + 1) && inside(i - width) && inside(i + width))) dx[i] = dy[i] = 0;
  }));
  const ask = (i: number, x: number, y: number): void => {
    const other = i + y * width + x;
    const a = (dx[other] ?? 9e3) + x;
    const b = (dy[other] ?? 9e3) + y;
    if (a * a + b * b < (dx[i] ?? 0) ** 2 + (dy[i] ?? 0) ** 2) {
      dx[i] = a;
      dy[i] = b;
    }
  };
  for (const way of [-1, 1]) {
    const [top, bottom] = way < 0 ? [1, height - 1] : [height - 2, 0];
    const [near, far] = way < 0 ? [1, width - 1] : [width - 2, 0];
    each(top, bottom, (y) => {
      each(near, far, (x) => {
        const i = y * width + x;
        ask(i, way, 0);
        ask(i, 0, way);
        ask(i, way, way);
        ask(i, -way, way);
      });
      each(far + way, near + way, (x) => ask(y * width + x, -way, 0));
    });
  }
  const data = new Float32Array(width * height * 4);
  each(0, height, (y) => each(0, width, (x) => {
    const i = y * width + x;
    const [a, b] = [(dx[i] ?? 0) / height, (dy[i] ?? 0) / height];
    data.set([a, -b, Math.hypot(a, b), 0], ((height - 1 - y) * width + x) * 4);
  }));
  return brush.texture(width, height, data);
}

/** مواضع الآثار داخل حروف الرقم، متباعدة بالتساوي ومتشابهة في كل زيارة. */
function scatter(label: string, count: number, width: number, height: number): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('لم يُرسم الرقم');
  const measure = (size: number): TextMetrics => {
    context.font = `800 ${size}px MiSans, sans-serif`;
    return context.measureText(label);
  };
  const tall = ({ actualBoundingBoxAscent, actualBoundingBoxDescent }: TextMetrics): number => actualBoundingBoxAscent + actualBoundingBoxDescent;
  const trial = measure(100);
  const text = measure(100 * Math.min((width * 0.94) / trial.width, (height * 0.86) / tall(trial)));
  context.textAlign = 'center';
  context.fillText(label, width / 2, height / 2 + (text.actualBoundingBoxAscent - text.actualBoundingBoxDescent) / 2);
  const pixels = context.getImageData(0, 0, width, height).data;
  let area = 0;
  for (let i = 3; i < pixels.length; i += 4) if ((pixels[i] ?? 0) > 127) area += 1;
  if (!area) throw new Error('لم يُرسم الرقم');

  let seed = 7;
  const luck = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const somewhere = (): [number, number] => {
    for (;;) {
      const x = Math.floor(luck() * width);
      const y = Math.floor(luck() * height);
      if ((pixels[(y * width + x) * 4 + 3] ?? 0) > 127) return [x, y];
    }
  };
  const gap = Math.sqrt(area / count);
  const marks = new Float32Array(count * 4);
  for (let done = 0; done < count; done += 1) {
    let best: [number, number] = [0, 0];
    let room = -1;
    for (let trial = 0; trial < 14; trial += 1) {
      const [x, y] = somewhere();
      let nearest = 1e9;
      for (let i = 0; i < done; i += 1) nearest = Math.min(nearest, ((marks[i * 4] ?? 0) - x) ** 2 + (height - (marks[i * 4 + 1] ?? 0) - y) ** 2);
      if (nearest > room) {
        room = nearest;
        best = [x, y];
      }
    }
    marks.set([best[0], height - best[1], luck(), gap * (0.62 + luck() * 0.3)], done * 4);
  }
  return marks;
}
