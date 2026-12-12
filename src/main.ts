import '../index.css';
import { HolidayChiptuneSynth } from './audio/holidaySynth';
import { HeroHolidayScene, type HolidayMode } from './canvas/heroScene';
import { GlobalPixelSnowfall, type SnowIntensity } from './canvas/snowfall';
import { PixelTreeDecorator } from './canvas/treeDecorator';
import { WishWallController } from './components/wishBoard';
import { getChristmasCountdown, getNewYearCountdown, pad2 } from './utils/countdown';
import type { OrnamentType } from './utils/treeState';

function initApp(): void {
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let mode: HolidayMode = 'christmas';
  let snowIntensity: SnowIntensity = 'cozy';
  let motionEnabled = !prefersReduced;

  // 1. Global Pixel Snowfall Canvas
  const snowCanvas = document.getElementById('snow-canvas') as HTMLCanvasElement | null;
  const snowfall = snowCanvas ? new GlobalPixelSnowfall(snowCanvas) : null;
  snowfall?.init(snowIntensity, !motionEnabled);

  // 2. Hero Animated Santa, Reindeer & Village Scene
  const heroCanvas = document.getElementById('hero-canvas') as HTMLCanvasElement | null;
  const sceneMetricEl = document.getElementById('scene-metric');
  const synth = new HolidayChiptuneSynth();

  let giftsCount = 0;
  let fireworksCount = 0;

  const updateSceneMetric = () => {
    if (!sceneMetricEl) return;
    if (mode === 'christmas') {
      sceneMetricEl.textContent = `${giftsCount} ${giftsCount === 1 ? 'gift' : 'gifts'} delivered · Click sky to drop gifts`;
    } else {
      sceneMetricEl.textContent = `${fireworksCount} ${fireworksCount === 1 ? 'firework' : 'fireworks'} launched · Click sky to burst`;
    }
  };

  const heroScene = heroCanvas
    ? new HeroHolidayScene(heroCanvas, {
        onGiftDelivered: (total) => {
          giftsCount = total;
          updateSceneMetric();
        },
        onFireworkLaunched: (total) => {
          fireworksCount = total;
          updateSceneMetric();
        },
      })
    : null;

  heroScene?.init(mode, !motionEnabled);
  updateSceneMetric();

  // 3. Interactive Pixel Tree Decorator
  const treeCanvas = document.getElementById('tree-canvas') as HTMLCanvasElement | null;
  const treeCountEl = document.getElementById('tree-ornament-count');
  const treeStatusEl = document.getElementById('tree-status');

  const treeDecorator = treeCanvas
    ? new PixelTreeDecorator(treeCanvas, {
        onChange: (count, status) => {
          if (treeCountEl) {
            treeCountEl.textContent = `${count} ${count === 1 ? 'ornament' : 'ornaments'} on tree`;
          }
          if (treeStatusEl) {
            treeStatusEl.textContent = status;
          }
        },
      })
    : null;

  treeDecorator?.init(!motionEnabled);

  // 4. Wish Wall & Postcard Composer
  const wishesRoot = document.getElementById('wishes');
  const wishWall = wishesRoot ? new WishWallController(wishesRoot) : null;

  // 5. Wire Header Primary CTA & Mobile Menu
  const headerCta = document.getElementById('header-wish-cta');
  headerCta?.addEventListener('click', () => {
    wishesRoot?.scrollIntoView({ behavior: motionEnabled ? 'smooth' : 'auto' });
    window.setTimeout(() => wishWall?.focusComposer(), motionEnabled ? 350 : 50);
  });

  const mobileMenuBtn = document.getElementById('mobile-menu-btn') as HTMLButtonElement | null;
  const mobileNav = document.getElementById('mobile-nav');
  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('is-open');
      mobileMenuBtn.setAttribute('aria-expanded', String(open));
      mobileMenuBtn.textContent = open ? 'Close' : 'Menu';
    });
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileNav.classList.remove('is-open');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileMenuBtn.textContent = 'Menu';
      });
    });
  }

  // 6. Wire Hero Mode Toggle (Christmas Eve / New Year Eve)
  const modeBtns = document.querySelectorAll<HTMLButtonElement>('[data-mode-btn]');
  const skyActionBtn = document.getElementById('sky-action-btn') as HTMLButtonElement | null;
  const xmasCard = document.getElementById('countdown-xmas-card');
  const nyCard = document.getElementById('countdown-ny-card');
  const heroHeading = document.getElementById('hero-heading');

  const applyMode = (nextMode: HolidayMode) => {
    mode = nextMode;
    document.body.dataset.mode = mode;
    heroScene?.setMode(mode);
    synth.setMode(mode);

    modeBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.modeBtn === mode));
    });

    if (skyActionBtn) {
      skyActionBtn.textContent = mode === 'christmas' ? 'Drop Gift' : 'Launch Firework';
    }
    if (heroHeading) {
      heroHeading.textContent =
        mode === 'christmas'
          ? 'Merry Pixel Christmas & Happy New Year'
          : 'Ring In 2027 Under Pixel Fireworks';
    }
    xmasCard?.classList.toggle('is-highlighted', mode === 'christmas');
    nyCard?.classList.toggle('is-highlighted', mode === 'newyear');
    updateSceneMetric();
  };

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.modeBtn as HolidayMode;
      if (target === 'christmas' || target === 'newyear') {
        applyMode(target);
      }
    });
  });

  skyActionBtn?.addEventListener('click', () => {
    if (mode === 'christmas') {
      heroScene?.dropGiftFromSleigh();
      synth.playGiftChime();
    } else {
      heroScene?.launchFirework();
      synth.playFireworkChime();
    }
  });

  // 7. Wire Snowfall Intensity Controls
  const snowBtns = document.querySelectorAll<HTMLButtonElement>('[data-snow-btn]');
  snowBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = (btn.dataset.snowBtn || 'cozy') as SnowIntensity;
      snowIntensity = next;
      snowfall?.setIntensity(next);
      snowBtns.forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
    });
  });

  // 8. Wire 8-Bit Music Box Toggle & Motion Toggle
  const musicBtn = document.getElementById('music-toggle-btn') as HTMLButtonElement | null;
  musicBtn?.addEventListener('click', () => {
    const playing = synth.toggle();
    musicBtn.setAttribute('aria-pressed', String(playing));
    musicBtn.textContent = playing ? 'Mute Music' : 'Play Music';
  });

  const motionBtn = document.getElementById('motion-toggle-btn') as HTMLButtonElement | null;
  const syncMotion = () => {
    document.documentElement.classList.toggle('reduced-motion', !motionEnabled);
    snowfall?.setReducedMotion(!motionEnabled);
    heroScene?.setReducedMotion(!motionEnabled);
    treeDecorator?.setReducedMotion(!motionEnabled);
    if (motionBtn) {
      motionBtn.setAttribute('aria-pressed', String(motionEnabled));
      motionBtn.textContent = motionEnabled ? 'Motion: On' : 'Motion: Off';
    }
  };
  syncMotion();

  motionBtn?.addEventListener('click', () => {
    motionEnabled = !motionEnabled;
    syncMotion();
  });

  // 9. Wire Pixel Tree Controls
  const ornamentBtns = document.querySelectorAll<HTMLButtonElement>('[data-ornament-type]');
  ornamentBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const type = (btn.dataset.ornamentType || 'red') as OrnamentType;
      treeDecorator?.setSelectedOrnament(type);
      ornamentBtns.forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
    });
  });

  const lightsBtn = document.getElementById('tree-lights-btn') as HTMLButtonElement | null;
  lightsBtn?.addEventListener('click', () => {
    if (!treeDecorator) return;
    const next = !treeDecorator.getLightsOn();
    treeDecorator.setLightsOn(next);
    lightsBtn.setAttribute('aria-pressed', String(next));
    lightsBtn.textContent = next ? 'Lights: On' : 'Lights: Off';
  });

  document.getElementById('tree-auto-btn')?.addEventListener('click', () => {
    treeDecorator?.autoDecorate();
  });

  document.getElementById('tree-clear-btn')?.addEventListener('click', () => {
    treeDecorator?.clearTree();
  });

  // 10. Live Holiday Countdowns (updates every second)
  const renderCountdowns = () => {
    const now = new Date();
    const xmas = getChristmasCountdown(now);
    const ny = getNewYearCountdown(now);

    const setVal = (id: string, val: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setVal('xmas-days', pad2(xmas.days));
    setVal('xmas-hours', pad2(xmas.hours));
    setVal('xmas-mins', pad2(xmas.minutes));
    setVal('xmas-secs', pad2(xmas.seconds));
    setVal(
      'xmas-subtitle',
      xmas.isToday
        ? `Merry Christmas ${xmas.targetYear}!`
        : `December 25, ${xmas.targetYear} · Local Time`
    );

    setVal('ny-days', pad2(ny.days));
    setVal('ny-hours', pad2(ny.hours));
    setVal('ny-mins', pad2(ny.minutes));
    setVal('ny-secs', pad2(ny.seconds));
    setVal(
      'ny-subtitle',
      ny.isToday
        ? `Happy New Year ${ny.targetYear}!`
        : `January 1, ${ny.targetYear} · Midnight`
    );
  };

  renderCountdowns();
  window.setInterval(renderCountdowns, 1000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
