import type {
  Actor, Action, DiscState, Frame, Level, Rotation, World,
} from '../../../shared/document';
import {
  addDirection, addQuadrant, crossesSeam, inDisc, rotateVector,
  toLocal,
} from '../../../shared/grid';
import { gatePower, interactWithBeacon } from '../../mechanisms';
import { obstruction } from '../../scene';

export function initialDisc(): DiscState {
  return { orientation: 0, queue: 0, lastRotation: null, deferred: false };
}

/**
 * 单个角色一拍的动作。
 * 盘内行走与盘外行走各占一拍；跨越接缝占两拍：第一拍停在接缝侧格并占用接缝，
 * 第二拍（无视当拍输入）走完剩余一步。
 */
export function stepActor(
  level: Level,
  world: World,
  actor: Actor,
  action: Action,
): { world: World; frame: Frame } {
  const base: Omit<Frame, 'outcome'> = { action, position: actor.position, rot: 0 };

  if (actor.crossing) {
    const crossing = actor.crossing;
    const actors = replaceActor(world.actors, actor.id, { position: crossing.to, crossing: null });
    const frame: Frame = {
      action: crossing.action, position: crossing.to, outcome: { kind: 'cross' }, rot: 0,
    };
    // 跨缝第二拍输入被移动占用，若同时请求旋转则保留请求；本拍起始接缝仍占用，resolveDisc 会再推迟一拍
    const disc: DiscState | null =
      action === 'rotate-cw' ? { ...world.disc, queue: 1 }
      : action === 'rotate-ccw' ? { ...world.disc, queue: -1 }
      : null;
    const nextWorld = disc ? { ...withActors(level, world, actors), disc } : withActors(level, world, actors);
    return { world: nextWorld, frame };
  }

  if (action === 'wait') {
    return { world, frame: { ...base, outcome: { kind: 'wait' } } };
  }
  if (action === 'interact') {
    const result = interactWithBeacon(world, actor);
    return { world: result.world, frame: { ...base, outcome: result.outcome } };
  }
  if (action === 'rotate-cw' || action === 'rotate-ccw') {
    const rot: Rotation = action === 'rotate-cw' ? 1 : -1;
    if (!inDisc(level, actor.position)) {
      return { world, frame: { ...base, outcome: { kind: 'rot-denied' } } };
    }
    // 请求先排队；若拍起始接缝被占用，resolveDisc 会保留请求并推迟到下一拍
    const disc: DiscState = { ...world.disc, queue: rot };
    return {
      world: { ...world, disc },
      frame: { ...base, action, outcome: { kind: 'rotate', rot } },
    };
  }

  const target = addDirection(actor.position, action);
  const blocked = obstruction(level, world.gates, target);
  if (blocked) {
    return { world, frame: { ...base, action, outcome: blocked } };
  }

  if (crossesSeam(level, actor.position, target)) {
    // 跨缝第一拍：人仍在接缝侧格，接缝进入占用状态
    const actors = replaceActor(world.actors, actor.id, {
      position: actor.position,
      crossing: { from: actor.position, to: target, action },
    });
    return {
      world: withActors(level, world, actors),
      frame: { ...base, action, position: actor.position, outcome: { kind: 'cross' } },
    };
  }

  const actors = replaceActor(world.actors, actor.id, { position: target, crossing: null });
  return {
    world: withActors(level, world, actors),
    frame: { ...base, action, position: target, outcome: { kind: 'move' } },
  };
}

/**
 * 所有角色动作结算后处理转盘。
 * seamBlockedAtStart 记录本拍开始时接缝是否被未走完的跨缝步占用；
 * 只要本拍开始时占用，旋转就推迟到接缝无人占用的下一拍。
 * 停稳后角色与掉落的信标随各自板格移动，闸门供电按旋转后的真实位置重算。
 */
export function resolveDisc(
  level: Level,
  world: World,
  seamBlockedAtStart: boolean,
): { world: World; rot: Rotation; deferred: boolean } {
  const requested = world.disc.queue;
  if (requested === 0) {
    const disc: DiscState = { ...world.disc, lastRotation: null, deferred: false };
    return { world: { ...world, disc }, rot: 0, deferred: false };
  }
  if (seamBlockedAtStart) {
    const disc: DiscState = { ...world.disc, queue: requested, deferred: true, lastRotation: null };
    return { world: { ...world, disc }, rot: 0, deferred: true };
  }

  const orientation = addQuadrant(world.disc.orientation, requested);
  const actors = world.actors.map(actor =>
    inDisc(level, actor.position)
      ? { ...actor, position: rotateAroundDisc(level, actor.position, requested) }
      : actor,
  );
  let beacon = world.beacon;
  if ('position' in beacon && inDisc(level, beacon.position)) {
    beacon = { position: rotateAroundDisc(level, beacon.position, requested) };
  }
  const disc: DiscState = { orientation, queue: 0, lastRotation: requested, deferred: false };
  const rotated: World = { ...world, actors, beacon, disc, gates: { A: false, B: false } };
  const next: World = { ...rotated, gates: gatePower(level, rotated) };
  return { world: next, rot: requested, deferred: false };
}

function rotateAroundDisc(level: Level, point: { x: number; y: number }, rot: Rotation) {
  const offset = rotateVector(toLocal(level, point), rot);
  return { x: level.disc.center.x + offset.x, y: level.disc.center.y + offset.y };
}

function replaceActor(actors: readonly Actor[], id: number, patch: Partial<Actor>): readonly Actor[] {
  return actors.map(other => (other.id === id ? { ...other, ...patch } : other));
}

function withActors(level: Level, world: World, actors: readonly Actor[]): World {
  const moved: World = { ...world, actors };
  return { ...moved, gates: gatePower(level, moved) };
}
