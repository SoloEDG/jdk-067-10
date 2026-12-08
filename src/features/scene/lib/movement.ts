import type { Gate, Level, Outcome, Point } from '../../../shared/document';
import { samePoint } from '../../../shared/grid';

/** 地图中 '.' 为环廊地板，' ' 为转盘板格地板；二者皆可行走 */
const floorTiles = new Set(['.', ' ']);

export function obstruction(
  level: Level,
  gates: Record<Gate, boolean>,
  target: Point,
): Outcome | undefined {
  if (!floorTiles.has(level.map[target.y]?.[target.x] ?? '#')) return { kind: 'wall' };
  for (const gate of ['A', 'B'] as const) {
    if (samePoint(level.gates[gate], target) && !gates[gate]) {
      return { kind: 'gate', gate };
    }
  }
}
