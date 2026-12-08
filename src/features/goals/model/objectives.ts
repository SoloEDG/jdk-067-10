import type { World } from '../../../shared/document';

export function relayProgress(world: World) {
  let last = 1;
  for (const handoff of world.handoffs) {
    if (handoff.from === last && handoff.to === last + 1) last++;
  }
  return last - 1;
}

const roundHints = [
  '先到北侧信标旁互动拾取，再从西接缝跨上转盘（跨缝占两拍）。站上板格后用 Q/E 转九十度，停在踏板 A 上给闸门 A 供电。',
  '等分身 1 拾取信标，在它身旁互动接过信标。利用转盘把踏板送到对应接缝，记得跨缝未走完时旋转会推迟。',
  '在分身 2 身边接过信标，沿旋转后的真实路线穿过双门与东接缝，携带信标抵达出口。',
];

export function hintForRound(round: number) {
  return roundHints[round - 1];
}
