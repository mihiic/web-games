import Phaser from 'phaser';
import {
  DIRECTION_ROW,
  FONT_STACK,
  GAME_HEIGHT,
  GAME_WIDTH,
  GIFT_TOTAL,
  HUD_HEIGHT,
  PLAYER_MAX_X,
  PLAYER_MAX_Y,
  PLAYER_MIN_X,
  PLAYER_MIN_Y,
  PLAYER_SPEED,
  SPOT_DEFS,
  TIME_LIMIT_SECONDS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type Direction,
  type SpotContent,
  type SpotDef,
} from '../game/constants';
import { SnowOverlay } from '../game/SnowOverlay';

interface Spot extends SpotDef {
  index: number;
  sprite: Phaser.GameObjects.Image;
  content: SpotContent;
  giftFrame: number;
  done: boolean;
}

/** Eva walks up beside a searched object instead of standing on top of it. */
const SEARCH_OFFSET_X = 14;
const SEARCH_OFFSET_Y = 14;

export class VillageScene extends Phaser.Scene {
  private eva!: Phaser.GameObjects.Sprite;
  private grinch!: Phaser.GameObjects.Sprite;
  private snow!: SnowOverlay;
  private spots: Spot[] = [];
  private evaTarget = new Phaser.Math.Vector2();
  private camTarget!: Phaser.GameObjects.Zone;
  private marker!: Phaser.GameObjects.Image;
  private pendingSpot: Spot | null = null;
  private walking = false;
  private busy = false;
  private gameOver = false;
  private won = false;
  private foundCount = 0;
  private counterText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private hudGift!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Container;
  private timeLeftMs = 0;
  private shownSecond = -1;

  constructor() {
    super('Village');
  }

  create(): void {
    this.spots = [];
    this.pendingSpot = null;
    this.walking = false;
    this.busy = false;
    this.gameOver = false;
    this.won = false;
    this.foundCount = 0;
    this.shownSecond = -1;
    this.timeLeftMs = TIME_LIMIT_SECONDS * 1000;

    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setScroll(
      WORLD_WIDTH / 2 - GAME_WIDTH / 2,
      WORLD_HEIGHT - GAME_HEIGHT,
    );

    this.add.image(0, 0, 'village-bg').setOrigin(0).setDepth(0);

    this.buildSpots();
    this.buildCharacters();
    this.buildMarker();
    this.buildHud();
    this.refreshTimer();

    this.snow = new SnowOverlay(this, 34, 1400);
    this.buildHint();

    this.camTarget = this.add.zone(360, 880, 1, 1).setOrigin(0.5);
    this.cameras.main.startFollow(this.camTarget, true, 0.08, 0.08);

    this.input.on('pointerdown', this.onGroundPointer, this);
    this.cameras.main.fadeIn(300, 5, 11, 28);

    if (import.meta.env.DEV) {
      (window as unknown as { __village?: VillageScene }).__village = this;
    }
  }

  update(_time: number, delta: number): void {
    this.snow.update(delta);

    if (!this.gameOver && !this.won) {
      this.timeLeftMs = Math.max(0, this.timeLeftMs - Math.min(delta, 100));
      this.refreshTimer();
      if (this.timeLeftMs <= 0) {
        this.showLose();
        return;
      }
    }

    const dt = Math.min(delta / 1000, 0.05);
    const arrived = this.moveKid(this.eva, this.evaTarget, dt);

    if (arrived && this.walking) {
      this.walking = false;
      this.marker.setVisible(false);
      if (this.pendingSpot) {
        const spot = this.pendingSpot;
        this.pendingSpot = null;
        this.searchSpot(spot);
      }
    }

    this.camTarget.setPosition(this.eva.x, this.eva.y - 20);
  }

  // -------------------------------------------------------------------------
  // Setup
  // -------------------------------------------------------------------------

