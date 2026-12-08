import type { Action, Frame, Tape, World } from '../shared/document';
import { recordedAction, firstDivergence, type Divergence } from '../features/echoes';
import { reachedExit } from '../features/goals';
import { initialDisc, resolveDisc, stepActor } from '../features/turntable';
import { station } from '../features/scene';
import { seamOccupied } from '../shared/grid';

export type Turn = Readonly<{
  world: World;
  recorded: readonly Frame[];
  divergences: readonly Divergence[];
}>;

export function initialTurn(active: number): Turn {
  const actors = Array.from({ length: active }, (_, index) => ({
    id: index + 1, position: station.spawn, crossing: null,
  }));
  return {
    world: {
      tick: 0, actors, beacon: { position: station.beacon },
      gates: { A: false, B: false }, handoffs: [], won: false,
      disc: initialDisc(),
    },
    recorded: [],
    divergences: [],
  };
}

export function advanceTurn(previous: Turn, past: readonly Tape[], action: Action, reference?: Tape): Turn {
  let world: World = { ...previous.world, tick: previous.world.tick + 1 };
  // 拍起始快照：接缝若已被跨缝步占用，本拍任何旋转都推迟
  const seamBlockedAtStart = seamOccupied(station, previous.world.actors);
  const divergences = [...previous.divergences];
  const recordedFrames: Frame[] = [];
  const tickResults: { actorId: number; baseline: Tape | undefined; frame: Frame }[] = [];
  for (const actor of world.actors) {
    const tape = past[actor.id - 1];
    const chosen = tape ? recordedAction(tape, world.tick - 1) : action;
    const result = stepActor(station, world, actor, chosen);
    world = result.world;
    if (!tape) recordedFrames.push(result.frame);
    tickResults.push({ actorId: actor.id, baseline: tape ?? reference, frame: result.frame });
  }

  // 所有角色动作落定后再结算转盘：拍起始接缝占用则旋转推迟
  const discResult = resolveDisc(station, world, seamBlockedAtStart);
  world = discResult.world;
  const positionById = new Map(world.actors.map(actor => [actor.id, actor.position]));

  // 帧按旋转后的真实落点与朝向重写，使撞墙、信标落错格都能定位到动作发生拍
  const settle = (frame: Frame, actorId: number): Frame => ({
    ...frame,
    position: positionById.get(actorId) ?? frame.position,
    rot: discResult.rot,
  });

  for (const entry of tickResults) {
    if (!entry.baseline || divergences.some(diff => diff.actor === entry.actorId)) continue;
    const difference = firstDivergence(entry.baseline, world.tick, settle(entry.frame, entry.actorId));
    if (difference) divergences.push(difference);
  }

  let recorded = previous.recorded;
  if (recordedFrames.length) {
    const liveActorId = world.actors.length;
    recorded = [...recorded, ...recordedFrames.map(frame => settle(frame, liveActorId))];
  }

  const live = world.actors.length;
  world = { ...world, won: world.won || reachedExit(station, world, live) };
  return { world, recorded, divergences };
}

export function runActions(past: readonly Tape[], actions: readonly Action[], reference?: Tape): Turn[] {
  const turns = [initialTurn(past.length + 1)];
  for (const action of actions) {
    turns.push(advanceTurn(turns[turns.length - 1], past, action, reference));
  }
  return turns;
}
