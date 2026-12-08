import type { Direction, Level, Point, Quadrant, Rotation } from './document';

export const vectors: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function samePoint(a: Point, b: Point) {
  return a.x === b.x && a.y === b.y;
}

export function addDirection(point: Point, direction: Direction): Point {
  const vector = vectors[direction];
  return { x: point.x + vector.x, y: point.y + vector.y };
}

export function withinReach(a: Point, b: Point) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= 1;
}

export function inDisc(level: Level, point: Point): boolean {
  const { center, radius } = level.disc;
  return Math.abs(point.x - center.x) <= radius && Math.abs(point.y - center.y) <= radius;
}

export function toLocal(level: Level, point: Point): Point {
  return { x: point.x - level.disc.center.x, y: point.y - level.disc.center.y };
}

export function toWorld(level: Level, local: Point): Point {
  return { x: level.disc.center.x + local.x, y: level.disc.center.y + local.y };
}

/** 局域坐标按当前朝向转成世界坐标：盘转顺时针时，板格被带到顺时针位置 */
export function localToWorld(level: Level, local: Point, orientation: Quadrant): Point {
  let x = local.x;
  let y = local.y;
  for (let i = 0; i < orientation; i++) {
    [x, y] = [-y, x];
  }
  return toWorld(level, { x, y });
}

export function worldToLocal(level: Level, point: Point, orientation: Quadrant): Point {
  const local = toLocal(level, point);
  let x = local.x;
  let y = local.y;
  for (let i = 0; i < orientation; i++) {
    [x, y] = [y, -x];
  }
  return { x, y };
}

/** 把某个世界位移按旋转次数旋转（rot 为 1 时等价于顺时针九十度） */
export function rotateVector(point: Point, rot: Rotation): Point {
  let x = point.x;
  let y = point.y;
  const steps = ((rot % 4) + 4) % 4;
  for (let i = 0; i < steps; i++) {
    [x, y] = [-y, x];
  }
  return { x, y };
}

export function addQuadrant(orientation: Quadrant, rot: Rotation): Quadrant {
  return (((orientation + rot) % 4) + 4) % 4 as Quadrant;
}

/** 一步是否跨越盘与环廊的接缝 */
export function crossesSeam(level: Level, from: Point, to: Point): boolean {
  return inDisc(level, from) !== inDisc(level, to);
}

/** 接缝当前是否有人占用（跨缝步已开始但尚未走完） */
export function seamOccupied(
  level: Level,
  actors: readonly { crossing: { from: Point; to: Point } | null }[],
): boolean {
  return actors.some(actor => {
    if (!actor.crossing) return false;
    const { from, to } = actor.crossing;
    return crossesSeam(level, from, to);
  });
}

/** 盘内板格沿某朝向正对的接缝是否打开（对应世界格是地板而非墙） */
export function seamOpen(level: Level, local: Point, direction: Direction, orientation: Quadrant): boolean {
  const here = localToWorld(level, local, orientation);
  const next = addDirection(here, direction);
  return level.map[next.y]?.[next.x] === '.';
}
