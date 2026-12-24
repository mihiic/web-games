const SNOWFLAKE_COUNT = 24;
const EXIT_FALLBACK_MS = 700;

interface TitleScreenOptions {
  root: HTMLElement;
  playButton: HTMLButtonElement;
  snowLayer: HTMLElement;
  /**
   * Called synchronously when Play is pressed, while the browser still treats
   * it as a user gesture (needed to request motion permission on iOS).
   */
  onPlay?: () => void;
}

/** Small deterministic PRNG so the snow looks the same on every load. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function addSnowflakes(layer: HTMLElement): void {
  const random = seededRandom(20261224);
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < SNOWFLAKE_COUNT; i++) {
    const flake = document.createElement("span");
    const size = 0.55 + random() * 1.15; // cqw
    const duration = 10 + random() * 10; // seconds
    const drift = (random() - 0.5) * 14; // cqw
    const spin = (random() - 0.5) * 480; // degrees

    flake.className = "snowflake";
    flake.style.setProperty("--x", `${(random() * 100).toFixed(2)}%`);
    flake.style.setProperty("--size", `${size.toFixed(2)}cqw`);
    flake.style.setProperty("--duration", `${duration.toFixed(2)}s`);
    flake.style.setProperty("--delay", `${(-random() * duration).toFixed(2)}s`);
    flake.style.setProperty("--drift", `${drift.toFixed(2)}cqw`);
    flake.style.setProperty("--spin", `${spin.toFixed(0)}deg`);
    flake.style.setProperty("--opacity", (0.4 + random() * 0.5).toFixed(2));
    flake.style.setProperty(
      "--blur",
      `${(random() < 0.35 ? random() * 0.12 : 0).toFixed(2)}cqw`,
    );

    fragment.appendChild(flake);
  }

  layer.appendChild(fragment);
}

export function setupTitleScreen({
  root,
  playButton,
  snowLayer,
  onPlay,
}: TitleScreenOptions): void {
  addSnowflakes(snowLayer);

  let dismissed = false;

  const dismiss = (): void => {
    if (dismissed) return;
    dismissed = true;

    playButton.disabled = true;
    root.classList.add("is-leaving");
    onPlay?.();

    let removed = false;
    let fallbackId = 0;

    const finish = (): void => {
      if (removed) return;
      removed = true;

      window.clearTimeout(fallbackId);
      root.remove();
    };

    const onTransitionEnd = (event: TransitionEvent): void => {
      if (event.target === root && event.propertyName === "opacity") {
        root.removeEventListener("transitionend", onTransitionEnd);
        finish();
      }
    };

    root.addEventListener("transitionend", onTransitionEnd);
    fallbackId = window.setTimeout(() => {
      root.removeEventListener("transitionend", onTransitionEnd);
      finish();
    }, EXIT_FALLBACK_MS);
  };

  playButton.addEventListener("click", dismiss);
}
