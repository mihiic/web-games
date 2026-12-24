import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';

interface Flake {
  sprite: Phaser.GameObjects.Image;
  baseX: number;
  speed: number;
  sway: number;
  swaySpeed: number;
  phase: number;
}

/** Screen-space falling snow that can sit over any scene. */
export class SnowOverlay {
  private readonly flakes: Flake[] = [];
  private elapsed = 0;

  constructor(scene: Phaser.Scene, count: number, depth: number) {
    for (let i = 0; i < count; i++) {
      const sprite = scene.add
        .image(
          Phaser.Math.Between(0, GAME_WIDTH),
          Phaser.Math.Between(0, GAME_HEIGHT),
          'snow-dot',
        )
        .setScrollFactor(0)
        .setDepth(depth)
        .setAlpha(Phaser.Math.FloatBetween(0.35, 0.9))
        .setScale(Phaser.Math.FloatBetween(0.45, 1.25));

      this.flakes.push({
        sprite,
        baseX: sprite.x,
        speed: Phaser.Math.FloatBetween(18, 48),
        sway: Phaser.Math.FloatBetween(4, 14),
        swaySpeed: Phaser.Math.FloatBetween(0.5, 1.4),
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;

    for (const flake of this.flakes) {
      flake.sprite.y += flake.speed * dt;
      if (flake.sprite.y > GAME_HEIGHT + 6) {
        flake.sprite.y = -6;
        flake.baseX = Phaser.Math.Between(0, GAME_WIDTH);
      }
      flake.sprite.x = flake.baseX + Math.sin(this.elapsed * flake.swaySpeed + flake.phase) * flake.sway;
    }
  }
}
