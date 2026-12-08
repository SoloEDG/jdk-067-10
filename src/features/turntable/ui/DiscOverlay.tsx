import type { CSSProperties } from 'react';
import type { Gate, Level, World } from '../../../shared/document';
import { localToWorld, samePoint, seamOpen, vectors } from '../../../shared/grid';

const localCells = [
  { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
  { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 },
  { x: -1, y: 1 }, { x: 0, y: 1 }, { x: 1, y: 1 },
] as const;

const sides = [
  { direction: 'up' as const, local: { x: 0, y: -1 }, name: '北' },
  { direction: 'right' as const, local: { x: 1, y: 0 }, name: '东' },
  { direction: 'down' as const, local: { x: 0, y: 1 }, name: '南' },
  { direction: 'left' as const, local: { x: -1, y: 0 }, name: '西' },
];

/** 相对转盘中心的板上格定位（百分比，旋转时随转子一起转） */
function localStyle(level: Level, local: { x: number; y: number }): CSSProperties {
  const span = level.disc.radius * 2 + 1;
  const cell = 100 / span;
  return {
    '--cx': (level.disc.radius + local.x) * cell + '%',
    '--cy': (level.disc.radius + local.y) * cell + '%',
    '--cell': cell + '%',
  } as CSSProperties;
}

/** 环廊侧接缝格定位：换算成相对转盘容器（3×3）的百分比，落在盘外一圈的世界格上 */
function seamStyle(level: Level, direction: (typeof sides)[number]['direction']): CSSProperties {
  const { center, radius } = level.disc;
  const span = radius * 2 + 1;
  const cell = 100 / span;
  const worldX = center.x + vectors[direction].x * (radius + 1);
  const worldY = center.y + vectors[direction].y * (radius + 1);
  const left = (worldX - (center.x - radius)) * cell;
  const top = (worldY - (center.y - radius)) * cell;
  return { '--sx': left + '%', '--sy': top + '%', '--cell': cell + '%' } as CSSProperties;
}

/** 盘上地标（板格）与环廊的实际对应：板格身份固定，世界位置随朝向变化 */
export function plateTelemetry(level: Level, world: World) {
  return (['A', 'B'] as const).map((id: Gate) => {
    const local = {
      x: level.plates[id].x - level.disc.center.x,
      y: level.plates[id].y - level.disc.center.y,
    };
    const position = localToWorld(level, local, world.disc.orientation);
    const facing = seamFacing(level, world, local);
    return { id, position, facing, powered: world.gates[id] };
  });
}

function seamFacing(level: Level, world: World, local: { x: number; y: number }) {
  const open = sides
    .filter(side => samePoint(side.local, local) && seamOpen(level, local, side.direction, world.disc.orientation))
    .map(side => side.name);
  return open.length ? '接缝开向环廊' + open.join('、') : '当前四周无接缝，背靠墙';
}

/** 棋盘内的转盘覆盖层：转子、板格地标、四向接缝、接缝占用提示 */
export function DiscOverlay({ level, world }: { level: Level; world: World }) {
  const { center, radius } = level.disc;
  const discArea = {
    '--x': center.x - radius + 1,
    '--y': center.y - radius + 1,
    '--span': radius * 2 + 1,
  } as CSSProperties;
  const occupied = world.actors.some(actor => actor.crossing !== null);
  const angle = world.disc.orientation * 90;

  return <div className="disc-plate" style={discArea} aria-hidden="true">
    <div
      className={'disc-rotor' + (world.disc.lastRotation ? ' spinning' : '')}
      style={{ transform: `rotate(${angle}deg)` }}
    >
      {localCells.map(local => {
        const plate = (['A', 'B'] as const).find(id =>
          samePoint({
            x: level.plates[id].x - level.disc.center.x,
            y: level.plates[id].y - level.disc.center.y,
          }, local),
        );
        const isEdge = Math.abs(local.x) + Math.abs(local.y) === 1;
        return <span
          key={local.x + ':' + local.y}
          className={'disc-cell' + (isEdge ? ' disc-edge' : '')}
          style={localStyle(level, local)}
        >
          {plate && <i className={'disc-landmark circuit-' + plate}>{plate}</i>}
          {!plate && samePoint(local, { x: 0, y: 0 }) && <i className="disc-hub">中</i>}
          <b className="disc-coord">{local.x},{local.y}</b>
        </span>;
      })}
    </div>
    {sides.map(side => {
      const open = seamOpen(level, side.local, side.direction, world.disc.orientation);
      return <span
        key={side.direction}
        className={'disc-seam ' + side.direction + (open ? ' open' : ' sealed')}
        style={seamStyle(level, side.direction)}
      ><i>{open ? side.name : '×'}</i></span>;
    })}
    {occupied && <span className="disc-lock"><i>接缝占用 · 旋转推迟</i></span>}
  </div>;
}

/** 棋盘下方的板格—环廊对应读出 */
export function DiscReadout({ level, world }: { level: Level; world: World }) {
  return <div className="disc-readout" aria-label="转盘板格与环廊对应">
    <span className="disc-angle">转盘朝向 {world.disc.orientation * 90}°（顺时针累计，仅在四向停稳）</span>
    {world.disc.deferred && <span className="disc-deferred">旋转已排队，等待接缝清空</span>}
    {plateTelemetry(level, world).map(item => <span key={item.id} className="disc-plate-row">
      <em className={'circuit-badge circuit-' + item.id}>{item.id}</em>
      板格 {item.id} → 世界 ({item.position.x},{item.position.y})，{item.facing}
      {item.powered ? '，供电中' : ''}
    </span>)}
  </div>;
}
