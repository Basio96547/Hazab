import type { Brush } from './brush';
import plain from './shaders/plain.glsl?raw';

/** ورقة بيضاء تُرسم عليها الأصباغ بالضرب، ثم تُنقل إلى لوحة فوق الصفحة. */
export class Blotter {
  readonly #brush: Brush;
  readonly #canvas: HTMLCanvasElement;
  readonly #frame: WebGLFramebuffer;
  #texture: WebGLTexture | null = null;

  constructor(brush: Brush, canvas: HTMLCanvasElement) {
    this.#brush = brush;
    this.#canvas = canvas;
    this.#frame = brush.gl.createFramebuffer();
  }

  resize(width: number, height: number): void {
    this.#canvas.width = width;
    this.#canvas.height = height;
    this.#brush.gl.deleteTexture(this.#texture);
    this.#texture = this.#brush.texture(width, height);
  }

  clean(): void {
    const { gl } = this.#brush;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.#canvas.width, this.#canvas.height);
    this.#brush.clear(0, 0, 0, 0);
  }

  /** ink للحبر، وember للجمر فوقه. */
  print(paint: (ember: boolean) => void, lift: boolean): void {
    const brush = this.#brush;
    const { gl } = brush;
    this.clean();
    brush.bind(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.#texture, 0);
    brush.clear(1, 1, 1, 1);
    brush.multiply();
    paint(false);
    brush.above();
    paint(true);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    brush.quad(brush.program('plain', plain)).whole('lift', lift);
    brush.bind(this.#texture);
    brush.fill();
  }
}
