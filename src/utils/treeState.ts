export type OrnamentType = 'red' | 'gold' | 'blue' | 'candy' | 'star' | 'bell';

export interface TreeOrnament {
  id: string;
  gx: number; // Pixel grid X (0..63)
  gy: number; // Pixel grid Y (0..79)
  type: OrnamentType;
}

export const TREE_GRID_W = 64;
export const TREE_GRID_H = 80;

/**
 * Checks whether a pixel grid coordinate (gx, gy) lies within the evergreen foliage canopy
 * so ornaments always hang naturally on the tree branches rather than floating in the sky.
 */
export function isInsideTreeCanopy(gx: number, gy: number): boolean {
  if (gy < 12 || gy > 63) return false;

  // Three stepped pine tiers forming a classic pixel Christmas tree silhouette
  if (gy >= 12 && gy <= 27) {
    const progress = (gy - 12) / 15;
    const halfWidth = 2 + progress * 11;
    return Math.abs(gx - 32) <= halfWidth;
  }
  if (gy > 27 && gy <= 45) {
    const progress = (gy - 27) / 18;
    const halfWidth = 7 + progress * 13;
    return Math.abs(gx - 32) <= halfWidth;
  }
  const progress = (gy - 45) / 18;
  const halfWidth = 11 + progress * 15;
  return Math.abs(gx - 32) <= halfWidth;
}

/**
 * Adds an ornament at (gx, gy) if inside canopy, or removes an existing ornament if clicked nearby.
 */
export function toggleOrnamentAt(
  ornaments: TreeOrnament[],
  gx: number,
  gy: number,
  type: OrnamentType
): { ornaments: TreeOrnament[]; action: 'added' | 'removed' | 'outside' } {
  const rx = Math.round(gx);
  const ry = Math.round(gy);

  const existingIndex = ornaments.findIndex(
    (o) => Math.abs(o.gx - rx) <= 3 && Math.abs(o.gy - ry) <= 3
  );
  if (existingIndex !== -1) {
    const next = ornaments.slice();
    next.splice(existingIndex, 1);
    return { ornaments: next, action: 'removed' };
  }

  if (!isInsideTreeCanopy(rx, ry)) {
    return { ornaments, action: 'outside' };
  }

  const next: TreeOrnament[] = [
    ...ornaments,
    {
      id: `orn-${rx}-${ry}-${Date.now()}`,
      gx: rx,
      gy: ry,
      type,
    },
  ];
  return { ornaments: next, action: 'added' };
}

export const VALID_ORNAMENT_TYPES: ReadonlySet<OrnamentType> = new Set([
  'red',
  'gold',
  'blue',
  'candy',
  'star',
  'bell',
]);
export const MAX_STORED_ORNAMENTS = 80;

export function sanitizeStoredOrnaments(parsed: unknown): TreeOrnament[] {
  if (!Array.isArray(parsed)) return [];
  const safe: TreeOrnament[] = [];
  for (const item of parsed) {
    if (safe.length >= MAX_STORED_ORNAMENTS) break;
    if (typeof item !== 'object' || item === null) continue;
    const rec = item as Record<string, unknown>;
    if (
      typeof rec.gx !== 'number' ||
      typeof rec.gy !== 'number' ||
      !Number.isFinite(rec.gx) ||
      !Number.isFinite(rec.gy) ||
      typeof rec.type !== 'string' ||
      !VALID_ORNAMENT_TYPES.has(rec.type as OrnamentType)
    ) {
      continue;
    }
    const gx = Math.round(rec.gx);
    const gy = Math.round(rec.gy);
    if (!isInsideTreeCanopy(gx, gy)) continue;
    safe.push({
      id: typeof rec.id === 'string' ? rec.id.slice(0, 64) : `orn-${gx}-${gy}`,
      gx,
      gy,
      type: rec.type as OrnamentType,
    });
  }
  return safe;
}

export function createAutoDecoratedOrnaments(): TreeOrnament[] {
  const spots: Array<[number, number, OrnamentType]> = [
    [32, 16, 'star'],
    [29, 22, 'red'],
    [35, 24, 'gold'],
    [26, 31, 'blue'],
    [32, 33, 'candy'],
    [38, 32, 'red'],
    [24, 39, 'gold'],
    [30, 41, 'bell'],
    [36, 40, 'blue'],
    [41, 43, 'candy'],
    [21, 50, 'red'],
    [27, 52, 'gold'],
    [33, 49, 'star'],
    [39, 53, 'bell'],
    [44, 51, 'blue'],
    [19, 59, 'candy'],
    [26, 60, 'blue'],
    [32, 58, 'red'],
    [38, 61, 'gold'],
    [45, 59, 'red'],
  ];

  return spots.map(([gx, gy, type], idx) => ({
    id: `auto-${idx}`,
    gx,
    gy,
    type,
  }));
}
