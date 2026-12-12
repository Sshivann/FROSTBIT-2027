import type { HolidayMode } from '../canvas/heroScene';

interface NoteStep {
  freq: number;
  beats: number;
}

// Gentle 8-bit melody for Jingle Bells chorus (Hz, beats)
const JINGLE_BELLS: NoteStep[] = [
  { freq: 659.25, beats: 1 },
  { freq: 659.25, beats: 1 },
  { freq: 659.25, beats: 2 },
  { freq: 659.25, beats: 1 },
  { freq: 659.25, beats: 1 },
  { freq: 659.25, beats: 2 },
  { freq: 659.25, beats: 1 },
  { freq: 783.99, beats: 1 },
  { freq: 523.25, beats: 1.5 },
  { freq: 587.33, beats: 0.5 },
  { freq: 659.25, beats: 4 },
  { freq: 698.46, beats: 1 },
  { freq: 698.46, beats: 1 },
  { freq: 698.46, beats: 1.5 },
  { freq: 698.46, beats: 0.5 },
  { freq: 698.46, beats: 1 },
  { freq: 659.25, beats: 1 },
  { freq: 659.25, beats: 1 },
  { freq: 659.25, beats: 1 },
  { freq: 587.33, beats: 1 },
  { freq: 587.33, beats: 1 },
  { freq: 659.25, beats: 1 },
  { freq: 587.33, beats: 2 },
  { freq: 783.99, beats: 2 },
];

// Gentle 8-bit Auld Lang Syne opening for New Year mode
const AULD_LANG_SYNE: NoteStep[] = [
  { freq: 392.0, beats: 1 },
  { freq: 523.25, beats: 1.5 },
  { freq: 523.25, beats: 0.5 },
  { freq: 523.25, beats: 1 },
  { freq: 659.25, beats: 1 },
  { freq: 587.33, beats: 1.5 },
  { freq: 523.25, beats: 0.5 },
  { freq: 587.33, beats: 1 },
  { freq: 659.25, beats: 1 },
  { freq: 523.25, beats: 1.5 },
  { freq: 523.25, beats: 0.5 },
  { freq: 659.25, beats: 1 },
  { freq: 783.99, beats: 1 },
  { freq: 880.0, beats: 3 },
  { freq: 0, beats: 1 },
];

export class HolidayChiptuneSynth {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private timerId: number | null = null;
  private stepIdx = 0;
  private mode: HolidayMode = 'christmas';

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  public setMode(mode: HolidayMode): void {
    this.mode = mode;
    this.stepIdx = 0;
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public playGiftChime(): void {
    if (!this.isPlaying || !this.ctx) return;
    this.beep(880, 0.08, 'square', 0.045);
    window.setTimeout(() => this.beep(1174.66, 0.11, 'square', 0.04), 75);
  }

  public playFireworkChime(): void {
    if (!this.isPlaying || !this.ctx) return;
    this.beep(587.33, 0.07, 'triangle', 0.05);
    window.setTimeout(() => this.beep(987.77, 0.14, 'square', 0.04), 60);
  }

  public start(): void {
    if (this.isPlaying) return;
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!this.ctx) {
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.isPlaying = true;
    this.stepIdx = 0;
    this.scheduleNext();
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private scheduleNext(): void {
    if (!this.isPlaying) return;
    const melody = this.mode === 'newyear' ? AULD_LANG_SYNE : JINGLE_BELLS;
    const step = melody[this.stepIdx % melody.length];
    this.stepIdx = (this.stepIdx + 1) % melody.length;

    const beatMs = this.mode === 'newyear' ? 360 : 280;
    const durSec = (step.beats * beatMs) / 1000;

    if (step.freq > 0) {
      this.beep(step.freq, durSec * 0.82, 'square', 0.032);
    }

    this.timerId = window.setTimeout(() => this.scheduleNext(), step.beats * beatMs);
  }

  private beep(freq: number, duration: number, type: OscillatorType, volume: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}
