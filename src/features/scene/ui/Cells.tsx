import type { Level, Point } from '../../../shared/document';
import { inDisc, samePoint } from '../../../shared/grid';

export function Cells({ level, interactive, onTile }: {
  level: Level;
  interactive: boolean;
  onTile: (position: Point) => void;
}) {
  const landmarks = [
    ['起点', level.spawn],
    ['信标点', level.beacon],
    ['出口', level.exit],
  ] as const;
  return level.map.flatMap((row, y) => [...row].map((tile, x) => {
    const point = { x, y };
    const id = x + ':' + y;
    const label = landmarks.find(([, position]) => samePoint(position, point))?.[0];
    if (tile === '#') return <span className="cell wall" key={id} aria-hidden="true" />;
    const onDisc = inDisc(level, point);
    const isCorridor = y === level.disc.center.y;
    return <button type="button" key={id}
      className={'cell floor' + (onDisc ? ' disc-floor' : isCorridor ? ' corridor' : ' ring-walk')}
      disabled={!interactive}
      tabIndex={label ? undefined : -1} aria-label={label ? `前往${label}` : `前往 ${x},${y}`}
      data-tile={id} onClick={() => onTile(point)} />;
  }));
}
