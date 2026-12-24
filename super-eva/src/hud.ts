import { Container, Graphics, Sprite, Text, type Texture } from "pixi.js";

import type { MoveHint } from "./controls";

const FONT_UI = '"Fredoka Variable", "Fredoka", sans-serif';
const FONT_DISPLAY = '"Luckiest Guy", "Fredoka Variable", sans-serif';

const HINT_TEXT: Record<MoveHint, string> = {
  keyboard: "Strelicama za kretanje",
  hold: "Drži lijevu ili desnu stranu",
  tilt: "Nagni mobitel za kretanje",
};

const SCORE_PANEL_WIDTH = 158;
const LIVES_PANEL_WIDTH = 130;
const PANEL_HEIGHT = 58;
const PANEL_PADDING = 14;
const PANEL_TOP = 12;
const PANEL_GAP = 8;
const HEART_SIZE = 24;
const HEART_GAP = 7;
const HINT_HEIGHT = 27;

export interface HudTextures {
  heartFull: Texture;
  heartEmpty: Texture;
  candyCane: Texture;
}

export class Hud {
  readonly view = new Container();

  private readonly background = new Graphics();
  private readonly candyIcon: Sprite;
  private readonly scoreLabel: Text;
  private readonly scoreValue: Text;
  private readonly multiplierValue: Text;
  private readonly livesLabel: Text;
  private readonly hearts: Sprite[];
  private readonly hintText: Text;

  private readonly heartFull: Texture;
  private readonly heartEmpty: Texture;

  private width = 0;
  private scale = 0;
  private score = 0;
  private lives = 3;
  private multiplier = 1;
  private hintMode: MoveHint = "hold";

  private scorePulse = 0;
  private livesPulse = 0;
  private multiplierPulse = 0;
  private candyBaseScale = 1;
  private heartBaseScale = 1;

  private scoreRect = { x: 0, y: 0, w: 0, h: 0 };
  private livesRect = { x: 0, y: 0, w: 0, h: 0 };
  private comboRect = { x: 0, y: 0, w: 0, h: 0 };
  private hintRect = { x: 0, y: 0, w: 0, h: 0 };
  private heartY = 0;
  private heartX: number[] = [0, 0, 0];

  constructor(textures: HudTextures) {
    this.heartFull = textures.heartFull;
    this.heartEmpty = textures.heartEmpty;

    this.candyIcon = new Sprite(textures.candyCane);
    this.candyIcon.anchor.set(0.5);

    this.scoreLabel = new Text("BODOVI", {
      fontFamily: FONT_UI,
      fontSize: 10,
      fontWeight: "700",
      fill: 0xc3dcff,
      letterSpacing: 1.2,
    });
    this.scoreLabel.alpha = 0.92;

    this.scoreValue = new Text("0", {
      fontFamily: FONT_DISPLAY,
      fontSize: 30,
      fontWeight: "400",
      fill: 0xfff2cb,
      letterSpacing: 0.5,
    });

    this.multiplierValue = new Text("x2", {
      fontFamily: FONT_DISPLAY,
      fontSize: 17,
      fontWeight: "400",
      fill: 0xffd166,
      letterSpacing: 0.3,
    });
    this.multiplierValue.anchor.set(0.5);
    this.multiplierValue.visible = false;

    this.livesLabel = new Text("SRCA", {
      fontFamily: FONT_UI,
      fontSize: 10,
      fontWeight: "700",
      fill: 0xc3dcff,
      letterSpacing: 1.2,
    });
    this.livesLabel.alpha = 0.92;

    this.hintText = new Text("", {
      fontFamily: FONT_UI,
      fontSize: 12,
      fontWeight: "600",
      fill: 0xe9f3ff,
      letterSpacing: 0.2,
    });
    this.hintText.anchor.set(0.5);
    this.hintText.alpha = 0.94;

    this.hearts = [0, 1, 2].map(() => {
      const heart = new Sprite(this.heartFull);
      heart.anchor.set(0.5);
      return heart;
    });

    this.view.addChild(
      this.background,
      this.candyIcon,
      this.scoreLabel,
      this.scoreValue,
      this.multiplierValue,
      this.livesLabel,
      ...this.hearts,
      this.hintText,
    );
  }

