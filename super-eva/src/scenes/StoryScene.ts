import Phaser from 'phaser';
import { FONT_STACK, GAME_HEIGHT, GAME_WIDTH } from '../game/constants';
import { SnowOverlay } from '../game/SnowOverlay';

export class StoryScene extends Phaser.Scene {
  private snow!: SnowOverlay;
  private transitioning = false;

  constructor() {
    super('Story');
  }

  create(): void {
    this.transitioning = false;

    this.add.image(0, 0, 'title-bg').setOrigin(0).setDepth(0);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x050b1c, 0.42).setOrigin(0).setDepth(1);
    this.snow = new SnowOverlay(this, 26, 3);

    this.add
      .text(GAME_WIDTH / 2, 34, 'FEREZANI, BOZICNA NOC', {
        fontFamily: FONT_STACK,
        fontSize: '9px',
        color: '#ffd45a',
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.buildIllustration();

    const blocks: Array<{ text: string; color: string }> = [
      { text: 'DJED MRAZ JE DONIO POKLONE U SELO FEREZANI.', color: '#eaf3ff' },
      { text: 'ALI GRINCH IH JE UKRAO I SAKRIO PO SELU!', color: '#ffd45a' },
      { text: 'POMOZI EVI DA PRONADE SVIH 6 POKLONA.', color: '#bfe3ff' },
    ];

    let y = 300;
    for (const block of blocks) {
      const text = this.add
        .text(GAME_WIDTH / 2, y, block.text, {
          fontFamily: FONT_STACK,
          fontSize: '9px',
          color: block.color,
          align: 'center',
          wordWrap: { width: 308 },
          lineSpacing: 7,
        })
        .setOrigin(0.5, 0)
        .setDepth(10);
      y += text.height + 16;
    }

    this.buildStartButton(Math.min(552, y + 26));

    this.add
      .text(GAME_WIDTH / 2, 612, 'KLIKNI ZA NASTAVAK', {
        fontFamily: FONT_STACK,
        fontSize: '8px',
        color: '#a9c2e8',
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.cameras.main.fadeIn(250, 5, 11, 28);
    this.input.once('pointerdown', () => this.goToVillage());
  }

  update(_time: number, delta: number): void {
    this.snow.update(delta);
  }

  private buildIllustration(): void {
    const g = this.add.graphics().setDepth(5);
    g.fillStyle(0xbfdcff, 0.12);
    g.fillEllipse(GAME_WIDTH / 2, 228, 304, 48);
    g.fillStyle(0xbfdcff, 0.1);
    g.fillEllipse(GAME_WIDTH / 2, 236, 236, 28);

    const santa = this.add.image(98, 152, 'santa').setScale(3).setDepth(8);
    const sack = this.add.image(146, 177, 'sack').setScale(3).setDepth(8);
    const hoard = [
      this.add.image(54, 206, 'gifts', 0).setScale(2.4).setDepth(9),
      this.add.image(82, 214, 'gifts', 1).setScale(2.4).setDepth(9),
      this.add.image(116, 214, 'gifts', 2).setScale(2.4).setDepth(9),
      this.add.image(146, 208, 'gifts', 0).setScale(2.2).setDepth(9),
    ];

    const grinch = this.add.image(272, 164, 'grinch', 0).setScale(3).setDepth(8);
    const grinchSack = this.add.image(312, 206, 'sack').setScale(2.6).setDepth(8);
    const stolenGift = this.add.image(238, 214, 'gifts', 1).setScale(2.4).setDepth(9);

    this.tweens.add({
      targets: [santa, sack],
      y: '-=5',
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    this.tweens.add({
      targets: [grinch, grinchSack],
      y: '-=4',
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
      delay: 200,
    });
    this.tweens.add({
      targets: [...hoard, stolenGift],
      angle: { from: -3, to: 3 },
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    this.add
      .text(96, 246, 'DJED MRAZ', {
        fontFamily: FONT_STACK,
        fontSize: '8px',
        color: '#ffd45a',
      })
      .setOrigin(0.5)
      .setDepth(10);
    this.add
      .text(276, 250, 'GRINCH', {
        fontFamily: FONT_STACK,
        fontSize: '8px',
        color: '#8ff0a4',
      })
      .setOrigin(0.5)
      .setDepth(10);
  }

  private buildStartButton(y: number): void {
    const button = this.add.container(GAME_WIDTH / 2, y).setDepth(11);
    const g = this.add.graphics();
    g.fillStyle(0x02040a, 0.4);
    g.fillRoundedRect(-80, -15, 168, 40, 9);
    g.fillStyle(0xffd45a, 1);
    g.fillRoundedRect(-84, -21, 168, 40, 9);
    g.fillStyle(0xffe9a8, 1);
    g.fillRoundedRect(-80, -18, 160, 6, 3);
    button.add(g);

    const label = this.add
      .text(0, -1, 'KRENIMO!', {
        fontFamily: FONT_STACK,
        fontSize: '11px',
        color: '#171006',
      })
      .setOrigin(0.5);
    button.add(label);

    this.tweens.add({
      targets: button,
      scale: { from: 1, to: 1.045 },
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  private goToVillage(): void {
    if (this.transitioning) {
      return;
    }
    this.transitioning = true;
    this.cameras.main.fadeOut(220, 5, 11, 28);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('Village');
    });
  }
}
