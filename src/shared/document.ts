export type Point = Readonly<{ x: number; y: number }>;
export type Direction = 'up' | 'down' | 'left' | 'right';
export type Gate = 'A' | 'B';
/** 顺时针 +1，逆时针 -1，不转 0 */
export type Rotation = -1 | 0 | 1;
/** 转盘只在四个朝向停稳，orientation 为累计顺时针九十度次数 */
export type Quadrant = 0 | 1 | 2 | 3;
export type Action = 'wait' | 'interact' | 'rotate-cw' | 'rotate-ccw' | Direction;

/** 跨缝步：已开始但尚未走完，占用接缝两拍 */
export type Crossing = Readonly<{
  from: Point;
  to: Point;
  action: Direction;
}>;

export type Actor = Readonly<{ id: number; position: Point; crossing: Crossing | null }>;
export type Beacon = { holder: number } | { position: Point };
export type Handoff = Readonly<{ from: number; to: number; tick: number }>;

export type Level = Readonly<{
  name: string;
  map: readonly string[];
  spawn: Point;
  beacon: Point;
  exit: Point;
  gates: Record<Gate, Point>;
  plates: Record<Gate, Point>;
  disc: Readonly<{ center: Point; radius: number }>;
}>;

export type DiscState = Readonly<{
  orientation: Quadrant;
  /** 本拍已请求、待结算的旋转（接缝被占用时保留并推迟） */
  queue: Rotation;
  /** 上一拍实际完成的旋转，供地图标识 */
  lastRotation: Rotation | null;
  /** 上一拍旋转是否因接缝占用而推迟 */
  deferred: boolean;
}>;

export type Outcome =
  | { kind: 'wait' | 'move' | 'wall' | 'pick' | 'drop' | 'miss' | 'cross' | 'rot-denied' }
  | { kind: 'gate'; gate: Gate }
  | { kind: 'take'; from: number }
  | { kind: 'rotate'; rot: Rotation };

export type Frame = Readonly<{
  action: Action;
  position: Point;
  outcome: Outcome;
  /** 该拍结束时转盘实际完成的旋转（0 表示未转） */
  rot: Rotation;
}>;

export type Tape = Readonly<{ id: number; frames: readonly Frame[] }>;
export type World = Readonly<{
  tick: number;
  actors: readonly Actor[];
  beacon: Beacon;
  gates: Record<Gate, boolean>;
  handoffs: readonly Handoff[];
  won: boolean;
  disc: DiscState;
}>;