  layout(width: number, height: number, scale: number, safeTop: number): void {
    void height;
    this.width = width;
    this.scale = scale;

    const pad = PANEL_PADDING * scale;
    const top = safeTop + PANEL_TOP * scale;
    const panelH = PANEL_HEIGHT * scale;

    this.scoreRect = {
      x: pad,
      y: top,
      w: SCORE_PANEL_WIDTH * scale,
      h: panelH,
    };
    this.livesRect = {
      x: width - pad - LIVES_PANEL_WIDTH * scale,
      y: top,
      w: LIVES_PANEL_WIDTH * scale,
      h: panelH,
    };

    const comboX = this.scoreRect.x + this.scoreRect.w + 6 * scale;
    const comboRight = this.livesRect.x - 6 * scale;
    this.comboRect = {
      x: comboX,
      y: top + (panelH - 32 * scale) / 2,
      w: Math.max(0, comboRight - comboX),
      h: 32 * scale,
    };

    const iconSize = 30 * scale;
    this.candyBaseScale = iconSize / this.candyIcon.texture.width;
    this.candyIcon.scale.set(this.candyBaseScale);
    this.candyIcon.position.set(
      this.scoreRect.x + 26 * scale,
      top + panelH / 2 + 1 * scale,
    );

    this.scoreLabel.style.fontSize = 10 * scale;
    this.scoreLabel.style.letterSpacing = 1.2 * scale;
    this.scoreLabel.position.set(this.scoreRect.x + 50 * scale, top + 9 * scale);

    this.scoreValue.style.fontSize = 30 * scale;
    this.scoreValue.style.letterSpacing = 0.5 * scale;
    this.scoreValue.position.set(this.scoreRect.x + 48 * scale, top + 20 * scale);
    this.scoreValue.scale.set(1);

    this.livesLabel.style.fontSize = 10 * scale;
    this.livesLabel.style.letterSpacing = 1.2 * scale;
    this.livesLabel.position.set(this.livesRect.x + 14 * scale, top + 9 * scale);

    const heartSize = HEART_SIZE * scale;
    const heartGap = HEART_GAP * scale;
    const rowWidth = heartSize * 3 + heartGap * 2;
    const startX =
      this.livesRect.x + (this.livesRect.w - rowWidth) / 2 + heartSize / 2;
    this.heartX = [
      startX,
      startX + heartSize + heartGap,
      startX + (heartSize + heartGap) * 2,
    ];
    this.heartY = top + 39 * scale;
    this.heartBaseScale = heartSize / this.heartFull.width;

    this.hearts.forEach((heart, index) => {
      heart.position.set(this.heartX[index], this.heartY);
      heart.scale.set(this.heartBaseScale);
      heart.texture = index < this.lives ? this.heartFull : this.heartEmpty;
    });

    this.multiplierValue.style.fontSize = 17 * scale;
    this.multiplierValue.position.set(
      this.comboRect.x + this.comboRect.w / 2,
      this.comboRect.y + this.comboRect.h / 2,
    );
    this.multiplierValue.scale.set(1);
    this.applyMultiplier();

    this.hintRect.h = HINT_HEIGHT * scale;
    this.hintRect.y = top + panelH + PANEL_GAP * scale;
    this.layoutHint();

    this.redraw();
  }

  getScoreTarget(): { x: number; y: number } {
    return { x: this.candyIcon.x, y: this.candyIcon.y };
  }

  pulseScore(): void {
    this.scorePulse = 1;
  }

  setScore(score: number): void {
    if (score !== this.score) {
      this.scorePulse = 1;
    }
    this.score = score;
    this.scoreValue.text = String(score);
  }

