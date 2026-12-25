/**
 * رسمة رأس الصفحة الداخلية حيّة: لوحة فوق الصورة الساكنة نفسها ترسم مشهد الصفحة وتعيد تفجيره ما دام
 * ظاهراً. الصورة تبقى حتى تجهز اللوحة، وتعود عند أي عطل.
 */
import { Blotter } from './blotter';
import { Brush, type Box } from './brush';
import { Kiln } from './kiln';
import { Living } from './living';
import { Pace, touch } from './pace';
import type { Scene } from './scenes';

const root = document.documentElement;

export function lightHeader(holder: HTMLElement): void {
  // تكتبه PageHeader.astro من scenes.json، فلا تحمل الصفحة إلا مشهدها
  const scene = JSON.parse(holder.dataset['art'] ?? 'null') as Scene | null;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
  if (!scene || !gl) throw new Error('بلا مشهد أو بلا WebGL2');
  canvas.ariaHidden = 'true';
  holder.append(canvas);

  const brush = new Brush(gl);
  const kiln = new Kiln(brush, touch ? 32000 : 400000);
  const blotter = new Blotter(brush, canvas);
  const pace = new Pace();
  let living: Living | undefined;
  let box: Box = [0, 0, 1, 1];
  let stopped = false;
  let seen = true;
  let last = 0;

  const stop = (): void => {
    stopped = true;
    canvas.remove();
    root.classList.remove('live', 'lit');
  };
  const layout = (): void => {
    const { width, height } = canvas.getBoundingClientRect();
    // المشهد بنسبته داخل الصندوق، كما تُعرض الصورة
    const wide = Math.min(width, height * scene.ratio);
    const scale = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2, 1100 / Math.max(wide, 1));
    const [columns, rows] = [Math.round(width * scale), Math.round(height * scale)];
    if (!columns || !rows || (Math.abs(columns - canvas.width) < 3 && Math.abs(rows - canvas.height) < 60)) return;
    const [w, h] = [wide * scale, (wide * scale) / scene.ratio];
    box = [(columns - w) / 2, (rows - h) / 2, w, h];
    blotter.resize(columns, rows);
    living?.dispose();
    living = new Living(brush, kiln.scene(scene, Math.round(w), Math.round(h)));
  };
  const frame = (now: number): void => {
    if (stopped) return;
    requestAnimationFrame(frame);
    if (document.hidden || !seen || !living || pace.rolling) return void (last = now);
    try {
      if (!living.ready) return living.bake(false);
      if (touch && !pace.due(now, false, false)) return;
      living.update(Math.min(0.06, (now - last) / 1000), true);
      last = now;
      blotter.print((ember) => living?.draw(box, [canvas.width, canvas.height], ember), true);
      root.classList.add('lit');
    } catch (error) {
      stop();
      console.warn('powder:', error);
    }
  };

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stop();
  });
  layout();
  new ResizeObserver(layout).observe(canvas);
  new IntersectionObserver(([entry]) => {
    seen = entry?.isIntersecting ?? false;
    if (!seen) living?.reset();
  }).observe(canvas);
  requestAnimationFrame(frame);
}