  private buildSpots(): void {
    const order = Phaser.Utils.Array.Shuffle(
      Array.from({ length: SPOT_DEFS.length }, (_value, index) => index),
    );
    const giftIndices = new Set(order.slice(0, GIFT_TOTAL));
    const grinchIndex = order[GIFT_TOTAL];

    SPOT_DEFS.forEach((definition, index) => {
      let content: SpotContent = 'empty';
      if (giftIndices.has(index)) {
        content = 'gift';
      } else if (index === grinchIndex) {
        content = 'grinch';
      }

      const sprite = this.add
        .image(definition.x, definition.y, definition.kind)
        .setOrigin(0.5, 1)
        .setScale(2)
        .setDepth(definition.y);

      const frame = sprite.frame;
      // Hit areas use texture space (0,0 is the frame's top-left) regardless of origin.
      const hitArea = new Phaser.Geom.Rectangle(-4, -4, frame.width + 8, frame.height + 10);
      sprite.setInteractive({
        hitArea,
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });

      const spot: Spot = {
        ...definition,
        index,
        sprite,
        content,
        giftFrame: Phaser.Math.Between(0, 2),
        done: false,
      };
      this.spots.push(spot);

      sprite.on(
        'pointerdown',
        (
          _pointer: Phaser.Input.Pointer,
          _localX: number,
          _localY: number,
          event: Phaser.Types.Input.EventData,
        ) => {
          event.stopPropagation();
          this.onSpotClicked(spot);
        },
      );
    });
  }

  private buildCharacters(): void {
    this.eva = this.add
      .sprite(360, 900, 'eva', 0)
      .setOrigin(0.5, 1)
      .setScale(2)
      .setDepth(900)
      .setData('dir', 'down');
    this.evaTarget.set(360, 900);

    this.grinch = this.add
      .sprite(0, 0, 'grinch', 0)
      .setOrigin(0.5, 1)
      .setScale(2.2)
      .setVisible(false)
      .setDepth(1600);
  }

  private buildMarker(): void {
    this.marker = this.add
      .image(0, 0, 'spark')
      .setDepth(1000)
      .setScale(1.7)
      .setVisible(false);
    this.tweens.add({
      targets: this.marker,
      angle: 360,
      duration: 2400,
      repeat: -1,
    });
  }

  private buildHud(): void {
    const hud = this.add.container(0, 0).setScrollFactor(0).setDepth(2000);

    const bar = this.add.graphics();
    bar.fillStyle(0x081326, 0.9);
    bar.fillRect(0, 0, GAME_WIDTH, HUD_HEIGHT);
    bar.lineStyle(1, 0x3f5f97, 0.85);
    bar.lineBetween(0, HUD_HEIGHT - 0.5, GAME_WIDTH, HUD_HEIGHT - 0.5);
    hud.add(bar);

    this.hudGift = this.add.image(20, 22, 'gifts', 0).setScale(1.4);
    hud.add(this.hudGift);

    this.counterText = this.add
      .text(36, 22, `POKLONI 0/${GIFT_TOTAL}`, {
        fontFamily: FONT_STACK,
        fontSize: '10px',
        color: '#ffe08a',
      })
      .setOrigin(0, 0.5);
    hud.add(this.counterText);

    this.timerText = this.add
      .text(GAME_WIDTH - 14, 22, '', {
        fontFamily: FONT_STACK,
        fontSize: '8px',
        color: '#bfe3ff',
      })
      .setOrigin(1, 0.5);
    hud.add(this.timerText);
  }

  private buildHint(): void {
    this.hint = this.add
      .container(GAME_WIDTH / 2, GAME_HEIGHT - 26)
      .setScrollFactor(0)
      .setDepth(2001);

    const g = this.add.graphics();
    g.fillStyle(0x050b1c, 0.68);
    g.fillRoundedRect(-98, -13, 196, 26, 8);
    this.hint.add(g);

    const label = this.add
      .text(0, 0, 'KLIKNI KAMO DA IDE', {
        fontFamily: FONT_STACK,
        fontSize: '8px',
        color: '#eaf4ff',
      })
      .setOrigin(0.5);
    this.hint.add(label);

    this.tweens.add({
      targets: this.hint,
      alpha: 0,
      delay: 7000,
      duration: 800,
      ease: 'Sine.InOut',
    });
  }

