import {
  Application,
  BLEND_MODES,
  Container,
  Graphics,
  Sprite,
  type Renderer,
  type Texture,
} from "pixi.js";
import { Camera, Container3D } from "pixi3d/pixi7";

import type { GameTextures } from "./assets";
import { AudioManager } from "./audio";
import { Controls, type MoveHint } from "./controls";
import { Effects, Snowfall, createSparkleTexture } from "./effects";
import { Hud } from "./hud";

/** Must match --game-background in style.css. */
const GAME_BACKGROUND = 0x071120;
const BEST_SCORE_KEY = "super-eva-christmas-adventure:best-score";
const BASE_WIDTH = 390;

const PLAYER_WIDTH_BASE = 162;
const PLAYER_ASPECT = 420 / 360;
/** Basket rim position measured up from the bottom of the Eva artwork. */
const BASKET_RIM_FROM_BOTTOM = 150 / 420;
const PLAYER_BOTTOM_MARGIN = 22;
/** Catch-zone half width relative to Eva's sprite width (matches the basket). */
const CATCH_HALF_RATIO = 86 / 360;
const RIM_GRACE_BASE = 22;
const PLAYER_SPEED_BASE = 340;
const INPUT_SMOOTHING = 16;
const CATCH_ANIM_SECONDS = 0.3;
const PLAYER_LEAN_RADIANS = 0.07;
const SHADOW_OFFSET_BASE = 4.5;
const SHIELD_CENTER_RATIO = 0.42;
const SHIELD_RADIUS_RATIO = 0.62;

const START_LIVES = 3;
const FIRST_SPAWN_DELAY = 1.4;
/** Gentle around the 390 px reference width; ramps up over one minute. */
const SPAWN_START_INTERVAL = 1.35;
const SPAWN_MIN_INTERVAL = 0.62;
const DIFFICULTY_SECONDS = 60;
const FALL_SPEED_START = 165;
const FALL_SPEED_MAX = 255;

/** Enemies are introduced after the children have warmed up with candy. */
const ENEMY_START_TIME = 10;
const ENEMY_CHANCE_START = 0.1;
const ENEMY_CHANCE_MAX = 0.25;
const ENEMY_CHANCE_RAMP_SECONDS = 45;
const ENEMY_MAX_ACTIVE = 2;

const POWER_UP_START_TIME = 6;
const POWER_UP_CHANCE = 0.1;
const POWER_UP_MAX_ACTIVE = 1;
const SHIELD_DURATION_SECONDS = 8;
const HEART_BONUS_POINTS = 25;

const COMBO_STEP = 5;
const MAX_MULTIPLIER = 5;

const MISS_SHAKE_SECONDS = 0.18;
const MISS_FLASH_ALPHA = 0.16;

/** Sparkle trail left behind by candy and power-ups (never by enemies). */
const TRAIL_POOL_SIZE = 72;
const TRAIL_EMIT_INTERVAL = 0.055;
const TRAIL_LIFE_MIN = 0.38;
const TRAIL_LIFE_MAX = 0.64;

/** Every 500 points Grinch drops in to throw a short barrage of bombs. */
const BOSS_SCORE_STEP = 500;
const BOSS_BOMB_MIN = 5;
const BOSS_BOMB_MAX = 6;
const BOSS_ENTER_SECONDS = 0.9;
const BOSS_LEAVE_SECONDS = 0.8;
const BOSS_FIRST_THROW_DELAY = 0.55;
const BOSS_THROW_INTERVAL = 0.68;
const BOSS_RESUME_DELAY = 0.65;
const BOSS_WIDTH_BASE = 152;
/** Below the HUD panels and the control hint, so Grinch stays fully visible. */
const BOSS_TOP_BASE = 112;
const BOSS_BOMB_AIM_SPREAD = 54;
const BOSS_BOMB_LAUNCH_X = 55;
const BOSS_BOMB_LAUNCH_Y = 45;

type CandyTextureKey =
  | "bauble"
  | "wrapped"
  | "candyCane"
  | "gingerbread"
  | "goldstar";
type EnemyTextureKey = "coal" | "snowball" | "bomb";
type PowerUpTextureKey = "powerHeart" | "powerShield";

interface CandyKind {
  key: CandyTextureKey;
  value: number;
  weight: number;
  /** Display width at the 390 px reference width. */
  width: number;
  maxSpin: number;
  colors: number[];
  popupColor: number;
}

interface EnemyKind {
  key: EnemyTextureKey;
  weight: number;
  width: number;
  maxSpin: number;
  speedFactor: number;
  colors: number[];
}

interface PowerUpKind {
  key: PowerUpTextureKey;
  weight: number;
  width: number;
  maxSpin: number;
  colors: number[];
  popupColor: number;
}

const CANDY_KINDS: readonly CandyKind[] = [
  {
    key: "bauble",
    value: 10,
    weight: 34,
    width: 36,
    maxSpin: 1.7,
    colors: [0xff5d73, 0xffe3e7, 0xffd166, 0xffffff],
    popupColor: 0xfff4d6,
  },
  {
    key: "wrapped",
    value: 15,
    weight: 24,
    width: 50,
    maxSpin: 2,
    colors: [0xff6ea5, 0xffd166, 0xffffff],
    popupColor: 0xffe3ee,
  },
  {
    key: "gingerbread",
    value: 20,
    weight: 18,
    width: 38,
    maxSpin: 1.1,
    colors: [0xffd9a0, 0xf6c27f, 0xff6b73, 0xffffff],
    popupColor: 0xffe0b5,
  },
  {
    key: "candyCane",
    value: 25,
    weight: 16,
    width: 40,
    maxSpin: 1.8,
    colors: [0xff6b73, 0xffffff, 0xffd166, 0xffe8d8],
    popupColor: 0xfff1e0,
  },
  {
    key: "goldstar",
    value: 50,
    weight: 8,
    width: 42,
    maxSpin: 1.8,
    colors: [0xffe07a, 0xfff6c8, 0xffffff],
    popupColor: 0xffe07a,
  },
];

