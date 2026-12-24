import Phaser from 'phaser';
import {
  FONT_STACK,
  GAME_HEIGHT,
  GAME_WIDTH,
} from '../game/constants';
import { SnowOverlay } from '../game/SnowOverlay';
import { drawPromptPill, notchedRectPoints } from '../game/ui';

const TOP_TEXT = 'SUPER EVA';
const MAIN_TOP_TEXT = 'BOZICNA';
const MAIN_BOTTOM_TEXT = 'AVANTURA';
const SIGN_TEXT = 'FEREZANI';

export class TitleScene extends Phaser.Scene {
  private snow!: SnowOverlay;
  private transitioning = false;
  private promptTween?: Phaser.Tweens.Tween;

  constructor() {
    super('Title');
  }

  create(): void {
    this.transitioning = false;

    this.add.image(0, 0, 'title-bg').setOrigin(0).setDepth(0);
    this.snow = new SnowOverlay(this, 40, 5);

    this.buildLogo();
    this.buildSign();
    this.buildPrompt();

    this.cameras.main.fadeIn(300, 5, 11, 28);

    this.input.once('pointerdown', () => this.beginStory());
  }

  update(_time: number, delta: number): void {
    this.snow.update(delta);
  }

  private beginStory(): void {
    if (this.transitioning) {
      return;
    }
    this.transitioning = true;
    this.promptTween?.stop();
    this.cameras.main.fadeOut(220, 5, 11, 28);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('Story');
    });
  }

  private buildLogo(): void {
    const centerX = GAME_WIDTH / 2;
    const mainSize = 34;
    const centerGap = mainSize * 1.2;
    const padY = 19;
    const plateWidth = 324;
    const step = 5;

    const mainStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: FONT_STACK,
      fontSize: `${mainSize}px`,
      color: '#ffe9a8',
    };

    const mainTop = this.add
      .text(centerX, 0, MAIN_TOP_TEXT, mainStyle)
      .setOrigin(0.5)
      .setDepth(12);
    mainTop.setShadow(0, 4, '#b42a1e', 0, false, true);

    const mainBottom = this.add
      .text(centerX, 0, MAIN_BOTTOM_TEXT, mainStyle)
      .setOrigin(0.5)
      .setDepth(12);
    mainBottom.setShadow(0, 4, '#b42a1e', 0, false, true);

    const mainHeight = Math.max(mainTop.height, mainBottom.height);
    const plateHeight = mainHeight + centerGap + padY * 2;
    const plateCenterY = GAME_HEIGHT * 0.35;
    const plateTop = plateCenterY - plateHeight / 2;
    const plateBottom = plateTop + plateHeight;
    const plateLeft = centerX - plateWidth / 2;

    const plate = this.add.graphics().setDepth(10);
    plate.fillStyle(0x02040a, 0.5);
    plate.fillPoints(
      notchedRectPoints(plateLeft + 2, plateTop + 5, plateWidth, plateHeight, step),
      true,
    );
    plate.fillStyle(0x05070d, 1);
    plate.fillPoints(notchedRectPoints(plateLeft, plateTop, plateWidth, plateHeight, step), true);

    mainTop.setPosition(centerX, plateCenterY - centerGap / 2);
    mainBottom.setPosition(centerX, plateCenterY + centerGap / 2);

    // Slanted "SUPER EVA" riding the top of the black plate.
    const topText = this.add
      .text(centerX, 0, TOP_TEXT, {
        fontFamily: FONT_STACK,
        fontSize: '30px',
        color: '#ffd45a',
      })
      .setOrigin(0.5)
      .setDepth(13);
    topText.setStroke('#2a1204', 4);
    topText.setShadow(0, 3, '#02040a', 0, true, true);
    topText.setRotation(-0.085);
    topText.setPosition(centerX, plateTop - topText.height * 0.5 + 9);

    // Small gold divider under the plate.
    const dividerY = plateBottom + 20;
    const divider = this.add.graphics().setDepth(11);
    divider.lineStyle(2, 0xf6cf78, 0.9);
    divider.lineBetween(centerX - 86, dividerY, centerX - 18, dividerY);
    divider.lineBetween(centerX + 18, dividerY, centerX + 86, dividerY);
    divider.fillStyle(0xf6cf78, 0.95);
    divider.fillPoints(
      [
        new Phaser.Geom.Point(centerX, dividerY - 5),
        new Phaser.Geom.Point(centerX + 5, dividerY),
        new Phaser.Geom.Point(centerX, dividerY + 5),
        new Phaser.Geom.Point(centerX - 5, dividerY),
      ],
      true,
    );

  }

  private buildSign(): void {
    const cx = GAME_WIDTH / 2;
    const cy = 421;
    const w = 224;
    const h = 70;

    const graphics = this.add.graphics().setDepth(14);

    // Post.
    graphics.fillStyle(0x7b8798, 1);
    graphics.fillRect(cx + 2, cy + h / 2 - 2, 3, 104);
    graphics.fillStyle(0xd6deea, 1);
    graphics.fillRect(cx - 5, cy + h / 2 - 2, 7, 104);
    graphics.fillStyle(0xb3bfce, 1);
    graphics.fillRect(cx - 1, cy + h / 2 - 2, 2, 104);
    graphics.fillStyle(0x6b7789, 1);
    graphics.fillRect(cx - 7, cy + h / 2 + 98, 14, 4);

    // Dark backing and yellow face.
    graphics.fillStyle(0x02040a, 0.35);
    graphics.fillRoundedRect(cx - w / 2 - 2, cy - h / 2 - 1, w + 6, h + 8, 8);
    graphics.fillStyle(0x3d4554, 1);
    graphics.fillRect(cx - w / 2 - 3, cy - h / 2 - 4, w + 6, h + 8);
    graphics.fillStyle(0xffd21c, 1);
    graphics.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 7);
    graphics.lineStyle(5, 0x141414, 1);
    graphics.strokeRoundedRect(cx - w / 2 + 7, cy - h / 2 + 7, w - 14, h - 14, 9);

    this.add
      .text(cx, cy + 1, SIGN_TEXT, {
        fontFamily: FONT_STACK,
        fontSize: '20px',
        color: '#141414',
      })
      .setOrigin(0.5)
      .setDepth(15);
  }

  private buildPrompt(): void {
    const y = 596;

    const pill = this.add.graphics().setDepth(16);
    drawPromptPill(pill, GAME_WIDTH / 2, y, 178, 28, 0x050b1c, 0.78);

    const text = this.add
      .text(GAME_WIDTH / 2, y, 'KLIKNI ZA POCETAK', {
        fontFamily: FONT_STACK,
        fontSize: '8px',
        color: '#ffe08a',
      })
      .setOrigin(0.5)
      .setDepth(17);

    this.promptTween = this.tweens.add({
      targets: [pill, text],
      alpha: { from: 1, to: 0.45 },
      duration: 720,
      yoyo: true,
      repeat: -1,
      hold: 180,
      ease: 'Sine.InOut',
    });
  }
}
