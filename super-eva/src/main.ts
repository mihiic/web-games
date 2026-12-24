import "@fontsource/luckiest-guy/latin-400.css";
import "@fontsource/luckiest-guy/latin-ext-400.css";
import "@fontsource-variable/fredoka/wght.css";
import "./style.css";

import { loadGameTextures } from "./assets";
import { AudioManager } from "./audio";
import { Game, type GameResult } from "./game";
import { setupTitleScreen } from "./title-screen";

const host = document.querySelector<HTMLElement>("#game");
const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
const titleScreen = document.querySelector<HTMLElement>("#title-screen");
const playButton = document.querySelector<HTMLButtonElement>("#play-button");
const snowLayer = document.querySelector<HTMLElement>("#title-snow");
const muteButton = document.querySelector<HTMLButtonElement>("#mute-button");
const musicButton = document.querySelector<HTMLButtonElement>("#music-button");

const gameOverScreen = document.querySelector<HTMLElement>("#game-over");
const finalScore = document.querySelector<HTMLElement>("#game-over-score");
const bestScore = document.querySelector<HTMLElement>("#game-over-best");
const playAgainButton =
  document.querySelector<HTMLButtonElement>("#play-again-button");

if (
  !host ||
  !canvas ||
  !titleScreen ||
  !playButton ||
  !snowLayer ||
  !muteButton ||
  !musicButton ||
  !gameOverScreen ||
  !finalScore ||
  !bestScore ||
  !playAgainButton
) {
  throw new Error("Montažne točke igre nisu pronađene u index.html.");
}

const dom = {
  host,
  canvas,
  titleScreen,
  playButton,
  snowLayer,
  muteButton,
  musicButton,
  gameOverScreen,
  finalScore,
  bestScore,
  playAgainButton,
};

async function loadFonts(): Promise<void> {
  const sample = "Božićna pustolovina Bravo, Eva!";
  await Promise.all([
    document.fonts.load('400 32px "Luckiest Guy"', sample),
    document.fonts.load('600 16px "Fredoka Variable"', sample),
    document.fonts.load('700 16px "Fredoka Variable"', sample),
  ]);
  await document.fonts.ready;
}

function showGameOver(result: GameResult): void {
  dom.finalScore.textContent = String(result.score);
  dom.bestScore.textContent = result.isNewBest
    ? `Novi rekord: ${result.best}`
    : `Najbolji rezultat: ${result.best}`;
  dom.gameOverScreen.hidden = false;
  dom.playAgainButton.focus({ preventScroll: true });
}

async function boot(): Promise<void> {
  const [textures] = await Promise.all([loadGameTextures(), loadFonts()]);
  const audio = new AudioManager();

  const game = new Game(dom.host, dom.canvas, textures, audio, {
    onGameOver: showGameOver,
  });

  const updateMuteButton = (): void => {
    const muted = audio.muted;
    dom.muteButton.classList.toggle("is-muted", muted);
    dom.muteButton.setAttribute(
      "aria-label",
      muted ? "Uključi zvuk" : "Utišaj zvuk",
    );
    dom.muteButton.title = muted ? "Uključi zvuk" : "Utišaj zvuk";
  };

  const updateMusicButton = (): void => {
    const musicMuted = audio.musicMuted;
    dom.musicButton.classList.toggle("is-muted", musicMuted);
    dom.musicButton.setAttribute(
      "aria-label",
      musicMuted ? "Uključi glazbu" : "Isključi glazbu",
    );
    dom.musicButton.title = musicMuted ? "Uključi glazbu" : "Isključi glazbu";
  };

  updateMuteButton();
  updateMusicButton();

  dom.muteButton.addEventListener("click", () => {
    audio.unlock();
    const nextMuted = !audio.muted;
    audio.setMuted(nextMuted);
    updateMuteButton();
    if (!nextMuted) {
      audio.playClick();
    }
  });

  dom.musicButton.addEventListener("click", () => {
    audio.unlock();
    const nextMusicMuted = !audio.musicMuted;
    audio.setMusicMuted(nextMusicMuted);
    updateMusicButton();
    audio.playClick();
  });

  const startGame = (): void => {
    dom.muteButton.hidden = false;
    dom.musicButton.hidden = false;
    game.start();
  };

  setupTitleScreen({
    root: dom.titleScreen,
    playButton: dom.playButton,
    snowLayer: dom.snowLayer,
    // Called synchronously inside the click, so iOS can ask for tilt permission.
    onPlay: startGame,
  });

  dom.playAgainButton.addEventListener("click", () => {
    dom.gameOverScreen.hidden = true;
    startGame();
  });

  if (new URLSearchParams(window.location.search).has("debug")) {
    (
      window as Window & {
        __superEvaGame?: Game;
        __superEvaAudio?: AudioManager;
      }
    ).__superEvaGame = game;
    (
      window as Window & {
        __superEvaGame?: Game;
        __superEvaAudio?: AudioManager;
      }
    ).__superEvaAudio = audio;
  }
}

void boot().catch((error: unknown) => {
  console.error("Pokretanje igre Super Eva – Božićna pustolovina nije uspjelo:", error);
});