  private refreshTimer(): void {
    const total = Math.ceil(this.timeLeftMs / 1000);
    if (total === this.shownSecond) {
      return;
    }
    this.shownSecond = total;

    const minutes = Math.floor(total / 60)
      .toString()
      .padStart(2, '0');
    const seconds = (total % 60).toString().padStart(2, '0');
    this.timerText.setText(`VRIJEME ${minutes}:${seconds}`);
    this.timerText.setColor(total <= 15 ? '#ff8578' : '#bfe3ff');
  }

  // -------------------------------------------------------------------------
  // Input & movement
  // -------------------------------------------------------------------------

  private onGroundPointer(pointer: Phaser.Input.Pointer): void {
    if (this.busy || this.gameOver || this.walking) {
      return;
    }
    if (pointer.y < HUD_HEIGHT + 2) {
      return;
    }
    if (!pointer.leftButtonDown()) {
      return;
    }

    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    this.pendingSpot = null;
    this.walkTo(point.x, point.y);
  }

  private onSpotClicked(spot: Spot): void {
    if (this.busy || this.gameOver || spot.done) {
      return;
    }
    this.pendingSpot = spot;
    this.walkTo(spot.x + SEARCH_OFFSET_X, spot.y + SEARCH_OFFSET_Y, spot.x, spot.y + 18);
  }

  private walkTo(x: number, y: number, markerX = x, markerY = y + 2): void {
    const tx = Phaser.Math.Clamp(x, PLAYER_MIN_X, PLAYER_MAX_X);
    const ty = Phaser.Math.Clamp(y, PLAYER_MIN_Y, PLAYER_MAX_Y);

    this.evaTarget.set(tx, ty);
    this.walking = true;
    this.marker.setPosition(markerX, markerY).setVisible(true).setAlpha(0.95);
  }

  private moveKid(
    sprite: Phaser.GameObjects.Sprite,
    target: Phaser.Math.Vector2,
    dt: number,
  ): boolean {
    const dx = target.x - sprite.x;
    const dy = target.y - sprite.y;
    const distance = Math.hypot(dx, dy);
    const step = PLAYER_SPEED * dt;

    if (distance <= step || distance < 0.01) {
      if (distance > 0) {
        sprite.setPosition(target.x, target.y);
      }
      if (sprite.anims.isPlaying) {
        sprite.anims.stop();
      }
      const facing = (sprite.getData('dir') as Direction | undefined) ?? 'down';
      sprite.setFrame(DIRECTION_ROW[facing] * 3);
      sprite.setDepth(sprite.y);
      return true;
    }

    sprite.x += (dx / distance) * step;
    sprite.y += (dy / distance) * step;

    const direction: Direction =
      Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    sprite.setData('dir', direction);

    const animKey = `eva-walk-${direction}`;
    if (!sprite.anims.isPlaying || sprite.anims.currentAnim?.key !== animKey) {
      sprite.play(animKey, true);
    }
    sprite.setDepth(sprite.y);
    return false;
  }

  private faceUp(sprite: Phaser.GameObjects.Sprite): void {
    sprite.anims.stop();
    sprite.setData('dir', 'up');
    sprite.setFrame(DIRECTION_ROW.up * 3);
  }

  // -------------------------------------------------------------------------
  // Searching spots
  // -------------------------------------------------------------------------

  private searchSpot(spot: Spot): void {
    this.busy = true;
    spot.done = true;
    this.faceUp(this.eva);

    this.tweens.add({
      targets: spot.sprite,
      x: spot.x + 3,
      duration: 55,
      yoyo: true,
      repeat: 3,
      onComplete: () => {
        spot.sprite.x = spot.x;
        this.revealSpot(spot);
      },
    });
  }

  private revealSpot(spot: Spot): void {
    if (spot.content === 'gift') {
      this.revealGift(spot);
    } else if (spot.content === 'grinch') {
      this.revealGrinch(spot);
    } else {
      this.revealEmpty(spot);
    }
  }