const ENEMY_KINDS: readonly EnemyKind[] = [
  {
    key: "coal",
    weight: 60,
    width: 58,
    maxSpin: 0.85,
    speedFactor: 1,
    colors: [0x9aa3b8, 0xff6b5e, 0x2b3045, 0xffffff],
  },
  {
    key: "snowball",
    weight: 40,
    width: 55,
    maxSpin: 1,
    speedFactor: 1.06,
    colors: [0xbfeaff, 0xffffff, 0x7cc8f5, 0x2f80c9],
  },
];

/** Only thrown by Grinch during a boss fight; never picked by random spawns. */
const BOSS_BOMB_KIND: EnemyKind = {
  key: "bomb",
  weight: 0,
  width: 52,
  maxSpin: 1.1,
  speedFactor: 1,
  colors: [0x2b3045, 0xffb347, 0xff5a4f, 0xffffff],
};

const POWER_UP_KINDS: readonly PowerUpKind[] = [
  {
    key: "powerHeart",
    weight: 45,
    width: 54,
    maxSpin: 1.2,
    colors: [0xffd166, 0xfff3b0, 0xff8fa0, 0xffffff],
    popupColor: 0xffb3c1,
  },
  {
    key: "powerShield",
    weight: 55,
    width: 56,
    maxSpin: 1.1,
    colors: [0x8bffe4, 0xffffff, 0x38bfb4],
    popupColor: 0x9af2e4,
  },
];

interface BaseItem {
  sprite: Sprite;
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
  speed: number;
  /** Horizontal speed in px/s; used by Grinch's aimed bombs. */
  vx: number;
  spin: number;
  /** Countdown until the next sparkle of the trail is emitted. */
  trailTimer: number;
}

interface CandyItem extends BaseItem {
  category: "candy";
  kind: CandyKind;
}

interface EnemyItem extends BaseItem {
  category: "enemy";
  kind: EnemyKind;
  glow: Sprite;
  glowBaseScale: number;
}

interface PowerUpItem extends BaseItem {
  category: "powerup";
  kind: PowerUpKind;
}

type FallingItem = CandyItem | EnemyItem | PowerUpItem;

type BossPhase = "idle" | "entering" | "throwing" | "leaving";

interface SpawnPlacement {
  x: number;
  y: number;
  vx?: number;
}

interface TrailParticle {
  sprite: Sprite;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  spin: number;
  baseScale: number;
}

interface FlyingCandy {
  sprite: Sprite;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  startScale: number;
  endScale: number;
  startRotation: number;
  endRotation: number;
  elapsed: number;
  duration: number;
  arcHeight: number;
}

interface Metrics {
  width: number;
  height: number;
  scale: number;
  safeTop: number;
  playerWidth: number;
  playerHeight: number;
  groundY: number;
  rimY: number;
  catchHalfWidth: number;
  minX: number;
  maxX: number;
}

const EMPTY_METRICS: Metrics = {
  width: 0,
  height: 0,
  scale: 1,
  safeTop: 0,
  playerWidth: 0,
  playerHeight: 0,
  groundY: 0,
  rimY: 0,
  catchHalfWidth: 0,
  minX: 0,
  maxX: 0,
};

const SHIELD_COLORS = [0x8bffe4, 0xffffff, 0x38bfb4];

export type GameState = "idle" | "playing" | "over";

export interface GameResult {
  score: number;
  best: number;
  isNewBest: boolean;
}

export interface GameSnapshot {
  state: GameState;
  score: number;
  lives: number;
  best: number;
  hint: MoveHint;
  playerX: number;
  minX: number;
  maxX: number;
  rimY: number;
  catchHalfWidth: number;
  elapsed: number;
  combo: number;
  multiplier: number;
  shieldTime: number;
  bossPhase: BossPhase;
  nextBossScore: number;
  items: {
    category: "candy" | "enemy" | "powerup";
    x: number;
    y: number;
    halfWidth: number;
    halfHeight: number;
    value: number;
  }[];
}

interface GameOptions {
  onGameOver?: (result: GameResult) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickWeighted<T extends { weight: number }>(kinds: readonly T[]): T {
  const total = kinds.reduce((sum, kind) => sum + kind.weight, 0);
  let roll = Math.random() * total;

  for (const kind of kinds) {
    roll -= kind.weight;
    if (roll <= 0) return kind;
  }

  return kinds[0];
}

function multiplierForCombo(combo: number): number {
  return 1 + Math.min(MAX_MULTIPLIER - 1, Math.floor(combo / COMBO_STEP));
}

/**
 * The playable game: Eva catches falling Christmas candy in her basket while
 * dodging grumpy coal and snowballs.
 *
 * 3D scene: an empty Pixi3D world/camera is kept as the game's 3D foundation.
 * Gameplay: PixiJS 2D sprites layered on top, using the same winter backdrop
 * as the title screen so the transition feels continuous.
 */
export class Game {
  readonly app: Application<HTMLCanvasElement>;
  readonly world: Container3D;
  readonly camera: Camera;

  private readonly host: HTMLElement;
  private readonly textures: GameTextures;
  private readonly audio: AudioManager;
  private readonly onGameOver?: (result: GameResult) => void;

  /**
   * Only kinds whose texture actually finished loading can spawn. This keeps a
   * partially loaded / stale asset set from crashing the game loop.
   */
  private readonly candyKinds: readonly CandyKind[];
  private readonly enemyKinds: readonly EnemyKind[];
  private readonly powerUpKinds: readonly PowerUpKind[];

  private readonly scene = new Container();
  private readonly playfield = new Container();
  private readonly background: Sprite;
  private readonly snowfall: Snowfall;
  private readonly shadow = new Graphics();
  private readonly trailView = new Container();
  private readonly trailTexture: Texture;
  private readonly trailParticles: TrailParticle[] = [];
  private readonly itemsView = new Container();
  private readonly shieldView = new Graphics();
  private readonly player: Sprite;
  private readonly bossSprite: Sprite;
  private readonly effects: Effects;
  private readonly flash = new Graphics();
  private readonly hud: Hud;
  private readonly flyingView = new Container();
  private readonly flyingCandies: FlyingCandy[] = [];
  private readonly controls: Controls;
  private readonly resizeObserver: ResizeObserver;

  private metrics: Metrics = { ...EMPTY_METRICS };
  private state: GameState = "idle";
  private readonly items: FallingItem[] = [];

