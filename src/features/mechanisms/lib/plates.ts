import type { Gate, Level, World } from '../../../shared/document';
import { inDisc, samePoint, toLocal } from '../../../shared/grid';

/**
 * 踏板装在转盘板格上：以相对转盘中心的局域坐标标识板格身份，
 * 旋转后按当前朝向换算成世界坐标再比对角色位置。环廊踏板则保持固定坐标。
 */
export function gatePower(level: Level, world: World): Record<Gate, boolean> {
  const orientation = world.disc.orientation;
  const plateAt = (id: Gate) => {
    const fixed = level.plates[id];
    if (!inDisc(level, fixed)) return fixed;
    const local = toLocal(level, fixed);
    const { x, y } = local;
    let lx = x;
    let ly = y;
    for (let i = 0; i < orientation; i++) {
      [lx, ly] = [-ly, lx];
    }
    return { x: level.disc.center.x + lx, y: level.disc.center.y + ly };
  };
  return {
    A: world.actors.some(actor => samePoint(actor.position, plateAt('A'))),
    B: world.actors.some(actor => samePoint(actor.position, plateAt('B'))),
  };
}