  private revealGift(spot: Spot): void {
    const gift = this.add
      .image(spot.x, spot.y - 10, 'gifts', spot.giftFrame)
      .setScale(0.2)
      .setDepth(1600);

    this.tweens.add({
      targets: gift,
      y: spot.y - 42,
      scale: 2.2,
      duration: 280,
      ease: 'Back.Out',
    });

    this.spawnSparkles(spot.x, spot.y - 36, 7);
    this.floatingText(spot.x, spot.y - 72, 'POKLON!', '#ffe08a');

    this.time.delayedCall(440, () => {
      if (this.gameOver) {
        gift.destroy();
        return;
      }
      const cam = this.cameras.main;
      const targetX = cam.scrollX + 22;
      const targetY = cam.scrollY + 22;

      this.tweens.add({
        targets: gift,
        x: targetX,
        y: targetY,
        scale: 0.8,
        alpha: 0.95,
        duration: 540,
        ease: 'Cubic.In',
        onComplete: () => {
          gift.destroy();
          this.collectGift();
        },
      });
    });
  }

  private revealGrinch(spot: Spot): void {
    const direction = spot.x < WORLD_WIDTH / 2 ? -1 : 1;

    this.grinch
      .setPosition(spot.x, spot.y + 22)
      .setFlipX(direction < 0)
      .setVisible(true)
      .setDepth(1600);
    this.grinch.play('grinch-run', true);

    this.floatingText(spot.x, spot.y - 72, 'GRINCH!', '#8ff0a4');
    this.spawnPuffs(spot.x, spot.y - 8, 4);
    this.cameras.main.shake(150, 0.004);

    this.tweens.add({
      targets: this.grinch,
      x: spot.x + direction * (WORLD_WIDTH + 80),
      duration: 900,
      ease: 'Quad.In',
      onComplete: () => {
        this.grinch.setVisible(false);
        this.grinch.anims.stop();
        this.busy = false;
      },
    });
  }

  private revealEmpty(spot: Spot): void {
    this.spawnPuffs(spot.x, spot.y - 8, 4);
    this.floatingText(spot.x, spot.y - 66, 'NEMA NISTA...', '#cfe1f5');
    spot.sprite.setAlpha(0.9);
    this.time.delayedCall(480, () => {
      this.busy = false;
    });
  }

  private collectGift(): void {
    if (this.gameOver || this.won) {
      return;
    }
    this.foundCount += 1;
    this.counterText.setText(`POKLONI ${this.foundCount}/${GIFT_TOTAL}`);
    this.tweens.add({
      targets: this.hudGift,
      scale: { from: 1.4, to: 2.1 },
      duration: 140,
      yoyo: true,
      ease: 'Quad.Out',
    });

    if (this.foundCount >= GIFT_TOTAL) {
      this.won = true;
      this.time.delayedCall(650, () => this.showWin());
    } else {
      this.busy = false;
    }
  }

  // -------------------------------------------------------------------------
  // Effects
  // -------------------------------------------------------------------------

  private floatingText(x: number, y: number, message: string, color: string): void {
    const text = this.add
      .text(x, y, message, {
        fontFamily: FONT_STACK,
        fontSize: '9px',
        color,
        stroke: '#08111f',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(1700);

    this.tweens.add({
      targets: text,
      y: y - 22,
      alpha: 0,
      duration: 950,
      ease: 'Sine.Out',
      onComplete: () => text.destroy(),
    });
  }

  private spawnSparkles(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.3, 0.3);
      const distance = Phaser.Math.FloatBetween(20, 42);
      const spark = this.add
        .image(x + Phaser.Math.Between(-8, 8), y + Phaser.Math.Between(-8, 8), 'spark')
        .setDepth(1700)
        .setScale(Phaser.Math.FloatBetween(0.8, 1.5));

      this.tweens.add({
        targets: spark,
        x: spark.x + Math.cos(angle) * distance,
        y: spark.y + Math.sin(angle) * distance,
        angle: Phaser.Math.Between(-120, 120),
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(480, 720),
        ease: 'Cubic.Out',
        onComplete: () => spark.destroy(),
      });
    }
  }

