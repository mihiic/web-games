import {
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Text,
  Texture,
  type IRenderer,
} from "pixi.js";

const SNOWFLAKE_COUNT = 26;
const DOT_TEXTURE_RADIUS = 8;
const DOT_TEXTURE_SIZE = DOT_TEXTURE_RADIUS * 2;

const SPARKLE_TEXTURE_SIZE = 36;
const PARTICLE_POOL_SIZE = 40;
const POPUP_POOL_SIZE = 6;
const POPUP_LIFE = 0.78;
const POPUP_FONT_SIZE = 24;

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function createDotTexture(renderer: IRenderer): Texture {
  const graphics = new Graphics();
  graphics
    .beginFill(0xffffff, 1)
    .drawCircle(
      DOT_TEXTURE_RADIUS,
      DOT_TEXTURE_RADIUS,
      DOT_TEXTURE_RADIUS,
    )
    .endFill();

  const texture = renderer.generateTexture(graphics, {
    region: new Rectangle(0, 0, DOT_TEXTURE_SIZE, DOT_TEXTURE_SIZE),
    resolution: 2,
  });
  graphics.destroy();
  return texture;
}

export function createSparkleTexture(renderer: IRenderer): Texture {
  const center = SPARKLE_TEXTURE_SIZE / 2;
  const points: number[] = [];

  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI / 4) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? 16 : 4.4;
    points.push(center + Math.cos(angle) * radius, center + Math.sin(angle) * radius);
  }

  const graphics = new Graphics();
  graphics.beginFill(0xffffff, 1).drawPolygon(points).endFill();

  const texture = renderer.generateTexture(graphics, {
    region: new Rectangle(
      0,
      0,
      SPARKLE_TEXTURE_SIZE,
      SPARKLE_TEXTURE_SIZE,
    ),
    resolution: 2,
  });
  graphics.destroy();
  return texture;
}

/** Gentle falling snow behind the gameplay layer. */
export class Snowfall {
  readonly view = new Container();

  private readonly texture: Texture;
  private readonly flakes: {
    sprite: Sprite;
    xNorm: number;
    yNorm: number;
    speed: number;
    swayNorm: number;
    phase: number;
    frequency: number;
    size: number;
  }[] = [];

  private width = 0;
  private height = 0;

  constructor(renderer: IRenderer) {
    this.texture = createDotTexture(renderer);
    const random = seededRandom(20261224);

    for (let i = 0; i < SNOWFLAKE_COUNT; i++) {
      const sprite = new Sprite(this.texture);
      sprite.anchor.set(0.5);
      sprite.alpha = 0.32 + random() * 0.48;
      this.view.addChild(sprite);

      this.flakes.push({
        sprite,
        xNorm: random(),
        yNorm: random(),
        speed: 0.035 + random() * 0.06,
        swayNorm: 0.004 + random() * 0.012,
        phase: random() * Math.PI * 2,
        frequency: 0.4 + random() * 0.8,
        size: 2.2 + random() * 3.1,
      });
    }
  }

  layout(width: number, height: number, scale: number): void {
    this.width = width;
    this.height = height;

    for (const flake of this.flakes) {
      flake.sprite.scale.set((flake.size * scale) / DOT_TEXTURE_SIZE);
    }
  }

  update(dt: number, time: number): void {
    if (this.width <= 0 || this.height <= 0) return;

    for (const flake of this.flakes) {
      flake.yNorm += flake.speed * dt;
      if (flake.yNorm > 1.06) {
        flake.yNorm = -0.06;
      }

      const x =
        flake.xNorm * this.width +
        Math.sin(time * flake.frequency + flake.phase) * flake.swayNorm * this.width;

      flake.sprite.position.set(x, flake.yNorm * this.height);
    }
  }
}

interface Particle {
  sprite: Sprite;
  active: boolean;
  vx: number;
  vy: number;
  gravity: number;
  life: number;
  maxLife: number;
  spin: number;
  baseScale: number;
}

interface Popup {
  text: Text;
  active: boolean;
  life: number;
  startX: number;
  startY: number;
  rise: number;
}

/** Sparkle bursts and floating score popups. */
export class Effects {
  readonly view = new Container();

  private readonly sparkleTexture: Texture;
  private readonly particlesLayer = new Container();
  private readonly popupsLayer = new Container();
  private readonly particles: Particle[] = [];
  private readonly popups: Popup[] = [];
  private scale = 1;

  constructor(renderer: IRenderer) {
    this.sparkleTexture = createSparkleTexture(renderer);
    this.view.addChild(this.particlesLayer, this.popupsLayer);

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const sprite = new Sprite(this.sparkleTexture);
      sprite.anchor.set(0.5);
      sprite.visible = false;
      this.particlesLayer.addChild(sprite);
      this.particles.push({
        sprite,
        active: false,
        vx: 0,
        vy: 0,
        gravity: 0,
        life: 0,
        maxLife: 0,
        spin: 0,
        baseScale: 1,
      });
    }

