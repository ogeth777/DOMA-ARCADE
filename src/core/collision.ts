export type Rect = { x: number; y: number; width: number; height: number };

/** Axis-aligned rectangle collision with optional forgiving hitbox inset. */
export function intersects(a: Rect, b: Rect, insetRatio = 0.12): boolean {
  const ratio = Math.max(0, Math.min(0.45, insetRatio));
  const ax = a.x + a.width * ratio;
  const ay = a.y + a.height * ratio;
  const aw = a.width * (1 - ratio * 2);
  const ah = a.height * (1 - ratio * 2);
  const bx = b.x + b.width * ratio;
  const by = b.y + b.height * ratio;
  const bw = b.width * (1 - ratio * 2);
  const bh = b.height * (1 - ratio * 2);

  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}