  private spawnPuffs(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const puff = this.add
        .image(
          x + Phaser.Math.Between(-12, 12),
          y + Phaser.Math.Between(-8, 4),
          'puff',
        )
        .setDepth(1700)
        .setScale(Phaser.Math.FloatBetween(0.7, 1.15))
        .setAlpha(0.95);

      this.tweens.add({
        targets: puff,
        x: puff.x + Phaser.Math.Between(-20, 20),
        y: puff.y - Phaser.Math.Between(14, 30),
        scale: 1.9,
        alpha: 0,
        duration: Phaser.Math.Between(450, 650),
        ease: 'Cubic.Out',
        onComplete: () => puff.destroy(),
      });
    }
  }

  // -------------------------------------------------------------------------
  // Win / lose screens
  // -------------------------------------------------------------------------

  private showWin(): void {
    this.gameOver = true;
    this.won = true;
    this.busy = true;
    this.walking = false;
    this.pendingSpot = null;
    this.marker.setVisible(false);

    const overlay = this.add.container(0, 0).setScrollFactor(0).setDepth(3000);
    const dim = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x050b1c, 0.88).setOrigin(0);
    overlay.add(dim);

    const title = this.add
      .text(GAME_WIDTH / 2, 120, 'BRAVO!', {
        fontFamily: FONT_STACK,
        fontSize: '28px',
        color: '#ffd45a',
      })
      .setOrigin(0.5);
    title.setStroke('#2a1204', 5);
    title.setShadow(0, 4, '#b42a1e', 0, false, true);
    overlay.add(title);

    const subtitle = this.add
      .text(GAME_WIDTH / 2, 170, 'SUPER EVA JE PRONASLA SVIH 6 POKLONA!', {
        fontFamily: FONT_STACK,
        fontSize: '9px',
        color: '#eaf3ff',
        align: 'center',
        wordWrap: { width: 306 },
        lineSpacing: 7,
      })
      .setOrigin(0.5, 0);
    overlay.add(subtitle);

    const eva = this.add.sprite(GAME_WIDTH / 2, 390, 'eva', 0).setOrigin(0.5, 1).setScale(4);
    const gifts = [
      this.add.image(120, 388, 'gifts', 1).setScale(2.5),
      this.add.image(240, 388, 'gifts', 0).setScale(2.5),
      this.add.image(GAME_WIDTH / 2, 402, 'gifts', 2).setScale(2.6),
    ];
    overlay.add([eva, ...gifts]);

    this.tweens.add({
      targets: eva,
      y: '-=8',
      duration: 430,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    this.tweens.add({
      targets: gifts,
      y: '-=5',
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    const place = this.add
      .text(GAME_WIDTH / 2, 424, 'SELO FEREZANI JE SPASENO!', {
        fontFamily: FONT_STACK,
        fontSize: '8px',
        color: '#ffe08a',
      })
      .setOrigin(0.5);
    overlay.add(place);

    overlay.add(
      this.makeButton(GAME_WIDTH / 2, 474, 'IGRAJ PONOVO', true, () => {
        this.scene.restart();
      }),
    );
    overlay.add(
      this.makeButton(GAME_WIDTH / 2, 528, 'NASLOVNICA', false, () => {
        this.scene.start('Title');
      }),
    );

    overlay.setAlpha(0);
    this.tweens.add({ targets: overlay, alpha: 1, duration: 240, ease: 'Sine.Out' });
    this.tweens.add({
      targets: title,
      scale: { from: 0.75, to: 1 },
      duration: 360,
      ease: 'Back.Out',
    });
  }

  private showLose(): void {
    if (this.gameOver) {
      return;
    }
    this.gameOver = true;
    this.busy = true;
    this.walking = false;
    this.pendingSpot = null;
    this.marker.setVisible(false);
    this.eva.anims.stop();
    this.eva.setFrame(0);

    const overlay = this.add.container(0, 0).setScrollFactor(0).setDepth(3000);
    const dim = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x050b1c, 0.9).setOrigin(0);
    overlay.add(dim);

    const title = this.add
      .text(GAME_WIDTH / 2, 122, 'VRIJEME JE\nISTEKLO!', {
        fontFamily: FONT_STACK,
        fontSize: '22px',
        color: '#ffb3a7',
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5);
    title.setStroke('#3a0d12', 5);
    title.setShadow(0, 4, '#02040a', 0, true, true);
    overlay.add(title);

    const subtitle = this.add
      .text(GAME_WIDTH / 2, 184, 'GRINCH JE ODNIO POKLONE...', {
        fontFamily: FONT_STACK,
        fontSize: '9px',
        color: '#eaf3ff',
        align: 'center',
        wordWrap: { width: 306 },
        lineSpacing: 7,
      })
      .setOrigin(0.5, 0);
    overlay.add(subtitle);

    const eva = this.add.sprite(100, 392, 'eva', 0).setOrigin(0.5, 1).setScale(4);
    const grinch = this.add
      .sprite(262, 392, 'grinch', 0)
      .setOrigin(0.5, 1)
      .setScale(4)
      .setFlipX(true);
    const gifts = [
      this.add.image(162, 392, 'gifts', 0).setScale(2.2),
      this.add.image(182, 378, 'gifts', 1).setScale(2.4),
      this.add.image(202, 392, 'gifts', 2).setScale(2.2),
    ];
    overlay.add([eva, grinch, ...gifts]);

    this.tweens.add({
      targets: eva,
      y: '+=4',
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    this.tweens.add({
      targets: grinch,
      y: '-=6',
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    this.tweens.add({
      targets: gifts,
      angle: { from: -4, to: 4 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    const found = this.add
      .text(GAME_WIDTH / 2, 424, `PRONASLA SI ${this.foundCount}/${GIFT_TOTAL} POKLONA.`, {
        fontFamily: FONT_STACK,
        fontSize: '8px',
        color: '#ffd45a',
      })
      .setOrigin(0.5);
    overlay.add(found);

    overlay.add(
      this.makeButton(GAME_WIDTH / 2, 474, 'IGRAJ PONOVO', true, () => {
        this.scene.restart();
      }),
    );
    overlay.add(
      this.makeButton(GAME_WIDTH / 2, 528, 'NASLOVNICA', false, () => {
        this.scene.start('Title');
      }),
    );

    overlay.setAlpha(0);
    this.tweens.add({ targets: overlay, alpha: 1, duration: 240, ease: 'Sine.Out' });
    this.tweens.add({
      targets: title,
      scale: { from: 0.8, to: 1 },
      duration: 360,
      ease: 'Back.Out',
    });
  }

  private makeButton(
    x: number,
    y: number,
    label: string,
    primary: boolean,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const width = 204;
    const height = 40;
    const button = this.add.container(x, y);
    const g = this.add.graphics();

    if (primary) {
      g.fillStyle(0x02040a, 0.45);
      g.fillRoundedRect(-width / 2 + 3, -height / 2 + 4, width, height, 9);
      g.fillStyle(0xffd45a, 1);
      g.fillRoundedRect(-width / 2, -height / 2, width, height, 9);
      g.fillStyle(0xffe9a8, 1);
      g.fillRoundedRect(-width / 2 + 5, -height / 2 + 3, width - 10, 5, 2);
    } else {
      g.fillStyle(0x0b1730, 0.92);
      g.fillRoundedRect(-width / 2, -height / 2, width, height, 9);
      g.lineStyle(2, 0xf6cf78, 0.9);
      g.strokeRoundedRect(-width / 2, -height / 2, width, height, 9);
    }
    button.add(g);

    const text = this.add
      .text(0, -1, label, {
        fontFamily: FONT_STACK,
        fontSize: '9px',
        color: primary ? '#171006' : '#ffe08a',
      })
      .setOrigin(0.5);
    button.add(text);

    button.setSize(width, height);
    // The HUD overlay ignores the camera scroll, so the button must too; Container hit
    // areas are in texture space (0..width, 0..height), not centered on the container.
    button.setScrollFactor(0);
    button.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(0, 0, width, height),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    button.on(
      'pointerdown',
      (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        event.stopPropagation();
        onClick();
      },
    );

    return button;
  }
}
