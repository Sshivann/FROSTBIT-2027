import {
  createAutoDecoratedOrnaments,
  isInsideTreeCanopy,
  MAX_STORED_ORNAMENTS,
  sanitizeStoredOrnaments,
  toggleOrnamentAt,
  TREE_GRID_H,
  TREE_GRID_W,
  type OrnamentType,
  type TreeOrnament,
} from '../utils/treeState';

const STORAGE_KEY = 'frostbit_pixel_tree_v1';

const STRING_LIGHT_SPOTS: Array<[number, number, string]> = [
  [30, 18, '#FFE478'],
  [34, 21, '#FF5C77'],
  [27, 26, '#5BD4FF'],
  [32, 29, '#FFE478'],
  [37, 27, '#5BF0A4'],
  [25, 35, '#FF5C77'],
  [31, 37, '#5BD4FF'],
  [38, 36, '#FFE478'],
  [23, 44, '#5BF0A4'],
  [29, 46, '#FF5C77'],
  [36, 45, '#5BD4FF'],
  [41, 47, '#FFE478'],
  [20, 55, '#FF5C77'],
  [28, 56, '#FFE478'],
  [35, 55, '#5BF0A4'],
  [43, 56, '#5BD4FF'],
];

export interface TreeDecoratorCallbacks {
  onChange?: (count: number, statusMessage: string) => void;
}

export class PixelTreeDecorator {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private ornaments: TreeOrnament[] = [];
  private selectedType: OrnamentType = 'red';
  private lightsOn = true;
  private reducedMotion = false;
  private blinkPhase = 0;
  private timerId: number | null = null;
  private callbacks: TreeDecoratorCallbacks;

  constructor(canvas: HTMLCanvasElement, callbacks: TreeDecoratorCallbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize tree decorator canvas');
    this.ctx = ctx;

    this.canvas.width = TREE_GRID_W;
    this.canvas.height = TREE_GRID_H;
    this.ctx.imageSmoothingEnabled = false;

    this.ornaments = this.loadState();
    this.handleClick = this.handleClick.bind(this);
    this.canvas.addEventListener('click', this.handleClick);
  }

  public init(reducedMotion: boolean): void {
    this.reducedMotion = reducedMotion;
    this.draw();
    this.callbacks.onChange?.(
      this.ornaments.length,
      'Click any pine branch to place or remove an ornament.'
    );
    this.startTimer();
  }

  public setSelectedOrnament(type: OrnamentType): void {
    this.selectedType = type;
  }

  public setLightsOn(on: boolean): void {
    this.lightsOn = on;
    this.draw();
  }

