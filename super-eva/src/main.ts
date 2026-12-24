import Phaser from 'phaser';
import { loadGameFonts } from './fonts';
import { GAME_HEIGHT, GAME_WIDTH } from './game/constants';
import { BootScene } from './scenes/BootScene';
import { StoryScene } from './scenes/StoryScene';
import { TitleScene } from './scenes/TitleScene';
import { VillageScene } from './scenes/VillageScene';
import './style.css';

await loadGameFonts();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'stage',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#0a1733',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, TitleScene, StoryScene, VillageScene],
};

const game = new Phaser.Game(config);

if (import.meta.env.DEV) {
  (window as unknown as { __game?: Phaser.Game }).__game = game;
}
