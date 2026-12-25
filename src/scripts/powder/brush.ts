import noise from './shaders/noise.glsl?raw';
import quad from './shaders/quad.vert.glsl?raw';

export type View = readonly [width: number, height: number];
export type Box = readonly [x: number, y: number, width: number, height: number];

const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\n';
const INPUTS = ['corner', 'first', 'second'];
/** التعليقات للقارئ وحده، ولا تُرسل إلى البطاقة. */
const tidy = (code: string): string => code.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');

/** برنامج رسم على البطاقة. تترجمه في الخلفية حيث تسمح، ولا يُسأل عنه قبل أن يجهز كي لا تقف الصفحة. */
export class Program {
  readonly #gl: WebGL2RenderingContext;
  readonly #id: WebGLProgram;
  readonly #places = new Map<string, WebGLUniformLocation | null>();
  #done = false;

  constructor(gl: WebGL2RenderingContext, fragment: string, vertex: string) {
    this.#gl = gl;
    this.#id = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, noise + fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) continue;
      gl.shaderSource(shader, HEAD + tidy(code));
      gl.compileShader(shader);
      gl.attachShader(this.#id, shader);
      gl.deleteShader(shader);
    }
    INPUTS.forEach((name, index) => gl.bindAttribLocation(this.#id, index, name));
    gl.linkProgram(this.#id);
  }

  get ready(): boolean {
    const parallel = this.#done ? null : this.#gl.getExtension('KHR_parallel_shader_compile');
    if (parallel && !this.#gl.getProgramParameter(this.#id, parallel.COMPLETION_STATUS_KHR)) return false;
    this.#check();
    return true;
  }

  #check(): void {
    if (this.#done) return;
    if (!this.#gl.getProgramParameter(this.#id, this.#gl.LINK_STATUS)) throw new Error(this.#gl.getProgramInfoLog(this.#id) ?? 'لم تترجم البطاقة برنامج الرسم');
    this.#done = true;
  }

  use(): this {
    this.#check();
    this.#gl.useProgram(this.#id);
    return this;
  }

  #place(name: string): WebGLUniformLocation | null {
    let place = this.#places.get(name);
    if (place === undefined) {
      place = this.#gl.getUniformLocation(this.#id, name);
      this.#places.set(name, place);
    }
    return place;
  }

  set(name: string, ...values: number[]): this {
    return this.list(name, values.length, values);
  }

  whole(name: string, value: number | boolean): this {
    this.#gl.uniform1i(this.#place(name), Number(value));
    return this;
  }

  list(name: string, size: number, values: readonly number[]): this {
    const gl = this.#gl;
    const place = this.#place(name);
    const data = new Float32Array(values);
    if (size === 1) gl.uniform1fv(place, data);
    else if (size === 2) gl.uniform2fv(place, data);
    else if (size === 3) gl.uniform3fv(place, data);
    else gl.uniform4fv(place, data);
    return this;
  }
}

/** أدوات الرسم المشتركة على لوحة WebGL2 واحدة. */
export class Brush {
  readonly #programs = new Map<string, Program>();
  readonly #corners: WebGLBuffer;
  readonly #rows: WebGLBuffer;

  constructor(readonly gl: WebGL2RenderingContext) {
    this.#corners = gl.createBuffer();
    this.#rows = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  }

  program(name: string, fragment: string, vertex = quad): Program {
    let program = this.#programs.get(name);
    if (!program) {
      program = new Program(this.gl, fragment, vertex);
      this.#programs.set(name, program);
    }
    return program;
  }

  /** نسيج يُقرأ بنعومة ولا يتكرر. */
  texture(width: number, height: number, floats: Float32Array | null = null): WebGLTexture {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (floats) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.FLOAT, floats);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.#smooth(gl.CLAMP_TO_EDGE);
    return texture;
  }

  picture(source: TexImageSource, { repeat = false, flip = false } = {}): WebGLTexture {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this.#smooth(repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return texture;
  }

  #smooth(edge: number): void {
    const { gl } = this;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, edge);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, edge);
  }

  bind(texture: WebGLTexture | null, unit = 0): void {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
  }

  /** يجهّز مستطيلاً بمقاسات الصفحة، ويُرسم بعد ضبط قيم البرنامج بـ`fill`. */
  quad(program: Program, box: Box = [0, 0, 1, 1], view: View = [1, 1]): Program {
    this.#corner();
    return program.use().set('box', ...box).set('view', ...view);
  }

  fill(): void {
    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
  }

  #corner(): void {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#corners);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);
  }

  /** مربع لكل صف من الأرقام: أربعة في `first`، والباقي في `second`. */
  stamps(data: Float32Array, width: number): void {
    const { gl } = this;
    this.#corner();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#rows);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const parts = [[1, 4, 0], [2, width - 4, 16]].filter(([, size = 0]) => size > 0) as [number, number, number][];
    for (const [place, size, offset] of parts) {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, width * 4, offset);
      gl.vertexAttribDivisor(place, 1);
    }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / width);
    for (const [place] of parts) gl.vertexAttribDivisor(place, 0);
  }

  clear(...color: [number, number, number, number]): void {
    this.gl.clearColor(...color);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  /** الحبر يُضرب في الورق كما يفعل الصباغ. */
  multiply(): void {
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.DST_COLOR, gl.ZERO, gl.DST_ALPHA, gl.ZERO);
  }

  /** النار فوق الورق. */
  above(): void {
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
}