    for (let i = 0; i < POPUP_POOL_SIZE; i++) {
      const text = new Text("", {
        fontFamily: '"Fredoka Variable", "Fredoka", sans-serif',
        fontSize: POPUP_FONT_SIZE,
        fontWeight: "700",
        fill: 0xffffff,
        stroke: 0x172542,
        strokeThickness: 4.5,
        letterSpacing: 0.5,
        align: "center",
      });
      text.anchor.set(0.5);
      text.visible = false;
      this.popupsLayer.addChild(text);
      this.popups.push({
        text,
        active: false,
        life: 0,
        startX: 0,
        startY: 0,
        rise: 0,
      });
    }
  }

  layout(scale: number): void {
    this.scale = scale;

    for (const popup of this.popups) {
      popup.text.style.fontSize = POPUP_FONT_SIZE * scale;
      popup.text.style.strokeThickness = 4.5 * scale;
    }
  }

  burst(
    x: number,
    y: number,
    scale: number,
    colors: number[],
    count: number,
    power = 1,
  ): void {
    for (let i = 0; i < count; i++) {
      const particle = this.particles.find((candidate) => !candidate.active);
      if (!particle) break;

      const angle = Math.random() * Math.PI * 2;
      const speed = (70 + Math.random() * 170) * scale * power;

      particle.active = true;
      particle.sprite.visible = true;
      particle.sprite.alpha = 1;
      particle.sprite.position.set(
        x + (Math.random() - 0.5) * 10 * scale,
        y + (Math.random() - 0.5) * 6 * scale,
      );
      particle.sprite.tint =
        colors[Math.floor(Math.random() * colors.length)] ?? 0xffffff;
      particle.sprite.rotation = Math.random() * Math.PI;
      particle.baseScale =
        (0.26 + Math.random() * 0.42) * scale * (0.82 + 0.28 * power);
      particle.sprite.scale.set(particle.baseScale);
      particle.vx = Math.cos(angle) * speed;
      particle.vy = Math.sin(angle) * speed - 42 * scale * power;
      particle.gravity = 430 * scale;
      particle.spin = (Math.random() - 0.5) * 11;
      particle.life = 0;
      particle.maxLife = 0.45 + Math.random() * 0.38;
    }
  }

  popup(x: number, y: number, text: string, fill: number): void {
    const popup = this.popups.find((candidate) => !candidate.active);
    if (!popup) return;

    const { scale } = this;
    popup.active = true;
    popup.life = POPUP_LIFE;
    popup.startX = x;
    popup.startY = y;
    popup.rise = 48 * scale;

    popup.text.text = text;
    popup.text.style.fill = fill;
    popup.text.position.set(x, y);
    popup.text.alpha = 1;
    popup.text.scale.set(0.7);
    popup.text.visible = true;
  }

  update(dt: number): void {
    for (const particle of this.particles) {
      if (!particle.active) continue;

      particle.life += dt;
      if (particle.life >= particle.maxLife) {
        particle.active = false;
        particle.sprite.visible = false;
        continue;
      }

      particle.vy += particle.gravity * dt;
      particle.sprite.x += particle.vx * dt;
      particle.sprite.y += particle.vy * dt;
      particle.sprite.rotation += particle.spin * dt;

      const remaining = 1 - particle.life / particle.maxLife;
      particle.sprite.alpha = Math.min(1, remaining * 1.6);
      particle.sprite.scale.set(particle.baseScale * (0.55 + 0.45 * remaining));
    }

    for (const popup of this.popups) {
      if (!popup.active) continue;

      popup.life -= dt;
      if (popup.life <= 0) {
        popup.active = false;
        popup.text.visible = false;
        continue;
      }

      const progress = 1 - popup.life / POPUP_LIFE;
      const eased = 1 - Math.pow(1 - progress, 2.2);
      const settle = Math.min(1, progress * 5);
      let popScale = 0.7 + 0.38 * settle;
      if (progress > 0.2) {
        popScale = 1.08 - Math.min(1, (progress - 0.2) / 0.2) * 0.08;
      }

      popup.text.x = popup.startX;
      popup.text.y = popup.startY - popup.rise * eased;
      popup.text.alpha =
        progress < 0.68 ? 1 : Math.max(0, 1 - (progress - 0.68) / 0.32);
      popup.text.scale.set(popScale);
    }
  }

  clear(): void {
    for (const particle of this.particles) {
      particle.active = false;
      particle.sprite.visible = false;
    }

    for (const popup of this.popups) {
      popup.active = false;
      popup.text.visible = false;
    }
  }
}