  private playerX = 0;
  private score = 0;
  private lives = START_LIVES;
  private best = 0;
  private elapsed = 0;
  private spawnTimer = FIRST_SPAWN_DELAY;
  private input = 0;
  private catchAnim = 1;
  private shakeTime = 0;
  private shakeStrength = 0;
  private flashAlpha = 0;
  private combo = 0;
  private multiplier = 1;
  private shieldTime = 0;
  private shieldFlash = 0;
  private time = 0;

  private bossPhase: BossPhase = "idle";
  private bossPhaseTime = 0;
  private bossBombsLeft = 0;
  private bossThrowTimer = 0;
  private bossThrowAnim = 0;
  private bossPending = false;
  private nextBossScore = BOSS_SCORE_STEP;

  constructor(
    host: HTMLElement,
    canvas: HTMLCanvasElement,
    textures: GameTextures,
    audio: AudioManager,
    options: GameOptions = {},
  ) {
    this.host = host;
    this.textures = textures;
    this.audio = audio;
    this.onGameOver = options.onGameOver;
    this.candyKinds = CANDY_KINDS.filter((kind) => Boolean(textures[kind.key]));
    this.enemyKinds = ENEMY_KINDS.filter((kind) => Boolean(textures[kind.key]));
    this.powerUpKinds = POWER_UP_KINDS.filter((kind) =>
      Boolean(textures[kind.key]),
    );
    this.best = this.readBestScore();

    this.app = new Application<HTMLCanvasElement>({
      view: canvas,
      backgroundColor: GAME_BACKGROUND,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      powerPreference: "high-performance",
    });

    // Empty Pixi3D scene root; the camera is not added to the stage because
    // Pixi3D uses Camera.main for the standard 3D render pipeline.
    this.world = new Container3D();
    this.app.stage.addChild(this.world);
    this.camera = new Camera(this.app.renderer as unknown as Renderer);

    this.app.stage.addChild(this.scene);

    this.background = new Sprite(textures.background);
    this.background.anchor.set(0.5);

    this.snowfall = new Snowfall(this.app.renderer);
    this.player = new Sprite(textures.eva);
    this.player.anchor.set(0.5, 1);
    this.bossSprite = new Sprite(textures.grinch);
    this.bossSprite.anchor.set(0.5);
    this.bossSprite.visible = false;
    this.effects = new Effects(this.app.renderer);
    this.trailTexture = createSparkleTexture(this.app.renderer);
    this.hud = new Hud(textures);
    this.hud.view.visible = false;
    this.shieldView.visible = false;

    for (let i = 0; i < TRAIL_POOL_SIZE; i++) {
      const sprite = new Sprite(this.trailTexture);
      sprite.anchor.set(0.5);
      sprite.blendMode = BLEND_MODES.ADD;
      sprite.visible = false;
      this.trailView.addChild(sprite);
      this.trailParticles.push({
        sprite,
        active: false,
        life: 0,
        maxLife: 0,
        vx: 0,
        vy: 0,
        spin: 0,
        baseScale: 0,
      });
    }

    // Eva first, then the sparkle trail, Grinch (behind the bombs he throws),
    // falling items in front of her, the shield bubble and finally bursts /
    // popups on top of everything.
    this.playfield.addChild(
      this.shadow,
      this.player,
      this.trailView,
      this.bossSprite,
      this.itemsView,
      this.shieldView,
      this.effects.view,
    );
    this.scene.addChild(
      this.background,
      this.snowfall.view,
      this.playfield,
      this.flash,
      this.hud.view,
      this.flyingView,
    );

    this.controls = new Controls(canvas, {
      onHintChange: (hint) => this.hud.setHint(hint),
    });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.resize();

    this.app.ticker.add(this.update);
  }

  start(): void {
    if (this.state === "playing") return;

    const m = this.metrics;

    this.clearItems();
    this.clearFlyingCandies();
    this.clearTrail();
    this.effects.clear();

    this.score = 0;
    this.lives = START_LIVES;
    this.elapsed = 0;
    this.spawnTimer = FIRST_SPAWN_DELAY;
    this.input = 0;
    this.catchAnim = 1;
    this.shakeTime = 0;
    this.shakeStrength = 0;
    this.flashAlpha = 0;
    this.flash.alpha = 0;
    this.flash.visible = false;
    this.combo = 0;
    this.multiplier = 1;
    this.shieldTime = 0;
    this.shieldFlash = 0;
    this.shieldView.visible = false;
    this.resetBoss();
    this.nextBossScore = BOSS_SCORE_STEP;
    this.playfield.position.set(0, 0);

    this.playerX = m.width / 2;
    this.player.rotation = 0;
    this.playerTeleport();

    this.hud.view.visible = true;
    this.hud.setScore(0);
    this.hud.setLives(START_LIVES);
    this.hud.setMultiplier(1);
    this.hud.setHint(this.controls.hint);

    this.state = "playing";

    // Must happen inside the Play / Play Again click: mobile audio and iOS
    // tilt permission both require a user gesture.
    this.audio.unlock();
    this.audio.setMusicDucked(false);
    this.audio.playClick();

    this.controls.reset();
    this.controls.startTilt();
  }

  getSnapshot(): GameSnapshot {
    return {
      state: this.state,
      score: this.score,
      lives: this.lives,
      best: this.best,
      hint: this.controls.hint,
      playerX: this.playerX,
      minX: this.metrics.minX,
      maxX: this.metrics.maxX,
      rimY: this.metrics.rimY,
      catchHalfWidth: this.metrics.catchHalfWidth,
      elapsed: this.elapsed,
      combo: this.combo,
      multiplier: this.multiplier,
      shieldTime: this.shieldTime,
      bossPhase: this.bossPhase,
      nextBossScore: this.nextBossScore,
      items: this.items.map((item) => ({
        category: item.category,
        x: item.x,
        y: item.y,
        halfWidth: item.halfWidth,
        halfHeight: item.halfHeight,
        value: item.category === "candy" ? item.kind.value : 0,
      })),
    };
  }

  destroy(): void {
    this.app.ticker.remove(this.update);
    this.resizeObserver.disconnect();
    this.controls.destroy();
    this.app.destroy(true, { children: true, texture: true, baseTexture: true });
  }

  private resize(): void {
    const rect = this.host.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);

    const previous = this.metrics;
    const next = this.computeMetrics(width, height);

    this.app.renderer.resize(width, height);
    this.metrics = next;
    this.applyLayout(previous, next);
  }

