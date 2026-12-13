// All units, delivery dates, prices and relative speeds are campaign parameters.
export const blockSize = 128
export const chips = {
  v100: {
    tier: 0,
    name: 'V100',
    role: '入门通用',
    cost: 20,
    months: 1,
    train: 1,
    serve: 1,
    kw: 54,
    bill: 0.6,
    month: 0,
    early: '',
    tint: '#5ef5c2',
  },
  a100: {
    tier: 1,
    name: 'A100',
    role: '均衡升级',
    cost: 29,
    months: 2,
    train: 1.65,
    serve: 1.46,
    kw: 67,
    bill: 0.76,
    month: 36,
    early: 'bf16',
    tint: '#70c8ff',
  },
  h100: {
    tier: 2,
    name: 'H100',
    role: '大规模训练',
    cost: 42,
    months: 3,
    train: 2.83,
    serve: 1.87,
    kw: 96,
    bill: 1.12,
    month: 60,
    early: 'fp8',
    tint: '#c4a5ff',
  },
  mi300x: {
    tier: 2,
    name: 'MI300X',
    role: '高吞吐推理',
    cost: 35,
    months: 2,
    train: 1.83,
    serve: 2.82,
    kw: 84,
    bill: 0.98,
    month: 72,
    early: 'int4',
    tint: '#ff9495',
  },
  b200: {
    tier: 3,
    name: 'B200',
    role: '旗舰集群',
    cost: 55,
    months: 4,
    train: 3.98,
    serve: 3.42,
    kw: 129,
    bill: 1.38,
    month: 84,
    early: 'cluster',
    tint: '#ffcf64',
  },
} as const
export type Chip = keyof typeof chips
export const chipIds = Object.keys(chips) as Chip[]

export const modes = [
  { name: '节能', throughput: 0.9, power: 0.68, bill: 0.74 },
  { name: '平衡', throughput: 1, power: 1, bill: 1 },
  { name: '加速', throughput: 1.15, power: 1.46, bill: 1.42 },
] as const
export const upgrades = {
  power: { name: '扩建变电站', base: 246, increment: 198, cost: 10, months: 2 },
  cooling: { name: '升级冷却塔', base: 222, increment: 171, cost: 9, months: 2 },
} as const
export type Upgrade = keyof typeof upgrades
export const maxLevel = 6
export const rental = { cost: 6, months: 3, train: 144, serve: 172, need: 'cloud' }