  setLives(lives: number): void {
    if (lives !== this.lives) {
      this.livesPulse = 1;
    }
    this.lives = lives;
    this.hearts.forEach((heart, index) => {
      heart.texture = index < lives ? this.heartFull : this.heartEmpty;
    });
  }

  setMultiplier(multiplier: number): void {
    const wasVisible = this.multiplier > 1;
    if (multiplier !== this.multiplier) {
      this.multiplierPulse = 1;
    }
    this.multiplier = multiplier;

    if (this.scale > 0) {
      this.applyMultiplier();
      if ((multiplier > 1) !== wasVisible) {
        this.redraw();
      }
    }
  }

  setHint(mode: MoveHint): void {
    if (mode === this.hintMode) return;
    this.hintMode = mode;
    if (this.scale > 0) {
      this.layoutHint();
      this.redraw();
    }
  }

  update(dt: number): void {
    if (this.scale <= 0) return;

    if (this.multiplierPulse > 0) {
      this.multiplierPulse = Math.max(0, this.multiplierPulse - dt * 4.5);
      this.multiplierValue.scale.set(1 + 0.24 * this.multiplierPulse);
    }

    if (this.scorePulse > 0) {
      this.scorePulse = Math.max(0, this.scorePulse - dt * 4.5);
      const bump = 1 + 0.14 * this.scorePulse;
      this.scoreValue.scale.set(bump);
      this.candyIcon.scale.set(this.candyBaseScale * (1 + 0.1 * this.scorePulse));
    }

    if (this.livesPulse > 0) {
      this.livesPulse = Math.max(0, this.livesPulse - dt * 3.5);
      const bump = 1 + 0.14 * this.livesPulse;
      for (const heart of this.hearts) {
        heart.scale.set(this.heartBaseScale * bump);
      }
    }
  }

  private applyMultiplier(): void {
    this.multiplierValue.text = `x${this.multiplier}`;
    this.multiplierValue.visible = this.multiplier > 1;
  }

  private layoutHint(): void {
    const s = this.scale;
    this.hintText.style.fontSize = 12 * s;
    this.hintText.style.letterSpacing = 0.2 * s;
    this.hintText.text = HINT_TEXT[this.hintMode];

    this.hintRect.w = Math.ceil(this.hintText.width) + 28 * s;
    this.hintRect.x = (this.width - this.hintRect.w) / 2;
    this.hintText.position.set(
      this.width / 2,
      this.hintRect.y + this.hintRect.h / 2,
    );
  }

  private redraw(): void {
    const s = this.scale;
    const g = this.background;
    g.clear();

    for (const rect of [this.scoreRect, this.livesRect]) {
      g.beginFill(0x06152f, 0.96)
        .drawRoundedRect(rect.x, rect.y, rect.w, rect.h, 18 * s)
        .endFill();
      g.lineStyle({ width: 1.5 * s, color: 0xa9c8ef, alpha: 0.28 })
        .drawRoundedRect(rect.x, rect.y, rect.w, rect.h, 18 * s)
        .lineStyle(0);
    }

    if (this.multiplier > 1 && this.comboRect.w > 0) {
      g.beginFill(0xffd166, 0.16)
        .lineStyle({ width: 1.5 * s, color: 0xffd166, alpha: 0.72 })
        .drawRoundedRect(
          this.comboRect.x,
          this.comboRect.y,
          this.comboRect.w,
          this.comboRect.h,
          14 * s,
        )
        .endFill()
        .lineStyle(0);
    }

    if (this.hintRect.w > 0) {
      g.beginFill(0x041024, 0.9)
        .drawRoundedRect(
          this.hintRect.x,
          this.hintRect.y,
          this.hintRect.w,
          this.hintRect.h,
          this.hintRect.h / 2,
        )
        .endFill();
      g.lineStyle({ width: 1.2 * s, color: 0xa9c8ef, alpha: 0.18 })
        .drawRoundedRect(
          this.hintRect.x,
          this.hintRect.y,
          this.hintRect.w,
          this.hintRect.h,
          this.hintRect.h / 2,
        )
        .lineStyle(0);
    }
  }
}
