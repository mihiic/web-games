import fontUrl from './assets/fonts/press-start-2p.ttf?url';

export const GAME_FONT_FAMILY = 'Press Start 2P';

/** Loads the bundled all-caps pixel font used for all game text. */
export async function loadGameFonts(): Promise<void> {
  try {
    const face = new FontFace(GAME_FONT_FAMILY, `url(${fontUrl}) format("truetype")`, {
      weight: '400',
      style: 'normal',
    });
    await face.load();
    document.fonts.add(face);
  } catch (error) {
    console.warn('Game font failed to load, using fallback font.', error);
  }
}
