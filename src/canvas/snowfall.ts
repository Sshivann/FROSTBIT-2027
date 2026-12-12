export type SnowIntensity = 'light' | 'cozy' | 'blizzard' | 'off';

interface PixelFlake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftX: number;
  phase: number;
  alpha: number;
  isCross: boolean;
}

const FLAKE_COUNTS: Record<SnowIntensity, number> = {
  off: 0,
  light: 48,
  cozy: 105,
  blizzard: 185,
};

export class GlobalPixelSnowfall {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private flakes: PixelFlake[] = [];
  private intensity: SnowIntensity = 'cozy';
  private reducedMotion = false;
  private rafId: number | null = null;
  private lastTime = 0;
  private width = 0;
  private height = 0;
  private windTarget = 14;
  private windCurrent = 14;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D snowfall canvas context');
    this.ctx = ctx;
    this.handleResize = this.handleResize.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.tick = this.tick.bind(this);
  }

  public init(initialIntensity: SnowIntensity, reducedMotion: boolean): void {
    this.intensity = initialIntensity;
    this.reducedMotion = reducedMotion;
    this.handleResize();
    this.seedFlakes();
    window.addEventListener('resize', this.handleResize, { passive: true });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.startLoop();
  }

  public setIntensity(intensity: SnowIntensity): void {
    this.intensity = intensity;
    this.seedFlakes();
    if (this.intensity === 'off') {
      this.ctx.clearRect(0, 0, this.width, this.height);
    } else if (this.reducedMotion) {
      this.drawFrame();
    }
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.drawFrame();
    } else {
      this.startLoop();
    }
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
  }

  private handleResize(): void {
    this.width = Math.max(1, Math.ceil(window.innerWidth / 2));
    this.height = Math.max(1, Math.ceil(window.innerHeight / 2));
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx.imageSmoothingEnabled = false;
    if (this.reducedMotion) {
      this.drawFrame();
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (window.innerWidth <= 0) return;
    const norm = e.clientX / window.innerWidth - 0.5;
    this.windTarget = 5 + norm * 18;
  }

  private seedFlakes(): void {
    const target = FLAKE_COUNTS[this.intensity];
    const next: PixelFlake[] = [];
    for (let i = 0; i < target; i++) {
      next.push(this.makeFlake(Math.random() * Math.max(this.height, 400)));
    }
    this.flakes = next;
  }

  private makeFlake(initialY?: number): PixelFlake {
    const layer = Math.random();
    if (layer < 0.5) {
      return {
        x: Math.random() * Math.max(this.width, 600),
        y: initialY ?? -4,
        size: 1,
        speedY: 12 + Math.random() * 10,
        driftX: (Math.random() - 0.5) * 4,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.45,
        isCross: false,
      };
    }
    if (layer < 0.85) {
      return {
        x: Math.random() * Math.max(this.width, 600),
        y: initialY ?? -6,
        size: 2,
        speedY: 22 + Math.random() * 14,
        driftX: (Math.random() - 0.5) * 7,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.72,
        isCross: false,
      };
    }
    return {
      x: Math.random() * Math.max(this.width, 600),
      y: initialY ?? -6,
      size: 1,
      speedY: 30 + Math.random() * 16,
      driftX: (Math.random() - 0.5) * 9,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.9,
      isCross: true,
    };
  }

  private startLoop(): void {
    if (this.rafId !== null || this.reducedMotion) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private tick(now: number): void {
    const rawDt = (now - this.lastTime) / 1000;
    if (rawDt < 1 / 32) {
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }
    const dt = Math.min(0.06, rawDt);
    this.lastTime = now;

    if (this.intensity !== 'off') {
      const blizzardMul = this.intensity === 'blizzard' ? 1.55 : 1;
      this.windCurrent += (this.windTarget * blizzardMul - this.windCurrent) * dt * 2.5;

      for (const f of this.flakes) {
        f.phase += dt * 1.9;
        f.y += f.speedY * blizzardMul * dt;
        f.x += (this.windCurrent + Math.sin(f.phase) * 7 + f.driftX) * dt;

        if (f.y > this.height + 6) {
          f.y = -4;
          f.x = Math.random() * this.width;
        }
        if (f.x > this.width + 6) f.x = -4;
        if (f.x < -6) f.x = this.width + 4;
      }

      this.drawFrame();
    }

    this.rafId = requestAnimationFrame(this.tick);
  }

  private drawFrame(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (this.intensity === 'off') return;

    for (const f of this.flakes) {
      const px = Math.floor(f.x);
      const py = Math.floor(f.y);
      ctx.fillStyle = `rgba(240, 247, 255, ${f.alpha})`;
      if (f.isCross) {
        ctx.fillRect(px, py - 1, 1, 3);
        ctx.fillRect(px - 1, py, 3, 1);
      } else {
        ctx.fillRect(px, py, f.size, f.size);
      }
    }
  }
}
