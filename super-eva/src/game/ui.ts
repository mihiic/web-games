import Phaser from 'phaser';

/** A rectangle with chunky two-step pixel corners, as a closed list of points. */
export function notchedRectPoints(
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
): Phaser.Geom.Point[] {
  const s = step;
  const raw: Array<[number, number]> = [
    [x + 2 * s, y],
    [x + w - 2 * s, y],
    [x + w - 2 * s, y + s],
    [x + w - s, y + s],
    [x + w - s, y + 2 * s],
    [x + w, y + 2 * s],
    [x + w, y + h - 2 * s],
    [x + w - s, y + h - 2 * s],
    [x + w - s, y + h - s],
    [x + w - 2 * s, y + h - s],
    [x + w - 2 * s, y + h],
    [x + 2 * s, y + h],
    [x + 2 * s, y + h - s],
    [x + s, y + h - s],
    [x + s, y + h - 2 * s],
    [x, y + h - 2 * s],
    [x, y + 2 * s],
    [x + s, y + 2 * s],
    [x + s, y + s],
    [x + 2 * s, y + s],
  ];
  return raw.map(([px, py]) => new Phaser.Geom.Point(px, py));
}

/** Dark arched/notched pill for hints and prompts. */
export function drawPromptPill(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  fill = 0x050b1c,
  alpha = 0.72,
): void {
  graphics.fillStyle(fill, alpha);
  graphics.fillRoundedRect(x - width / 2, y - height / 2, width, height, 8);
}
