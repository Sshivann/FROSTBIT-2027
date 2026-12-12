import {
  drawPixelSprite,
  PARACHUTE_GIFT_SPRITE,
  REINDEER_FRAMES,
  SANTA_SLEIGH_SPRITE,
  SLEIGH_PALETTE,
} from '../utils/pixelSprites';

export type HolidayMode = 'christmas' | 'newyear';

interface Star {
  x: number;
  y: number;
  phase: number;
  bright: boolean;
}

interface Stardust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FallingGift {
  x: number;
  y: number;
  vx: number;
  vy: number;
  swayPhase: number;
  color: string;
  ribbon: string;
}

interface FireworkRocket {
  x: number;
  y: number;
  targetY: number;
  vy: number;
  color: string;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface ChimneySmoke {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface Cabin {
  x: number;
  w: number;
  h: number;
  roofColor: string;
  wallColor: string;
  chimneyOffset: number;
  cheerTimer: number;
}

export interface HeroSceneCallbacks {
  onGiftDelivered?: (totalDelivered: number) => void;
  onFireworkLaunched?: (totalLaunched: number) => void;
}

const VIRTUAL_W = 320;
const VIRTUAL_H = 136;
const GROUND_Y = 114;

const FIREWORK_COLORS = ['#F7C948', '#FF5C77', '#49D5FF', '#3BE08C', '#FFE699', '#C78BFF'];
const GIFT_THEMES: Array<[string, string]> = [
  ['#25A86B', '#F7C948'],
  ['#D93036', '#F8FAFF'],
  ['#49A6FF', '#F7C948'],
  ['#D65DB1', '#FFE787'],
];

// Tiny 3x5 bitmap font strictly for the "2027!" trailing pixel banner behind Santa's sleigh
const MINI_DIGITS: Record<string, string[]> = {
  '2': ['111', '001', '111', '100', '111'],
  '0': ['111', '101', '101', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '!': ['1', '1', '1', '0', '1'],
};

export class HeroHolidayScene {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private mode: HolidayMode = 'christmas';
  private reducedMotion = false;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;

  // Sleigh & reindeer team state (in virtual pixel space)
  private sleighX = 56;
  private sleighBaseY = 34;
  private reindeerFrame = 0;
  private reindeerAnimTimer = 0;
  private dustTimer = 0;
  private autoFireworkTimer = 0;
  private smokeTimer = 0;

  private stars: Star[] = [];
  private dust: Stardust[] = [];
  private gifts: FallingGift[] = [];
  private rockets: FireworkRocket[] = [];
  private sparks: FireworkSpark[] = [];
  private smokes: ChimneySmoke[] = [];
  private cabins: Cabin[] = [];
  private sceneFlakes: Array<{ x: number; y: number; vy: number; vx: number }> = [];

  private giftsDelivered = 0;
  private fireworksLaunched = 0;
  private callbacks: HeroSceneCallbacks;

  constructor(canvas: HTMLCanvasElement, callbacks: HeroSceneCallbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize hero scene canvas context');
    this.ctx = ctx;

    this.canvas.width = VIRTUAL_W;
    this.canvas.height = VIRTUAL_H;
    this.ctx.imageSmoothingEnabled = false;

    this.seedWorld();
    this.tick = this.tick.bind(this);
    this.handleClick = this.handleClick.bind(this);
    this.canvas.addEventListener('click', this.handleClick);
  }

  public init(mode: HolidayMode, reducedMotion: boolean): void {
    this.mode = mode;
    this.reducedMotion = reducedMotion;
    this.draw();
    if (!reducedMotion) {
      this.startLoop();
    }
  }

  public setMode(mode: HolidayMode): void {
    this.mode = mode;
    if (mode === 'newyear') {
      // Immediately greet the user with festive fireworks on switching to New Year mode
      this.launchFirework(88, 34);
      this.launchFirework(232, 30);
    }
    this.draw();
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.draw();
    } else {
      this.startLoop();
    }
  }

  public dropGiftFromSleigh(): void {
    const sleighY = this.getSleighY();
    const theme = GIFT_THEMES[Math.floor(Math.random() * GIFT_THEMES.length)];
    const dropX = Math.max(18, Math.min(VIRTUAL_W - 24, this.sleighX + 10));
    this.gifts.push({
      x: dropX,
      y: sleighY + 13,
      vx: 4,
      vy: 20,
      swayPhase: Math.random() * Math.PI * 2,
      color: theme[0],
      ribbon: theme[1],
    });
    if (this.reducedMotion) {
      this.giftsDelivered += 1;
      this.callbacks.onGiftDelivered?.(this.giftsDelivered);
      this.draw();
    }
  }

  public launchFirework(x?: number, targetY?: number): void {
    const rx = x ?? 45 + Math.random() * (VIRTUAL_W - 90);
    const ry = targetY ?? 22 + Math.random() * 44;
    const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    this.fireworksLaunched += 1;
    this.callbacks.onFireworkLaunched?.(this.fireworksLaunched);

    if (this.reducedMotion) {
      this.spawnBurst(rx, ry, color);
      this.draw();
      return;
    }

    this.rockets.push({
      x: rx,
      y: GROUND_Y - 4,
      targetY: ry,
      vy: -115 - Math.random() * 30,
      color,
    });
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas.removeEventListener('click', this.handleClick);
  }

  private handleClick(e: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * VIRTUAL_W;
    const vy = ((e.clientY - rect.top) / rect.height) * VIRTUAL_H;

    if (this.mode === 'newyear') {
      this.launchFirework(vx, Math.min(vy, GROUND_Y - 36));
    } else {
      // In Christmas mode, clicking the sky drops a gift right below Santa or near click
      const theme = GIFT_THEMES[Math.floor(Math.random() * GIFT_THEMES.length)];
      this.gifts.push({
        x: Math.max(12, Math.min(VIRTUAL_W - 18, vx - 4)),
        y: Math.max(16, Math.min(GROUND_Y - 30, vy)),
        vx: (Math.random() - 0.5) * 6,
        vy: 22,
        swayPhase: Math.random() * Math.PI * 2,
        color: theme[0],
        ribbon: theme[1],
      });
      // Also celebrate with a tiny golden burst of stardust
      this.spawnBurst(vx, vy, '#F7C948', 12);
    }
  }

  private seedWorld(): void {
    this.stars = [];
    for (let i = 0; i < 64; i++) {
      this.stars.push({
        x: Math.floor(((i * 53 + 17) % (VIRTUAL_W - 8)) + 4),
        y: Math.floor(((i * 29 + 7) % 72) + 4),
        phase: i * 0.7,
        bright: i % 4 === 0,
      });
    }

    this.cabins = [
      { x: 24, w: 30, h: 19, roofColor: '#9C272E', wallColor: '#5B3926', chimneyOffset: 22, cheerTimer: 0 },
      { x: 78, w: 36, h: 22, roofColor: '#255846', wallColor: '#69432B', chimneyOffset: 7, cheerTimer: 0 },
      { x: 204, w: 34, h: 20, roofColor: '#A62D34', wallColor: '#583724', chimneyOffset: 24, cheerTimer: 0 },
      { x: 264, w: 32, h: 18, roofColor: '#2A4F7A', wallColor: '#633F29', chimneyOffset: 6, cheerTimer: 0 },
    ];

    this.sceneFlakes = [];
    for (let i = 0; i < 42; i++) {
      this.sceneFlakes.push({
        x: Math.random() * VIRTUAL_W,
        y: Math.random() * GROUND_Y,
        vy: 10 + Math.random() * 14,
        vx: 4 + Math.random() * 6,
      });
    }
  }

  private getSleighY(): number {
    return this.sleighBaseY + Math.sin(this.elapsed * 2.1) * 5;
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
    this.elapsed += dt;

    // Advance Santa & 4 reindeer sleigh across the sky smoothly
    this.sleighX += 26 * dt;
    // Total train width ~ 28 (sleigh) + 4 * 22 = 116px + banner ~ 32px
    if (this.sleighX > VIRTUAL_W + 42) {
      this.sleighX = -132;
    }

    // 4-frame galloping animation for the reindeer (~9 fps classic sprite cadence)
    this.reindeerAnimTimer += dt;
    if (this.reindeerAnimTimer >= 0.11) {
      this.reindeerAnimTimer = 0;
      this.reindeerFrame = (this.reindeerFrame + 1) % REINDEER_FRAMES.length;
    }

    // Golden pixel stardust trail behind the sleigh runners
    this.dustTimer += dt;
    if (this.dustTimer >= 0.05) {
      this.dustTimer = 0;
      const sy = this.getSleighY();
      this.dust.push({
        x: this.sleighX + 3,
        y: sy + 12 + (Math.random() - 0.5) * 4,
        vx: -10 - Math.random() * 12,
        vy: 3 + (Math.random() - 0.5) * 8,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.5,
        color: Math.random() > 0.35 ? '#F7C948' : '#FFF4C2',
      });
    }

    // Update stardust
    for (let i = this.dust.length - 1; i >= 0; i--) {
      const p = this.dust[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) this.dust.splice(i, 1);
    }

    // Chimney smoke rising from cozy cabins
    this.smokeTimer += dt;
    if (this.smokeTimer >= 0.24) {
      this.smokeTimer = 0;
      for (const c of this.cabins) {
        if (Math.random() < 0.6) {
          this.smokes.push({
            x: c.x + c.chimneyOffset + 1,
            y: GROUND_Y - c.h - 10,
            vy: -7 - Math.random() * 4,
            life: 0,
            maxLife: 2.1,
          });
        }
      }
    }
    for (let i = this.smokes.length - 1; i >= 0; i--) {
      const s = this.smokes[i];
      s.life += dt;
      s.y += s.vy * dt;
      s.x += Math.sin(this.elapsed * 2 + i) * 3 * dt;
      if (s.life >= s.maxLife) this.smokes.splice(i, 1);
    }

    // Parachuting pixel gifts descending onto the snowy village
    for (let i = this.gifts.length - 1; i >= 0; i--) {
      const g = this.gifts[i];
      g.swayPhase += dt * 4.5;
      g.y += g.vy * dt;
      g.x += (g.vx + Math.sin(g.swayPhase) * 10) * dt;
      if (g.y >= GROUND_Y - 10) {
        // Sparkle & cheer nearest cabin!
        this.spawnBurst(g.x + 4, GROUND_Y - 2, '#FFE787', 10);
        for (const c of this.cabins) {
          if (Math.abs(c.x + c.w / 2 - g.x) < 42) {
            c.cheerTimer = 1.6;
          }
        }
        this.gifts.splice(i, 1);
        this.giftsDelivered += 1;
        this.callbacks.onGiftDelivered?.(this.giftsDelivered);
      }
    }

    // Cabin cheer decay
    for (const c of this.cabins) {
      if (c.cheerTimer > 0) c.cheerTimer = Math.max(0, c.cheerTimer - dt);
    }

    // Automatic celebratory pixel fireworks in New Year mode
    if (this.mode === 'newyear') {
      this.autoFireworkTimer += dt;
      if (this.autoFireworkTimer >= 1.35) {
        this.autoFireworkTimer = 0;
        this.launchFirework();
      }
    }

    // Update firework rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.y += r.vy * dt;
      if (r.y <= r.targetY) {
        this.spawnBurst(r.x, r.y, r.color, 26);
        this.rockets.splice(i, 1);
      }
    }

    // Update firework sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 28 * dt; // gravity
      if (sp.life >= sp.maxLife) this.sparks.splice(i, 1);
    }

    // Ambient in-scene snow
    for (const f of this.sceneFlakes) {
      f.y += f.vy * dt;
      f.x += f.vx * dt;
      if (f.y > GROUND_Y + 6) {
        f.y = -2;
        f.x = Math.random() * VIRTUAL_W;
      }
      if (f.x > VIRTUAL_W) f.x = 0;
    }

    this.draw();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private spawnBurst(x: number, y: number, primaryColor: string, count = 24): void {
    const secondary = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 16 + Math.random() * 34;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.55,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? primaryColor : secondary,
      });
    }
  }

  private draw(): void {
    const ctx = this.ctx;

    // 1. Stepped pixel night sky bands (no blurry gradients — crisp retro horizontal bands)
    const skyBands =
      this.mode === 'newyear'
        ? ['#070B1E', '#0D1433', '#151E4A', '#1E285E', '#2A3370']
        : ['#091026', '#0E1A3B', '#152752', '#1C366B', '#25457E'];
    const bandH = Math.ceil(GROUND_Y / skyBands.length);
    for (let i = 0; i < skyBands.length; i++) {
      ctx.fillStyle = skyBands[i];
      ctx.fillRect(0, i * bandH, VIRTUAL_W, bandH + 1);
    }

    // 2. Subtle pixel aurora curtain shimmering in northern sky
    for (let col = 0; col < VIRTUAL_W; col += 4) {
      const wave = Math.sin(col * 0.04 + this.elapsed * 1.1) * 7 + Math.cos(col * 0.02 - this.elapsed * 0.6) * 5;
      const top = Math.round(18 + wave);
      const height = Math.round(16 + Math.sin(col * 0.07 + this.elapsed) * 6);
      ctx.fillStyle =
        this.mode === 'newyear'
          ? 'rgba(122, 162, 255, 0.14)'
          : 'rgba(56, 214, 152, 0.15)';
      ctx.fillRect(col, top, 3, height);
      ctx.fillStyle =
        this.mode === 'newyear'
          ? 'rgba(247, 201, 72, 0.10)'
          : 'rgba(116, 224, 255, 0.11)';
      ctx.fillRect(col, top + 4, 3, Math.max(4, height - 8));
    }

    // 3. Twinkling pixel stars
    for (const s of this.stars) {
      const twinkle = Math.sin(this.elapsed * 3.1 + s.phase);
      if (twinkle < -0.55) continue;
      ctx.fillStyle = s.bright && twinkle > 0.45 ? '#FFF3B0' : '#DCE9FF';
      ctx.fillRect(s.x, s.y, 1, 1);
      if (s.bright && twinkle > 0.6) {
        ctx.fillStyle = 'rgba(255, 243, 176, 0.45)';
        ctx.fillRect(s.x - 1, s.y, 3, 1);
        ctx.fillRect(s.x, s.y - 1, 1, 3);
      }
    }

    // 4. Crisp pixel crescent moon in top-right sky
    this.drawPixelMoon(ctx, 276, 18);

    // 5. Distant snowy mountain silhouettes
    this.drawMountainRidge(ctx);

    // 6. Background firework rockets & sparks
    for (const r of this.rockets) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(r.x), Math.round(r.y), 2, 3);
      ctx.fillStyle = r.color;
      ctx.fillRect(Math.round(r.x), Math.round(r.y) + 3, 2, 4);
    }
    for (const sp of this.sparks) {
      const alpha = 1 - sp.life / sp.maxLife;
      ctx.globalAlpha = Math.max(0.15, alpha);
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), alpha > 0.5 ? 2 : 1, alpha > 0.5 ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    // 7. Sleigh golden stardust trail
    for (const d of this.dust) {
      const a = 1 - d.life / d.maxLife;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = d.color;
      ctx.fillRect(Math.round(d.x), Math.round(d.y), a > 0.5 ? 2 : 1, 1);
    }
    ctx.globalAlpha = 1;

    // 8. Animated Pixel Santa & 4 Reindeer Sleigh Team!
    this.drawSantaAndReindeer(ctx);

    // 9. Chimney smoke puffs
    for (const sm of this.smokes) {
      const a = (1 - sm.life / sm.maxLife) * 0.55;
      ctx.fillStyle = `rgba(220, 232, 250, ${a.toFixed(2)})`;
      const size = sm.life > 1 ? 3 : 2;
      ctx.fillRect(Math.round(sm.x), Math.round(sm.y), size, size);
    }

    // 10. Snowy village pine trees, cozy cottages & town Christmas tree
    this.drawVillage(ctx);

    // 11. Parachuting pixel gifts
    for (const g of this.gifts) {
      drawPixelSprite(ctx, PARACHUTE_GIFT_SPRITE, g.x, g.y, 1, SLEIGH_PALETTE, {
        E: g.color,
        P: g.ribbon,
      });
    }

    // 12. Snowy ground with stepped highlights
    ctx.fillStyle = '#E8F2FF';
    ctx.fillRect(0, GROUND_Y, VIRTUAL_W, VIRTUAL_H - GROUND_Y);
    ctx.fillStyle = '#C7DDF7';
    ctx.fillRect(0, GROUND_Y + 7, VIRTUAL_W, VIRTUAL_H - GROUND_Y - 7);
    ctx.fillStyle = '#FFFFFF';
    for (let x = 0; x < VIRTUAL_W; x += 24) {
      ctx.fillRect(x, GROUND_Y, 14, 2);
      ctx.fillRect(x + 6, GROUND_Y + 4, 8, 1);
    }

    // 13. In-scene foreground crisp 1px snow
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const f of this.sceneFlakes) {
      ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
    }
  }

  private drawPixelMoon(ctx: CanvasRenderingContext2D, mx: number, my: number): void {
    const moonMap = [
      '...YYYYY...',
      '..YYYYYY...',
      '.YYYYY.....',
      'YYYYY......',
      'YYYY.......',
      'YYYY.......',
      'YYYYY......',
      '.YYYYY.....',
      '..YYYYYY...',
      '...YYYYY...',
    ];
    for (let r = 0; r < moonMap.length; r++) {
      for (let c = 0; c < moonMap[r].length; c++) {
        if (moonMap[r][c] === 'Y') {
          ctx.fillStyle = r < 2 || c < 2 ? '#FFF7CC' : '#F7C948';
          ctx.fillRect(mx + c, my + r, 1, 1);
        }
      }
    }
  }

  private drawMountainRidge(ctx: CanvasRenderingContext2D): void {
    // Back mountain range
    const peaks = [
      { cx: 36, h: 36, w: 62 },
      { cx: 112, h: 44, w: 78 },
      { cx: 196, h: 38, w: 72 },
      { cx: 282, h: 46, w: 84 },
    ];
    for (const p of peaks) {
      for (let y = 0; y < p.h; y++) {
        const span = Math.round(((y + 1) / p.h) * p.w);
        const startX = Math.round(p.cx - span / 2);
        ctx.fillStyle = y < 10 ? '#A5C1E8' : '#182C54';
        ctx.fillRect(startX, GROUND_Y - p.h + y, span, 1);
      }
    }

    // Closer pine hill line
    ctx.fillStyle = '#112242';
    ctx.fillRect(0, GROUND_Y - 12, VIRTUAL_W, 12);
    for (let x = 0; x < VIRTUAL_W; x += 8) {
      const h = 4 + ((x * 7) % 7);
      ctx.fillRect(x, GROUND_Y - 12 - h, 8, h);
    }
  }

  private drawSantaAndReindeer(ctx: CanvasRenderingContext2D): void {
    const sx = Math.round(this.sleighX);
    const sy = Math.round(this.getSleighY());

    // Optional trailing "2027!" pixel banner in New Year mode
    if (this.mode === 'newyear') {
      const bx = sx - 29;
      const by = sy + 4;
      ctx.fillStyle = '#F7C948';
      ctx.fillRect(bx + 24, by + 4, 5, 1); // tow rope
      ctx.fillStyle = '#C92832';
      ctx.fillRect(bx, by, 24, 9);
      ctx.fillStyle = '#F7C948';
      ctx.fillRect(bx, by, 24, 1);
      ctx.fillRect(bx, by + 8, 24, 1);
      ctx.fillRect(bx + 23, by, 1, 9);
      // Swallowtail notch at left edge
      ctx.fillStyle = '#0D1433';
      ctx.fillRect(bx, by + 3, 2, 3);
      this.drawMiniText(ctx, '2027!', bx + 4, by + 2, '#FFF7CC');
    }

    // Draw Santa & sleigh
    drawPixelSprite(ctx, SANTA_SLEIGH_SPRITE, sx, sy, 1, SLEIGH_PALETTE);

    // Draw 4 animated galloping pixel reindeer harnessed ahead of the sleigh
    const reindeerCount = 4;
    const reinsAnchorX = sx + 26;
    const reinsAnchorY = sy + 8;

    let prevX = reinsAnchorX;
    let prevY = reinsAnchorY;

    for (let i = 0; i < reindeerCount; i++) {
      const rx = sx + 34 + i * 21;
      // Stagger vertical bounce & gallop frame so the team feels alive and dynamic
      const phaseOffset = i * 0.9;
      const ry = sy + 1 + Math.round(Math.sin(this.elapsed * 5.2 + phaseOffset) * 2.2);
      const frameIdx = (this.reindeerFrame + i) % REINDEER_FRAMES.length;
      const isRudolph = i === reindeerCount - 1;

      // Crisp pixel harness rein connecting sleigh -> reindeer -> reindeer
      this.drawPixelLine(ctx, prevX, prevY, rx + 7, ry + 6, '#F7C948');
      prevX = rx + 10;
      prevY = ry + 6;

      drawPixelSprite(
        ctx,
        REINDEER_FRAMES[frameIdx],
        rx,
        ry,
        1,
        SLEIGH_PALETTE,
        isRudolph ? undefined : { N: '#522B14' }
      );

      // Rudolph's warm glowing red pixel nose aura!
      if (isRudolph) {
        const pulse = Math.sin(this.elapsed * 8) > 0;
        ctx.fillStyle = pulse ? 'rgba(255, 68, 92, 0.55)' : 'rgba(255, 68, 92, 0.32)';
        ctx.fillRect(rx + 14, ry + 3, 3, 3);
        ctx.fillStyle = '#FF3850';
        ctx.fillRect(rx + 15, ry + 4, 1, 1);
      }
    }
  }

  private drawPixelLine(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string
  ): void {
    ctx.fillStyle = color;
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = Math.round(x0 + (x1 - x0) * t);
      const py = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 1.4);
      ctx.fillRect(px, py, 1, 1);
    }
  }

  private drawMiniText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    color: string
  ): void {
    ctx.fillStyle = color;
    let cursor = x;
    for (const ch of text) {
      const glyph = MINI_DIGITS[ch];
      if (!glyph) {
        cursor += 3;
        continue;
      }
      for (let r = 0; r < glyph.length; r++) {
        for (let c = 0; c < glyph[r].length; c++) {
          if (glyph[r][c] === '1') {
            ctx.fillRect(cursor + c, y + r, 1, 1);
          }
        }
      }
      cursor += glyph[0].length + 1;
    }
  }

  private drawVillage(ctx: CanvasRenderingContext2D): void {
    // Background pixel pine trees scattered around the village
    const treePositions = [6, 62, 124, 186, 246, 304];
    for (const tx of treePositions) {
      this.drawMiniPine(ctx, tx, GROUND_Y, 18 + (tx % 5));
    }

    // Village square glowing Christmas Tree right in the center!
    this.drawTownChristmasTree(ctx, 158, GROUND_Y);

    // Cozy snowy wooden cabins with warm glowing amber windows
    for (const c of this.cabins) {
      const baseY = GROUND_Y - c.h;
      // Chimney
      ctx.fillStyle = '#47302A';
      ctx.fillRect(c.x + c.chimneyOffset, baseY - 9, 4, 10);
      ctx.fillStyle = '#F0F6FF';
      ctx.fillRect(c.x + c.chimneyOffset - 1, baseY - 10, 6, 2);

      // Walls
      ctx.fillStyle = c.wallColor;
      ctx.fillRect(c.x, baseY, c.w, c.h);
      // Timber horizontal detail
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      for (let ly = baseY + 4; ly < GROUND_Y; ly += 4) {
        ctx.fillRect(c.x, ly, c.w, 1);
      }

      // Stepped snowy pitched roof
      for (let r = 0; r < 8; r++) {
        const inset = 7 - r;
        const rx = c.x - 2 + inset;
        const rw = c.w + 4 - inset * 2;
        ctx.fillStyle = r < 2 ? '#FFFFFF' : c.roofColor;
        ctx.fillRect(rx, baseY - 8 + r, rw, 1);
      }
      // Snow eaves
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(c.x - 2, baseY - 1, c.w + 4, 2);

      // Door
      ctx.fillStyle = '#3B2316';
      ctx.fillRect(c.x + Math.floor(c.w / 2) - 3, GROUND_Y - 9, 6, 9);
      ctx.fillStyle = '#F7C948';
      ctx.fillRect(c.x + Math.floor(c.w / 2) + 1, GROUND_Y - 5, 1, 1);

      // Warm glowing windows (sparkle extra bright when a gift lands!)
      const winColor = c.cheerTimer > 0 ? '#FFF7B8' : '#FFB940';
      const winInner = c.cheerTimer > 0 ? '#FFFFFF' : '#FFE484';
      const winPositions = [c.x + 4, c.x + c.w - 10];
      for (const wx of winPositions) {
        ctx.fillStyle = '#2B1B12';
        ctx.fillRect(wx - 1, baseY + 5, 7, 7);
        ctx.fillStyle = winColor;
        ctx.fillRect(wx, baseY + 6, 5, 5);
        ctx.fillStyle = winInner;
        ctx.fillRect(wx, baseY + 6, 2, 2);
        // Window mullions
        ctx.fillStyle = '#5B3926';
        ctx.fillRect(wx + 2, baseY + 6, 1, 5);
        ctx.fillRect(wx, baseY + 8, 5, 1);
      }
    }

    // Little pixel snowman next to town tree
    const smx = 136;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(smx, GROUND_Y - 5, 5, 5);
    ctx.fillRect(smx + 1, GROUND_Y - 9, 3, 4);
    ctx.fillStyle = '#D93036';
    ctx.fillRect(smx + 1, GROUND_Y - 6, 4, 1); // scarf
    ctx.fillStyle = '#1B1F33';
    ctx.fillRect(smx + 1, GROUND_Y - 11, 3, 2); // hat
    ctx.fillRect(smx, GROUND_Y - 9, 5, 1);
  }

  private drawMiniPine(ctx: CanvasRenderingContext2D, cx: number, groundY: number, height: number): void {
    ctx.fillStyle = '#4A2E1B';
    ctx.fillRect(cx - 1, groundY - 4, 3, 4);
    for (let y = 0; y < height - 4; y++) {
      const w = 1 + Math.floor((y / (height - 4)) * 10);
      ctx.fillStyle = y % 5 === 0 ? '#DCEEFF' : y % 2 === 0 ? '#1A6B4A' : '#135238';
      ctx.fillRect(cx - Math.floor(w / 2), groundY - height + y, w, 1);
    }
  }

  private drawTownChristmasTree(ctx: CanvasRenderingContext2D, cx: number, groundY: number): void {
    // Trunk
    ctx.fillStyle = '#5C3822';
    ctx.fillRect(cx - 2, groundY - 5, 5, 5);

    // Evergreen tiers
    for (let y = 0; y < 28; y++) {
      const tierWidth = 2 + Math.floor((y % 10) * 1.1) + Math.floor(y / 9) * 5;
      ctx.fillStyle = y % 3 === 0 ? '#248F61' : '#196B48';
      ctx.fillRect(cx - Math.floor(tierWidth / 2), groundY - 33 + y, tierWidth, 1);
    }

    // Glowing gold pixel star on top
    const starPulse = Math.floor(this.elapsed * 4) % 2 === 0;
    ctx.fillStyle = starPulse ? '#FFF5B8' : '#F7C948';
    ctx.fillRect(cx - 1, groundY - 36, 3, 3);
    ctx.fillRect(cx, groundY - 37, 1, 5);
    ctx.fillRect(cx - 2, groundY - 35, 5, 1);

    // Twinkling pixel bulbs
    const bulbs: Array<[number, number, string]> = [
      [-2, -26, '#FF4D5E'],
      [2, -23, '#49D5FF'],
      [-4, -19, '#F7C948'],
      [1, -17, '#FF4D5E'],
      [5, -14, '#49D5FF'],
      [-6, -12, '#F7C948'],
      [0, -10, '#FF94E8'],
      [6, -8, '#FF4D5E'],
      [-5, -7, '#49D5FF'],
    ];
    const blinkPhase = Math.floor(this.elapsed * 3);
    bulbs.forEach(([dx, dy, color], idx) => {
      const lit = (idx + blinkPhase) % 3 !== 0;
      ctx.fillStyle = lit ? color : '#0F452E';
      ctx.fillRect(cx + dx, groundY + dy, 2, 2);
    });
  }
}
