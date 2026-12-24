import catchUrl from "./assets/audio/catch.mp3";
import clickUrl from "./assets/audio/click.mp3";
import gameoverUrl from "./assets/audio/gameover.mp3";
import hurtUrl from "./assets/audio/hurt.mp3";
import musicUrl from "./assets/audio/music.mp3";
import powerupUrl from "./assets/audio/powerup.mp3";
import starUrl from "./assets/audio/star.mp3";

const MUTE_STORAGE_KEY = "super-eva-christmas-adventure:muted";
const MUSIC_MUTE_STORAGE_KEY =
  "super-eva-christmas-adventure:music-muted";

const MUSIC_VOLUME = 0.34;
const MUSIC_DUCK_FACTOR = 0.32;
const SFX_VOLUME = 0.82;

type AudioKey =
  | "music"
  | "catch"
  | "star"
  | "hurt"
  | "gameover"
  | "powerup"
  | "click";

const AUDIO_URLS: Record<AudioKey, string> = {
  music: musicUrl,
  catch: catchUrl,
  star: starUrl,
  hurt: hurtUrl,
  gameover: gameoverUrl,
  powerup: powerupUrl,
  click: clickUrl,
};

interface PlayOptions {
  volume?: number;
  rate?: number;
  delay?: number;
}

/**
 * Web Audio wrapper for the ElevenLabs-generated music and sound effects.
 *
 * Mobile browsers only allow audio after a user gesture, so `unlock()` must be
 * called from a click/tap handler (the Play / Play Again buttons do this).
 */
export class AudioManager {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicSource: AudioBufferSourceNode | null = null;

  private readonly buffers = new Map<AudioKey, AudioBuffer>();
  private loadPromise: Promise<void> | null = null;
  private musicWanted = false;
  private musicDucked = false;
  private mutedState = false;
  private musicMutedState = false;

  constructor() {
    try {
      this.mutedState =
        window.localStorage.getItem(MUTE_STORAGE_KEY) === "1";
      this.musicMutedState =
        window.localStorage.getItem(MUSIC_MUTE_STORAGE_KEY) === "1";
    } catch {
      this.mutedState = false;
      this.musicMutedState = false;
    }
  }

  get muted(): boolean {
    return this.mutedState;
  }

  get musicMuted(): boolean {
    return this.musicMutedState;
  }

  setMuted(muted: boolean): void {
    this.mutedState = muted;

    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? "1" : "0");
    } catch {
      // Storage can be unavailable (private mode); muting still works in-memory.
    }

    this.applyMasterGain(0.04);
  }

  /** Mute or unmute only the background music; sound effects stay audible. */
  setMusicMuted(muted: boolean): void {
    this.musicMutedState = muted;

    try {
      window.localStorage.setItem(
        MUSIC_MUTE_STORAGE_KEY,
        muted ? "1" : "0",
      );
    } catch {
      // Storage can be unavailable (private mode); muting still works in-memory.
    }

    this.applyMusicGain(0.04);
  }

  /** Start (or resume) audio. Call synchronously inside a click/tap handler. */
  unlock(): void {
    if (!this.context) {
      const Ctor =
        window.AudioContext ??
        (
          window as Window & {
            webkitAudioContext?: typeof AudioContext;
          }
        ).webkitAudioContext;
      if (!Ctor) return;

      const context = new Ctor({ latencyHint: "interactive" });
      this.context = context;

      const master = context.createGain();
      master.gain.value = this.mutedState ? 0 : 1;
      master.connect(context.destination);
      this.masterGain = master;

      const music = context.createGain();
      music.gain.value = this.musicTarget();
      music.connect(master);
      this.musicGain = music;

      const sfx = context.createGain();
      sfx.gain.value = SFX_VOLUME;
      sfx.connect(master);
      this.sfxGain = sfx;

      this.loadPromise = this.loadAll(context);
    }

    if (this.context.state === "suspended") {
      void this.context.resume().catch(() => undefined);
    }

    this.musicWanted = true;
    void this.startMusicWhenReady();
  }

  setMusicDucked(ducked: boolean): void {
    this.musicDucked = ducked;
    this.applyMusicGain(0.18);
  }

  playClick(): void {
    this.play("click", { volume: 0.85 });
  }

  playCatch(comboStep = 0): void {
    this.play("catch", {
      volume: 0.9,
      rate: 0.96 + Math.min(comboStep, 12) * 0.025,
    });
  }

  playStar(): void {
    this.play("star", { volume: 0.95 });
  }

  playCombo(multiplier: number, delay = 0): void {
    this.play("powerup", {
      volume: 0.68,
      rate: 0.98 + Math.min(3, Math.max(0, multiplier - 2)) * 0.06,
      delay,
    });
  }

  playHurt(): void {
    this.play("hurt", { volume: 0.95 });
  }

  playMiss(): void {
    this.play("hurt", { volume: 0.55, rate: 0.82 });
  }

  playShieldBlock(): void {
    this.play("powerup", { volume: 0.65, rate: 0.82 });
  }

  playPowerUp(): void {
    this.play("powerup", { volume: 0.9 });
  }

  playGameOver(): void {
    this.play("gameover", { volume: 0.95 });
  }

  play(name: AudioKey, options: PlayOptions = {}): void {
    const context = this.context;
    const buffer = this.buffers.get(name);
    const sfxGain = this.sfxGain;

    if (!context || !buffer || !sfxGain || this.mutedState) return;

    if (context.state === "suspended") {
      void context.resume().catch(() => undefined);
    }

    try {
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      source.playbackRate.value = options.rate ?? 1;
      gain.gain.value = options.volume ?? 1;
      source.connect(gain);
      gain.connect(sfxGain);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
      };
      source.start(context.currentTime + (options.delay ?? 0));
    } catch {
      // Audio is best-effort; a failure must never stop the game.
    }
  }

  private musicTarget(): number {
    if (this.musicMutedState) return 0;
    return MUSIC_VOLUME * (this.musicDucked ? MUSIC_DUCK_FACTOR : 1);
  }

  private applyMasterGain(timeConstant: number): void {
    const context = this.context;
    const gain = this.masterGain;
    if (!context || !gain) return;

    const target = this.mutedState ? 0 : 1;
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(target, now, timeConstant);
  }

  private applyMusicGain(timeConstant: number): void {
    const context = this.context;
    const gain = this.musicGain;
    if (!context || !gain) return;

    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(this.musicTarget(), now, timeConstant);
  }

  private async loadAll(context: AudioContext): Promise<void> {
    const entries = Object.entries(AUDIO_URLS) as [AudioKey, string][];

    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const response = await fetch(url);
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          const data = await response.arrayBuffer();
          const buffer = await context.decodeAudioData(data);
          this.buffers.set(key, buffer);
        } catch (error) {
          console.warn(`Zvuk "${key}" nije učitan.`, error);
        }
      }),
    );
  }

  private async startMusicWhenReady(): Promise<void> {
    if (!this.context || !this.musicGain) return;
    const loadPromise = this.loadPromise;
    if (!loadPromise) return;

    await loadPromise;

    if (!this.musicWanted || this.musicSource || !this.context) return;

    const buffer = this.buffers.get("music");
    if (!buffer) return;

    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.musicGain);
    source.start();
    this.musicSource = source;
  }
}