  private computeMetrics(width: number, height: number): Metrics {
    const scale = width / BASE_WIDTH;
    const safeTop = this.readSafeTop();
    const playerWidth = PLAYER_WIDTH_BASE * scale;
    const playerHeight = playerWidth * PLAYER_ASPECT;
    const groundY = height - PLAYER_BOTTOM_MARGIN * scale;
    const rimY = groundY - playerHeight * BASKET_RIM_FROM_BOTTOM;
    const edge = Math.min(playerWidth / 2 + 4 * scale, width / 2);

    return {
      width,
      height,
      scale,
      safeTop,
      playerWidth,
      playerHeight,
      groundY,
      rimY,
      catchHalfWidth: playerWidth * CATCH_HALF_RATIO,
      minX: edge,
      maxX: Math.max(edge, width - edge),
    };
  }

  private applyLayout(previous: Metrics, next: Metrics): void {
    const { scale: s, width, height } = next;

    const texture = this.background.texture;
    const cover = Math.max(width / texture.width, height / texture.height);
    this.background.scale.set(cover);
    this.background.position.set(width / 2, height / 2);

    this.snowfall.layout(width, height, s);
    this.effects.layout(s);

    if (previous.width > 0) {
      const xRatio = width / previous.width;
      const yRatio = height / previous.height;
      const scaleRatio = s / previous.scale;

      this.playerX *= xRatio;

      for (const item of this.items) {
        item.x *= xRatio;
        item.y *= yRatio;
        item.speed *= scaleRatio;
        item.vx *= scaleRatio;
        item.halfWidth *= scaleRatio;
        item.halfHeight *= scaleRatio;
        item.sprite.scale.set(item.sprite.scale.x * scaleRatio);
        item.sprite.position.set(item.x, item.y);

        if (item.category === "enemy") {
          item.glowBaseScale *= scaleRatio;
          item.glow.scale.set(item.glowBaseScale);
          item.glow.position.set(item.x, item.y);
        }
      }

      this.effects.clear();
      this.clearFlyingCandies();
      this.clearTrail();
      this.flashAlpha = 0;
      this.flash.visible = false;
      this.shakeTime = 0;
      this.playfield.position.set(0, 0);
    } else {
      this.playerX = width / 2;
    }

    this.playerX = clamp(this.playerX, next.minX, next.maxX);
    this.player.scale.set(next.playerWidth / this.player.texture.width);
    this.player.position.set(this.playerX, next.groundY);
    this.bossSprite.scale.set(
      (BOSS_WIDTH_BASE * s) / this.bossSprite.texture.width,
    );

    this.shadow.clear();
    this.shadow
      .beginFill(0x061126, 0.3)
      .drawEllipse(0, 0, next.playerWidth * 0.33, next.playerWidth * 0.062)
      .endFill();
    this.shadow.position.set(
      this.playerX,
      next.groundY - SHADOW_OFFSET_BASE * s,
    );
    this.shadow.scale.set(1);

    this.shieldView.clear();
    this.shieldView
      .beginFill(0xa5f7e8, 0.14)
      .lineStyle({ width: 2.5 * s, color: 0xe4fffb, alpha: 0.85 })
      .drawCircle(0, 0, next.playerWidth * SHIELD_RADIUS_RATIO)
      .endFill();
    this.shieldView.position.set(
      this.playerX,
      next.groundY - next.playerHeight * SHIELD_CENTER_RATIO,
    );
    this.shieldView.visible = this.shieldTime > 0;

    this.flash.clear();
    this.flash
      .beginFill(0xff4560, 1)
      .drawRect(0, 0, width, height)
      .endFill();
    this.flash.alpha = 0;
    this.flash.visible = false;

    this.hud.layout(width, height, s, next.safeTop);
    this.hud.setHint(this.controls.hint);
    this.hud.setMultiplier(this.multiplier);
  }

  private readSafeTop(): number {
    const raw = window
      .getComputedStyle(this.host)
      .getPropertyValue("--safe-top");
    const value = Number.parseFloat(raw);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  private readBestScore(): number {
    try {
      const raw = window.localStorage.getItem(BEST_SCORE_KEY);
      const value = raw === null ? 0 : Number.parseInt(raw, 10);
      return Number.isFinite(value) && value > 0 ? value : 0;
    } catch {
      return 0;
    }
  }

  private writeBestScore(score: number): void {
    try {
      window.localStorage.setItem(BEST_SCORE_KEY, String(score));
    } catch {
      // Storage can be unavailable (private mode); the best score is optional.
    }
  }

  private readonly update = (delta: number): void => {
    const dt = Math.min(delta / 60, 0.05);
    if (this.state === "idle") return;

    this.time += dt;
    this.snowfall.update(dt, this.time);
    this.updateTrail(dt);
    this.effects.update(dt);
    this.updateFlyingCandies(dt);
    this.hud.update(dt);

    if (this.shieldFlash > 0) {
      this.shieldFlash = Math.max(0, this.shieldFlash - dt * 4);
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 3.4);
      this.flash.alpha = this.flashAlpha;
      this.flash.visible = this.flashAlpha > 0.002;
    }

    if (this.state === "playing") {
      this.updatePlaying(dt);
    }
  };

