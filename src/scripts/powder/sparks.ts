/** شرر يسبق الانفجار، ولونه من الرسمة نفسها حيث يمر. */
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  left: number;
  color: string;
}

export class Sparks {
  #all: Spark[] = [];

  clear(): void {
    this.#all = [];
  }

  add(x: number, y: number, vx: number, vy: number, color: string): void {
    this.#all.push({ x, y, vx, vy, left: 0.5 + Math.random() * 0.7, color });
  }

  draw(context: CanvasRenderingContext2D, seconds: number, unit: number): void {
    const drag = 0.12 ** seconds;
    this.#all = this.#all.filter((spark) => (spark.left -= seconds) > 0);
    context.lineCap = 'round';
    context.lineWidth = unit * 2.2;
    for (const spark of this.#all) {
      spark.vx *= drag;
      spark.vy = spark.vy * drag + 90 * unit * seconds;
      spark.x += spark.vx * seconds;
      spark.y += spark.vy * seconds;
      context.globalAlpha = Math.min(1, spark.left * 2.5);
      context.strokeStyle = spark.color;
      context.beginPath();
      context.moveTo(spark.x, spark.y);
      context.lineTo(spark.x - spark.vx * 0.045, spark.y - spark.vy * 0.045);
      context.stroke();
    }
    context.globalAlpha = 1;
  }
}
