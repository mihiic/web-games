import Phaser from 'phaser';
import { FONT_STACK, GAME_HEIGHT, GAME_WIDTH } from '../game/constants';

const IMAGE_ASSETS: Array<[key: string, file: string]> = [
  ['title-bg', 'title-bg.png'],
  ['village-bg', 'village-bg.png'],
  ['santa', 'santa.png'],
  ['sack', 'sack.png'],
  ['pine', 'pine.png'],
  ['snowman', 'snowman.png'],
  ['bush', 'bush.png'],
  ['snowpile', 'snowpile.png'],
  ['sled', 'sled.png'],
  ['snow-dot', 'snow-dot.png'],
  ['spark', 'spark.png'],
  ['puff', 'puff.png'],
];

const DIRECTIONS = ['down', 'left', 'right', 'up'] as const;
const CHARACTERS = ['eva'] as const;

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.add.text(cx, cy - 38, 'FEREZANI', {
      fontFamily: FONT_STACK,
      fontSize: '14px',
      color: '#ffd45a',
    }).setOrigin(0.5);

    this.add.rectangle(cx, cy, 180, 10, 0x1b2f52).setOrigin(0.5).setStrokeStyle(1, 0x5f7cab);
    const bar = this.add.rectangle(cx - 88, cy, 0, 6, 0xffd45a).setOrigin(0, 0.5);
    this.add.text(cx, cy + 26, 'UCITAVANJE...', {
      fontFamily: FONT_STACK,
      fontSize: '8px',
      color: '#b9d2ee',
    }).setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      bar.width = Math.round(176 * value);
    });

    this.load.setPath('assets');
    for (const [key, file] of IMAGE_ASSETS) {
      this.load.image(key, file);
    }
    this.load.spritesheet('eva', 'eva.png', { frameWidth: 16, frameHeight: 24 });
    this.load.spritesheet('grinch', 'grinch.png', { frameWidth: 20, frameHeight: 24 });
    this.load.spritesheet('gifts', 'gifts.png', { frameWidth: 12, frameHeight: 12 });
  }

  create(): void {
    for (const character of CHARACTERS) {
      DIRECTIONS.forEach((direction, row) => {
        this.anims.create({
          key: `${character}-walk-${direction}`,
          frames: [
            { key: character, frame: row * 3 + 1 },
            { key: character, frame: row * 3 + 2 },
          ],
          frameRate: 8,
          repeat: -1,
        });
      });
    }

    this.anims.create({
      key: 'grinch-run',
      frames: [
        { key: 'grinch', frame: 1 },
        { key: 'grinch', frame: 0 },
      ],
      frameRate: 9,
      repeat: -1,
    });

    this.scene.start('Title');
  }
}
