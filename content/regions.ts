// Fictional exchange terms in the parallel timeline. Anchor coordinates use the world board's 1200×720 grid.
export const regions = {
  reykjavik: {
    name: '雷克雅未克',
    role: '训练优先',
    color: '#87dcff',
    x: 523,
    y: 129,
    title: '北海风电机房',
    summary: '集中算力冲刺下一次发布，适合模型训练占比较高的团队。',
    train: 222,
    serve: 62,
    fee: 9,
  },
  singapore: {
    name: '新加坡',
    role: '推理优先',
    color: '#60f3c4',
    x: 966,
    y: 389,
    title: '滨海交换中心',
    summary: '补充在线服务容量，适合低价争夺份额或冲刺连续领先。',
    train: 63,
    serve: 249,
    fee: 9,
  },
  saopaulo: {
    name: '圣保罗',
    role: '均衡负载',
    color: '#d3b4ff',
    x: 435,
    y: 491,
    title: '南部通信园区',
    summary: '训练与推理兼顾，适合本地机房施工期或用电紧张时过渡。',
    train: 146,
    serve: 154,
    fee: 8,
  },
} as const
export type Region = keyof typeof regions
export const regionIds = Object.keys(regions) as Region[]
export const terms = {
  period: 6,
  window: 3,
  spread: 4,
  buffer: 16,
  monthValue: 2,
  upgrades: [
    { month: 0, units: 1, fee: 0 },
    { month: 36, units: 1.38, fee: 2 },
    { month: 60, units: 1.81, fee: 4 },
    { month: 84, units: 2.46, fee: 7 },
  ],
} as const