  private updatePlaying(dt: number): void {
    const m = this.metrics;
    const s = m.scale;

    this.elapsed += dt;

    if (this.shieldTime > 0) {
      this.shieldTime = Math.max(0, this.shieldTime - dt);
    }

    const target = clamp(this.controls.move, -1, 1);
    this.input += (target - this.input) * (1 - Math.exp(-INPUT_SMOOTHING * dt));
    if (Math.abs(this.input) < 0.003) this.input = 0;

    const previousX = this.playerX;
    const speed = PLAYER_SPEED_BASE * s;
    this.playerX = clamp(this.playerX + this.input * speed * dt, m.minX, m.maxX);
    const blocked =
      Math.abs(this.playerX - previousX) < 0.0001 && Math.abs(this.input) > 0.01;
    const lean = blocked ? 0 : this.input;

    if (this.bossPending && this.bossPhase === "idle") {
      this.startBossFight();
    }
    this.updateBoss(dt);

    // Normal candy / enemy / power-up waves pause while Grinch is on screen.
    if (this.bossPhase === "idle") {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const difficulty = Math.min(1, this.elapsed / DIFFICULTY_SECONDS);
        const interval =
          lerp(SPAWN_START_INTERVAL, SPAWN_MIN_INTERVAL, difficulty) *
          randomRange(0.88, 1.12);
        this.spawnTimer += Math.max(0.35, interval);
        this.spawnFallingItem();
      }
    }

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];

      item.x += item.vx * dt;
      item.y += item.speed * dt;
      item.sprite.position.set(item.x, item.y);
      item.sprite.rotation += item.spin * dt;

      if (item.category === "enemy") {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 7 + item.x * 0.04);
        item.glow.position.set(item.x, item.y);
        item.glow.scale.set(item.glowBaseScale * (1 + 0.14 * pulse));
        item.glow.alpha = 0.58 + 0.32 * pulse;
      } else {
        item.trailTimer -= dt;
        if (item.trailTimer <= 0) {
          item.trailTimer += TRAIL_EMIT_INTERVAL;
          if (item.trailTimer <= 0) item.trailTimer = TRAIL_EMIT_INTERVAL;
          this.emitTrail(item.x, item.y, item.halfWidth, item.kind.colors, s);
        }
      }

      const catchTop = m.rimY - item.halfHeight * 0.35;
      if (item.y < catchTop) continue;

      if (item.y <= m.rimY + RIM_GRACE_BASE * s) {
        const reach = m.catchHalfWidth + item.halfWidth * 0.18;
        if (Math.abs(item.x - this.playerX) <= reach) {
          if (item.category === "candy") {
            this.catchCandy(item, i);
          } else if (item.category === "enemy") {
            this.hitEnemy(item, i);
          } else {
            this.collectPowerUp(item, i);
          }
          if (this.state !== "playing") return;
        }
      } else if (item.category === "candy") {
        this.missCandy(item, i);
        if (this.state !== "playing") return;
      } else {
        // Enemies and power-ups that fall past are safely left alone.
        this.removeItem(i);
      }
    }

    this.catchAnim = Math.min(1, this.catchAnim + dt / CATCH_ANIM_SECONDS);
    const catchWave = Math.sin(this.catchAnim * Math.PI);
    const moveAmount = Math.min(1, Math.abs(this.input));
    const bob = Math.sin(this.elapsed * 14) * 1.4 * s * moveAmount;

    this.player.position.set(
      this.playerX,
      m.groundY + bob - catchWave * 6 * s,
    );
    this.player.rotation = lean * PLAYER_LEAN_RADIANS + catchWave * 0.015;
    this.shadow.position.x = this.playerX;
    this.shadow.scale.x = 1 - catchWave * 0.08;

    this.updateShieldVisual();
    this.updateShake(dt);
  }

  private updateShieldVisual(): void {
    const active = this.shieldTime > 0;
    this.shieldView.visible = active;
    if (!active) return;

    const m = this.metrics;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 8);

    this.shieldView.position.set(
      this.playerX,
      this.player.position.y - m.playerHeight * SHIELD_CENTER_RATIO,
    );
    this.shieldView.alpha = clamp(
      0.6 + 0.2 * pulse + 0.35 * this.shieldFlash,
      0,
      1,
    );
    this.shieldView.scale.set(1 + 0.03 * pulse + 0.06 * this.shieldFlash);
  }

  private updateShake(dt: number): void {
    if (this.shakeTime <= 0) {
      this.playfield.position.set(0, 0);
      return;
    }

    this.shakeTime = Math.max(0, this.shakeTime - dt);
    const strength = this.shakeStrength * (this.shakeTime / MISS_SHAKE_SECONDS);
    this.playfield.position.set(
      (Math.random() * 2 - 1) * strength,
      (Math.random() * 2 - 1) * strength * 0.7,
    );
  }

  private playerTeleport(): void {
    const m = this.metrics;
    this.player.position.set(this.playerX, m.groundY);
    this.player.rotation = 0;
    this.shadow.position.set(
      this.playerX,
      m.groundY - SHADOW_OFFSET_BASE * m.scale,
    );
    this.shadow.scale.set(1);
  }

  private spawnFallingItem(): void {
    let enemyCount = 0;
    let powerUpCount = 0;

    for (const item of this.items) {
      if (item.category === "enemy") enemyCount++;
      else if (item.category === "powerup") powerUpCount++;
    }

    if (
      this.powerUpKinds.length > 0 &&
      this.elapsed >= POWER_UP_START_TIME &&
      powerUpCount < POWER_UP_MAX_ACTIVE &&
      Math.random() < POWER_UP_CHANCE
    ) {
      this.spawnPowerUp();
      return;
    }

    const enemyChance = lerp(
      ENEMY_CHANCE_START,
      ENEMY_CHANCE_MAX,
      clamp(
        (this.elapsed - ENEMY_START_TIME) / ENEMY_CHANCE_RAMP_SECONDS,
        0,
        1,
      ),
    );

    if (
      this.enemyKinds.length > 0 &&
      this.elapsed >= ENEMY_START_TIME &&
      enemyCount < ENEMY_MAX_ACTIVE &&
      Math.random() < enemyChance
    ) {
      this.spawnEnemy();
    } else {
      this.spawnCandy();
    }
  }

  private createFallingBase(
    texture: Texture,
    baseWidth: number,
    maxSpin: number,
    speedFactorMin: number,
    speedFactorMax: number,
    placement?: SpawnPlacement,
  ): BaseItem {
    const m = this.metrics;
    const s = m.scale;
    const difficulty = Math.min(1, this.elapsed / DIFFICULTY_SECONDS);
    const displayWidth = baseWidth * s * randomRange(0.94, 1.07);

    const sprite = new Sprite(texture);
    sprite.anchor.set(0.5);
    sprite.scale.set(displayWidth / texture.width);

    const halfWidth = sprite.width / 2;
    const halfHeight = sprite.height / 2;
    const x = placement ? placement.x : randomRange(m.minX, m.maxX);
    const y = placement ? placement.y : -halfHeight - 14 * s;
    const speed =
      lerp(FALL_SPEED_START, FALL_SPEED_MAX, difficulty) *
      s *
      randomRange(speedFactorMin, speedFactorMax);
    const spin = randomRange(-maxSpin, maxSpin);

    sprite.position.set(x, y);
    sprite.rotation = randomRange(-0.3, 0.3);
    this.itemsView.addChild(sprite);

    return {
      sprite,
      x,
      y,
      halfWidth,
      halfHeight,
      speed,
      vx: placement?.vx ?? 0,
      spin,
      trailTimer: randomRange(0, TRAIL_EMIT_INTERVAL),
    };
  }

  /**
   * Leaves one tiny additive sparkle behind a falling candy or power-up. The
   * particles drift upward relative to the item, so a soft trail forms above it.
   */
  private emitTrail(
    x: number,
    y: number,
    itemHalfWidth: number,
    colors: number[],
    scale: number,
  ): void {
    const particle = this.trailParticles.find((candidate) => !candidate.active);
    if (!particle) return;

    particle.active = true;
    particle.life = 0;
    particle.maxLife = randomRange(TRAIL_LIFE_MIN, TRAIL_LIFE_MAX);
    particle.baseScale =
      (itemHalfWidth * 2 * randomRange(0.3, 0.56)) / this.trailTexture.width;
    particle.vx = randomRange(-14, 14) * scale;
    particle.vy = randomRange(-30, -4) * scale;
    particle.spin = randomRange(-2.6, 2.6);

    particle.sprite.visible = true;
    particle.sprite.alpha = 0.85;
    particle.sprite.tint =
      colors[Math.floor(Math.random() * colors.length)] ?? 0xffffff;
    particle.sprite.position.set(
      x + randomRange(-itemHalfWidth * 0.45, itemHalfWidth * 0.45),
      y + randomRange(-itemHalfWidth * 0.3, itemHalfWidth * 0.3),
    );
    particle.sprite.rotation = Math.random() * Math.PI;
    particle.sprite.scale.set(particle.baseScale);
  }

  private updateTrail(dt: number): void {
    for (const particle of this.trailParticles) {
      if (!particle.active) continue;

      particle.life += dt;
      if (particle.life >= particle.maxLife) {
        particle.active = false;
        particle.sprite.visible = false;
        continue;
      }

      const remaining = 1 - particle.life / particle.maxLife;
      particle.sprite.x += particle.vx * dt;
      particle.sprite.y += particle.vy * dt;
      particle.sprite.rotation += particle.spin * dt;
      particle.sprite.alpha = Math.min(1, remaining * 2) * 0.85;
      particle.sprite.scale.set(
        particle.baseScale * (0.35 + 0.65 * remaining),
      );
    }
  }

  private clearTrail(): void {
    for (const particle of this.trailParticles) {
      particle.active = false;
      particle.sprite.visible = false;
    }
  }

  private spawnCandy(): void {
    if (this.candyKinds.length === 0) return;

    const kind = pickWeighted(this.candyKinds);
    const base = this.createFallingBase(
      this.textures[kind.key],
      kind.width,
      kind.maxSpin,
      0.9,
      1.1,
    );

    this.items.push({ ...base, category: "candy", kind });
  }

  private spawnEnemy(): void {
    if (this.enemyKinds.length === 0) return;

    const kind = pickWeighted(this.enemyKinds);
    const base = this.createFallingBase(
      this.textures[kind.key],
      kind.width,
      kind.maxSpin,
      kind.speedFactor * 0.94,
      kind.speedFactor * 1.06,
    );

    this.addEnemy(kind, base);
  }

  /** Adds an enemy together with its pulsing red warning aura. */
  private addEnemy(kind: EnemyKind, base: BaseItem): void {
    // A pulsing red aura behind every dangerous item makes enemies readable
    // at a glance, even for young children.
    const s = this.metrics.scale;
    const glowTexture = this.textures.enemyGlow;
    const glow = new Sprite(glowTexture);
    const glowBaseScale = (kind.width * 2.35 * s) / glowTexture.width;
    glow.anchor.set(0.5);
    glow.position.set(base.x, base.y);
    glow.scale.set(glowBaseScale);
    glow.blendMode = BLEND_MODES.ADD;
    glow.alpha = 0.72;

    const spriteIndex = this.itemsView.getChildIndex(base.sprite);
    this.itemsView.addChildAt(glow, Math.max(0, spriteIndex));

    this.items.push({
      ...base,
      category: "enemy",
      kind,
      glow,
      glowBaseScale,
    });
  }

  private spawnPowerUp(): void {
    if (this.powerUpKinds.length === 0) return;

    const kind = pickWeighted(this.powerUpKinds);
    const base = this.createFallingBase(
      this.textures[kind.key],
      kind.width,
      kind.maxSpin,
      0.9,
      1.02,
    );

    this.items.push({ ...base, category: "powerup", kind });
  }

  private maybeTriggerBoss(): void {
    if (this.bossPhase !== "idle" || this.bossPending) return;
    if (this.score < this.nextBossScore) return;

    while (this.nextBossScore <= this.score) {
      this.nextBossScore += BOSS_SCORE_STEP;
    }
    this.bossPending = true;
  }

  private startBossFight(): void {
    this.bossPending = false;
    this.bossPhase = "entering";
    this.bossPhaseTime = 0;
    this.bossBombsLeft = Math.floor(
      randomRange(BOSS_BOMB_MIN, BOSS_BOMB_MAX + 1),
    );
    this.bossThrowTimer = BOSS_FIRST_THROW_DELAY;
    this.bossThrowAnim = 0;

    // A clean arena: during the event only Grinch's bombs fall.
    this.clearItems();
    this.clearTrail();

    this.bossSprite.visible = true;
    this.bossSprite.alpha = 1;
    this.bossSprite.rotation = 0;

    const m = this.metrics;
    this.effects.popup(
      m.width / 2,
      m.rimY - 170 * m.scale,
      "GRINCH!",
      0xb8ff7a,
    );
  }

  private getBossGeometry(m: Metrics): {
    homeY: number;
    offscreenY: number;
  } {
    const height =
      (BOSS_WIDTH_BASE *
        m.scale *
        this.bossSprite.texture.height) /
      this.bossSprite.texture.width;

    return {
      homeY: m.safeTop + BOSS_TOP_BASE * m.scale + height / 2,
      offscreenY: -height / 2 - 12 * m.scale,
    };
  }

  private updateBoss(dt: number): void {
    if (this.bossPhase === "idle") {
      this.bossSprite.visible = false;
      return;
    }

    const m = this.metrics;
    const s = m.scale;
    const geometry = this.getBossGeometry(m);
    const baseScale = (BOSS_WIDTH_BASE * s) / this.bossSprite.texture.width;

    this.bossPhaseTime += dt;
    this.bossThrowAnim = Math.max(0, this.bossThrowAnim - dt * 4.8);
    this.bossSprite.visible = true;
    this.bossSprite.scale.set(baseScale);

    if (this.bossPhase === "entering") {
      const t = clamp(this.bossPhaseTime / BOSS_ENTER_SECONDS, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const y =
        lerp(geometry.offscreenY, geometry.homeY, eased) +
        Math.sin(this.time * 4.2) * 3 * s;
      this.bossSprite.position.set(m.width / 2, y);
      this.bossSprite.rotation = Math.sin(this.time * 5) * 0.035 * t;

      if (t >= 1) {
        this.bossPhase = "throwing";
        this.bossPhaseTime = 0;
        this.bossThrowTimer = BOSS_FIRST_THROW_DELAY;
      }
      return;
    }

    if (this.bossPhase === "throwing") {
      const x = m.width / 2 + Math.sin(this.time * 2.1) * 7 * s;
      const y = geometry.homeY + Math.sin(this.time * 3.3) * 4 * s;
      this.bossSprite.position.set(x, y);
      this.bossSprite.rotation =
        Math.sin(this.time * 2.7) * 0.025 - this.bossThrowAnim * 0.1;
      this.bossSprite.scale.set(baseScale * (1 + this.bossThrowAnim * 0.03));

      if (this.bossBombsLeft > 0) {
        this.bossThrowTimer -= dt;
        if (this.bossThrowTimer <= 0) {
          this.spawnBossBomb(x, y);
          this.bossBombsLeft -= 1;
          this.bossThrowTimer = BOSS_THROW_INTERVAL;
          this.bossThrowAnim = 1;
        }
      } else if (!this.hasActiveBossBomb()) {
        this.bossPhase = "leaving";
        this.bossPhaseTime = 0;
        this.bossThrowAnim = 0;
      }
      return;
    }

    const t = clamp(this.bossPhaseTime / BOSS_LEAVE_SECONDS, 0, 1);
    const eased = t * t;
    this.bossSprite.position.set(
      m.width / 2 + Math.sin(t * Math.PI) * 10 * s,
      lerp(geometry.homeY, geometry.offscreenY, eased),
    );
    this.bossSprite.rotation = Math.sin(t * Math.PI) * 0.08;

    if (t >= 1) {
      this.resetBoss();
      this.spawnTimer = BOSS_RESUME_DELAY;
    }
  }

  private spawnBossBomb(bossX: number, bossY: number): void {
    const bombTexture = this.textures.bomb;
    if (!bombTexture) return;

    const kind = BOSS_BOMB_KIND;
    const m = this.metrics;
    const s = m.scale;
    const startX = clamp(
      bossX + BOSS_BOMB_LAUNCH_X * s,
      12 * s,
      m.width - 12 * s,
    );
    const base = this.createFallingBase(
      bombTexture,
      kind.width,
      kind.maxSpin,
      kind.speedFactor * 0.9,
      kind.speedFactor * 1.02,
      { x: startX, y: bossY + BOSS_BOMB_LAUNCH_Y * s },
    );

    // Aim near where Eva currently stands, with a little spread, so moving a
    // few steps is enough to dodge each bomb.
    const targetX = clamp(
      this.playerX +
        randomRange(-BOSS_BOMB_AIM_SPREAD, BOSS_BOMB_AIM_SPREAD) * s,
      m.minX,
      m.maxX,
    );
    const travelTime = Math.max(0.7, (m.rimY - base.y) / base.speed);
    base.vx = (targetX - base.x) / travelTime;

    this.addEnemy(kind, base);
  }

  private hasActiveBossBomb(): boolean {
    return this.items.some(
      (item) => item.category === "enemy" && item.kind.key === "bomb",
    );
  }

  private resetBoss(): void {
    this.bossPhase = "idle";
    this.bossPhaseTime = 0;
    this.bossBombsLeft = 0;
    this.bossThrowTimer = 0;
    this.bossThrowAnim = 0;
    this.bossPending = false;
    this.bossSprite.visible = false;
    this.bossSprite.rotation = 0;
  }

  private catchCandy(candy: CandyItem, index: number): void {
    const m = this.metrics;
    const s = m.scale;
    const isGold = candy.kind.key === "goldstar";
    const previousMultiplier = this.multiplier;
    const startX = this.playerX + (candy.x - this.playerX) * 0.25;
    const startY = m.rimY - 8 * s;
    const startScale = candy.sprite.scale.x;
    const startRotation = candy.sprite.rotation;

    this.removeItem(index);
    this.launchFlyingCandy(
      candy.kind,
      startX,
      startY,
      startScale,
      startRotation,
    );

    this.combo += 1;
    this.multiplier = multiplierForCombo(this.combo);
    const points = candy.kind.value * this.multiplier;

    this.score += points;
    this.hud.setScore(this.score);
    this.hud.setMultiplier(this.multiplier);
    this.catchAnim = 0;

    this.effects.burst(
      this.playerX,
      m.rimY - 4 * s,
      s,
      candy.kind.colors,
      isGold ? 14 : 8,
      isGold ? 1.25 : 1,
    );
    this.effects.popup(
      this.playerX + (candy.x - this.playerX) * 0.45,
      m.rimY - 14 * s,
      `+${points}`,
      candy.kind.popupColor,
    );

    if (this.multiplier > previousMultiplier) {
      this.effects.popup(
        m.width / 2,
        m.rimY - 150 * s,
        `NIZ x${this.multiplier}!`,
        0xffd166,
      );
      this.audio.playCombo(this.multiplier, 0.08);
    }

    if (isGold) {
      this.audio.playStar();
    } else {
      this.audio.playCatch(this.combo);
    }

    this.maybeTriggerBoss();
  }

  private launchFlyingCandy(
    kind: CandyKind,
    startX: number,
    startY: number,
    startScale: number,
    startRotation: number,
  ): void {
    const target = this.hud.getScoreTarget();
    const sprite = new Sprite(this.textures[kind.key]);
    sprite.anchor.set(0.5);
    sprite.position.set(startX, startY);
    sprite.scale.set(startScale);
    sprite.rotation = startRotation;
    this.flyingView.addChild(sprite);

    this.flyingCandies.push({
      sprite,
      startX,
      startY,
      targetX: target.x,
      targetY: target.y,
      startScale,
      endScale: (25 * this.metrics.scale) / sprite.texture.width,
      startRotation,
      endRotation: startRotation + Math.PI * 3,
      elapsed: 0,
      duration: 0.62,
      arcHeight: 95 * this.metrics.scale,
    });
  }

  private updateFlyingCandies(dt: number): void {
    for (let i = this.flyingCandies.length - 1; i >= 0; i--) {
      const flight = this.flyingCandies[i];
      flight.elapsed += dt;

      const t = Math.min(1, flight.elapsed / flight.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const x = lerp(flight.startX, flight.targetX, ease);
      const y =
        lerp(flight.startY, flight.targetY, ease) -
        Math.sin(Math.PI * t) * flight.arcHeight;

      flight.sprite.position.set(x, y);
      flight.sprite.scale.set(
        lerp(flight.startScale, flight.endScale, ease),
      );
      flight.sprite.rotation = lerp(
        flight.startRotation,
        flight.endRotation,
        ease,
      );
      flight.sprite.alpha =
        t > 0.8 ? Math.max(0, 1 - (t - 0.8) / 0.2) : 1;

      if (t >= 1) {
        flight.sprite.destroy();
        this.flyingCandies.splice(i, 1);
        this.hud.pulseScore();
      }
    }
  }

  private clearFlyingCandies(): void {
    for (const flight of this.flyingCandies) {
      flight.sprite.destroy();
    }
    this.flyingCandies.length = 0;
  }

  private collectPowerUp(powerUp: PowerUpItem, index: number): void {
    const m = this.metrics;
    const s = m.scale;
    const x = this.playerX + (powerUp.x - this.playerX) * 0.45;

    this.removeItem(index);
    this.catchAnim = 0;

    this.effects.burst(
      this.playerX,
      m.rimY - 4 * s,
      s,
      powerUp.kind.colors,
      powerUp.kind.key === "powerHeart" ? 12 : 14,
      1.1,
    );
    this.audio.playPowerUp();

    if (powerUp.kind.key === "powerHeart") {
      if (this.lives < START_LIVES) {
        this.lives += 1;
        this.hud.setLives(this.lives);
        this.effects.popup(x, m.rimY - 24 * s, "Srce!", powerUp.kind.popupColor);
      } else {
        this.score += HEART_BONUS_POINTS;
        this.hud.setScore(this.score);
        this.effects.popup(x, m.rimY - 24 * s, `+${HEART_BONUS_POINTS}`, 0xffe07a);
      }
      this.maybeTriggerBoss();
      return;
    }

    this.shieldTime = SHIELD_DURATION_SECONDS;
    this.shieldFlash = 1;
    this.shieldView.visible = true;
    this.effects.popup(x, m.rimY - 24 * s, "Štit!", powerUp.kind.popupColor);
  }

  private missCandy(candy: CandyItem, index: number): void {
    this.removeItem(index);
    this.breakCombo();
    this.audio.playMiss();
    this.loseLife(candy.x, [0xa9cdff, 0xffffff, 0xc7ddff], 6, 0.7);
  }

  private hitEnemy(enemy: EnemyItem, index: number): void {
    const m = this.metrics;
    const s = m.scale;

    this.removeItem(index);

    if (this.shieldTime > 0) {
      this.shieldFlash = 1;
      this.effects.popup(
        this.playerX + (enemy.x - this.playerX) * 0.35,
        m.rimY - 24 * s,
        "Blokirano!",
        0x9af2e4,
      );
      this.effects.burst(
        enemy.x,
        m.rimY + 4 * s,
        s,
        SHIELD_COLORS,
        10,
        1,
      );
      this.audio.playShieldBlock();
      return;
    }

    this.breakCombo();
    this.effects.popup(
      this.playerX + (enemy.x - this.playerX) * 0.35,
      m.rimY - 24 * s,
      "Joj!",
      0xffb3a8,
    );
    this.audio.playHurt();
    this.loseLife(enemy.x, enemy.kind.colors, 8, 1);
  }

  private breakCombo(): void {
    if (this.combo === 0 && this.multiplier === 1) return;
    this.combo = 0;
    this.multiplier = 1;
    this.hud.setMultiplier(1);
  }

  private loseLife(
    x: number,
    colors: number[],
    count: number,
    power: number,
  ): void {
    const m = this.metrics;
    const s = m.scale;

    this.lives = Math.max(0, this.lives - 1);
    this.hud.setLives(this.lives);

    this.flashAlpha = MISS_FLASH_ALPHA;
    this.flash.alpha = this.flashAlpha;
    this.flash.visible = true;
    this.shakeTime = MISS_SHAKE_SECONDS;
    this.shakeStrength = 4.5 * s;

    this.effects.burst(x, m.rimY + 6 * s, s, colors, count, power);

    if (this.lives <= 0) {
      this.endGame();
    }
  }

  private removeItem(index: number): void {
    const [item] = this.items.splice(index, 1);
    if (item?.category === "enemy") {
      item.glow.destroy();
    }
    item?.sprite.destroy();
  }

  private clearItems(): void {
    for (const item of this.items) {
      if (item.category === "enemy") {
        item.glow.destroy();
      }
      item.sprite.destroy();
    }
    this.items.length = 0;
  }

  private endGame(): void {
    if (this.state !== "playing") return;

    this.state = "over";
    this.input = 0;
    this.shakeTime = 0;
    this.shieldTime = 0;
    this.shieldFlash = 0;
    this.shieldView.visible = false;
    this.resetBoss();
    this.playfield.position.set(0, 0);

    this.player.rotation = 0;
    this.catchAnim = 1;
    this.playerTeleport();

    this.controls.reset();
    this.controls.stopTilt();

    this.audio.playGameOver();
    this.audio.setMusicDucked(true);

    const isNewBest = this.score > this.best;
    if (isNewBest) {
      this.best = this.score;
      this.writeBestScore(this.best);
    }

    this.onGameOver?.({
      score: this.score,
      best: this.best,
      isNewBest,
    });
  }
}
