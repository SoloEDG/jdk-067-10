import type { Gate, World } from '../../../shared/document';

export function gateTelemetry(world: World) {
  return (['A', 'B'] as const).map((id: Gate) => ({
    id,
    open: world.gates[id],
    label: world.gates[id] ? '已开启' : '已关闭',
  }));
}

export function beaconTelemetry(world: World, active: number) {
  if ('position' in world.beacon) return '位于地面';
  return world.beacon.holder === active ? '当前角色持有' : `分身 ${world.beacon.holder} 持有`;
}

export function discTelemetry(world: World) {
  const seamBusy = world.actors.some(actor => actor.crossing !== null);
  return [
    {
      label: '转盘朝向', value: world.disc.orientation * 90 + '°', powered: true, alert: false,
      testid: 'disc-orientation',
    },
    {
      label: '接缝状态',
      value: seamBusy ? '有人跨缝，旋转推迟' : '无人占用，可转动',
      powered: !seamBusy, alert: seamBusy, testid: 'disc-seam',
    },
    {
      label: '旋转请求',
      value: world.disc.queue === 0 ? '空闲' : `已排队${world.disc.queue > 0 ? '顺时针' : '逆时针'}`,
      powered: world.disc.queue === 0, alert: world.disc.deferred, testid: 'disc-queue',
    },
  ];
}
