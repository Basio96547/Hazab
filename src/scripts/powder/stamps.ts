/** أختام تُرسم مرة واحدة: شكل الجزء الذي اشتعل من الرسمة، وحافته المتوهجة. */
export type Front = 'out' | 'up' | 'down';
export interface Stamps {
  shape: HTMLCanvasElement;
  glow: HTMLCanvasElement;
}

const SIZE = 256;

function sheet(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('لا يدعم المتصفح الرسم ثنائي الأبعاد');
  return [canvas, context];
}

/** حافة مسنّنة: دائرة لانفجار، أو عمود رأسه إلى الأسفل. */
function outline(context: CanvasRenderingContext2D, front: Front): void {
  const teeth = 72;
  context.beginPath();
  for (let i = 0; i <= teeth; i += 1) {
    const reach = i % 2 ? 0.8 + Math.random() * 0.1 : 0.92 + Math.random() * 0.08;
    if (front === 'out') {
      const angle = (i / teeth) * Math.PI * 2;
      context.lineTo((SIZE / 2) * (1 + Math.cos(angle) * reach), (SIZE / 2) * (1 + Math.sin(angle) * reach));
    } else {
      context.lineTo((i / teeth) * SIZE, SIZE * reach);
    }
  }
  if (front !== 'out') {
    context.lineTo(SIZE, 0);
    context.lineTo(0, 0);
  }
  context.closePath();
}

export function stamps(front: Front): Stamps {
  const [shape, ink] = sheet();
  outline(ink, front);
  ink.fill();
  if (front !== 'out') {
    // جانبا العمود ناعمان ليلتحم بجاره
    const sides = ink.createLinearGradient(0, 0, SIZE, 0);
    sides.addColorStop(0, '#0000');
    sides.addColorStop(0.42, '#000');
    sides.addColorStop(0.58, '#000');
    sides.addColorStop(1, '#0000');
    ink.globalCompositeOperation = 'source-in';
    ink.fillStyle = sides;
    ink.fillRect(0, 0, SIZE, SIZE);
  }

  const [glow, fire] = sheet();
  const half = SIZE / 2;
  const heat = front === 'out' ? fire.createRadialGradient(half, half, 0, half, half, half) : fire.createLinearGradient(0, 0, 0, SIZE);
  heat.addColorStop(0.45, '#ff5a0000');
  heat.addColorStop(0.75, '#ff7a1a');
  heat.addColorStop(0.95, '#fff3c4');
  fire.drawImage(shape, 0, 0);
  fire.globalCompositeOperation = 'source-in';
  fire.fillStyle = heat;
  fire.fillRect(0, 0, SIZE, SIZE);
  return { shape, glow };
}