  public getLightsOn(): boolean {
    return this.lightsOn;
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced && this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    } else if (!reduced) {
      this.startTimer();
    }
    this.draw();
  }

  public autoDecorate(): void {
    this.ornaments = createAutoDecoratedOrnaments();
    this.saveState();
    this.draw();
    this.callbacks.onChange?.(
      this.ornaments.length,
      `Tree decorated with ${this.ornaments.length} pixel ornaments.`
    );
  }

  public clearTree(): void {
    this.ornaments = [];
    this.saveState();
    this.draw();
    this.callbacks.onChange?.(0, 'Tree cleared. Click the branches to hang new ornaments.');
  }

  public getCount(): number {
    return this.ornaments.length;
  }

  public destroy(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.canvas.removeEventListener('click', this.handleClick);
  }

  private startTimer(): void {
    if (this.timerId !== null || this.reducedMotion) return;
    this.timerId = window.setInterval(() => {
      if (this.lightsOn) {
        this.blinkPhase = (this.blinkPhase + 1) % 4;
        this.draw();
      }
    }, 520);
  }

  private handleClick(e: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const gx = ((e.clientX - rect.left) / rect.width) * TREE_GRID_W;
    const gy = ((e.clientY - rect.top) / rect.height) * TREE_GRID_H;

    const result = toggleOrnamentAt(this.ornaments, gx, gy, this.selectedType);
    if (result.action === 'outside') {
      this.callbacks.onChange?.(
        this.ornaments.length,
        'Click directly on the green pine branches to hang an ornament.'
      );
      return;
    }

    this.ornaments = result.ornaments;
    this.saveState();
    this.draw();
    const msg =
      result.action === 'added'
        ? `Added ornament (${this.ornaments.length} on tree).`
        : `Removed ornament (${this.ornaments.length} on tree).`;
    this.callbacks.onChange?.(this.ornaments.length, msg);
  }

  private loadState(): TreeOrnament[] {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          return sanitizeStoredOrnaments(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
    // Start with a tasteful half-decorated tree so it looks inviting immediately
    return createAutoDecoratedOrnaments().slice(0, 9);
  }

  private saveState(): void {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(this.ornaments.slice(0, MAX_STORED_ORNAMENTS))
      );
    } catch {
      // Ignore storage errors
    }
  }

  private draw(): void {
    const ctx = this.ctx;

    // 1. Cozy night backdrop
    ctx.fillStyle = '#0D1730';
    ctx.fillRect(0, 0, TREE_GRID_W, TREE_GRID_H);

    // Subtle background stars
    const bgStars = [
      [8, 9],
      [54, 11],
      [14, 22],
      [52, 26],
      [7, 38],
      [56, 41],
    ];
    ctx.fillStyle = '#8DB2E8';
    for (const [sx, sy] of bgStars) {
      ctx.fillRect(sx, sy, 1, 1);
    }

    // Snowy floor
    ctx.fillStyle = '#DCEAFF';
    ctx.fillRect(0, 69, TREE_GRID_W, 11);
    ctx.fillStyle = '#B8D2F2';
    ctx.fillRect(0, 74, TREE_GRID_W, 6);

    // 2. Tree trunk & wooden stand
    ctx.fillStyle = '#5D3720';
    ctx.fillRect(28, 63, 8, 8);
    ctx.fillStyle = '#402413';
    ctx.fillRect(33, 63, 3, 8);
    ctx.fillStyle = '#B8292F';
    ctx.fillRect(25, 69, 14, 3);

    // 3. Layered evergreen pixel canopy matching isInsideTreeCanopy geometry
    for (let gy = 12; gy <= 63; gy++) {
      for (let gx = 10; gx <= 54; gx++) {
        if (!isInsideTreeCanopy(gx, gy)) continue;
        // Dithered shading & snowy branch tips
        const isEdge = !isInsideTreeCanopy(gx, gy + 1);
        const rightSide = gx > 35;
        if (isEdge && (gx + gy) % 3 === 0) {
          ctx.fillStyle = '#D9ECFF'; // snow dusted tips
        } else if (rightSide && (gx + gy) % 2 === 0) {
          ctx.fillStyle = '#14583B';
        } else if ((gx * 3 + gy) % 5 === 0) {
          ctx.fillStyle = '#2BA66E';
        } else {
          ctx.fillStyle = '#1D7C52';
        }
        ctx.fillRect(gx, gy, 1, 1);
      }
    }

    // 4. Pixel Star Topper
    const starGlow = this.lightsOn && this.blinkPhase % 2 === 0;
    ctx.fillStyle = starGlow ? '#FFF6BE' : '#F7C948';
    ctx.fillRect(31, 6, 3, 5);
    ctx.fillRect(29, 8, 7, 2);
    ctx.fillRect(32, 5, 1, 7);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(32, 8, 1, 1);

    // 5. Wrapped pixel presents under the tree
    this.drawGiftBox(ctx, 13, 65, 8, 6, '#D93036', '#F7C948');
    this.drawGiftBox(ctx, 43, 64, 9, 7, '#3E8CE8', '#FFFFFF');
    this.drawGiftBox(ctx, 21, 67, 6, 5, '#F7C948', '#D93036');

    // 6. Twinkling pixel string lights
    if (this.lightsOn) {
      STRING_LIGHT_SPOTS.forEach(([lx, ly, color], idx) => {
        const lit = (idx + this.blinkPhase) % 4 !== 0;
        ctx.fillStyle = lit ? color : '#113A28';
        ctx.fillRect(lx, ly, 2, 2);
        if (lit) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fillRect(lx, ly, 1, 1);
        }
      });
    }

    // 7. User-placed pixel ornaments
    for (const o of this.ornaments) {
      this.drawOrnament(ctx, o);
    }
  }

  private drawGiftBox(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    boxColor: string,
    ribbonColor: string
  ): void {
    ctx.fillStyle = boxColor;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = ribbonColor;
    ctx.fillRect(x + Math.floor(w / 2), y, 1, h);
    ctx.fillRect(x, y + Math.floor(h / 2), w, 1);
    ctx.fillRect(x + Math.floor(w / 2) - 1, y - 1, 3, 1);
  }

  private drawOrnament(ctx: CanvasRenderingContext2D, o: TreeOrnament): void {
    const { gx, gy, type } = o;
    // Little gold hook
    ctx.fillStyle = '#F7C948';
    ctx.fillRect(gx, gy - 2, 1, 1);

    if (type === 'red') {
      ctx.fillStyle = '#D93036';
      ctx.fillRect(gx - 1, gy - 1, 3, 3);
      ctx.fillStyle = '#FF9AA2';
      ctx.fillRect(gx - 1, gy - 1, 1, 1);
    } else if (type === 'gold') {
      ctx.fillStyle = '#F7C948';
      ctx.fillRect(gx - 1, gy - 1, 3, 3);
      ctx.fillStyle = '#FFF7CC';
      ctx.fillRect(gx - 1, gy - 1, 1, 1);
    } else if (type === 'blue') {
      ctx.fillStyle = '#49A6FF';
      ctx.fillRect(gx - 1, gy - 1, 3, 3);
      ctx.fillStyle = '#D9F2FF';
      ctx.fillRect(gx - 1, gy - 1, 1, 1);
    } else if (type === 'candy') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(gx - 1, gy - 1, 2, 1);
      ctx.fillRect(gx, gy, 1, 3);
      ctx.fillStyle = '#E03E3E';
      ctx.fillRect(gx - 1, gy - 1, 1, 1);
      ctx.fillRect(gx, gy + 1, 1, 1);
    } else if (type === 'star') {
      ctx.fillStyle = '#FFE478';
      ctx.fillRect(gx, gy - 1, 1, 3);
      ctx.fillRect(gx - 1, gy, 3, 1);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(gx, gy, 1, 1);
    } else if (type === 'bell') {
      ctx.fillStyle = '#F7C948';
      ctx.fillRect(gx, gy - 1, 1, 1);
      ctx.fillRect(gx - 1, gy, 3, 2);
      ctx.fillStyle = '#B8841E';
      ctx.fillRect(gx, gy + 2, 1, 1);
    }
  }
}
