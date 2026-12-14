export const phases = ['架构', '数据', '预训练', '后训练', '发布'] as const
export const metrics = ['推理', '编程', '可靠性', '效率', '易用性'] as const
export const corpora = [
  { title: '公共语料', cost: 0, boost: 0, stability: 0, note: '不占预算。能力与稳定性取决于现场表现。' },
  {
    title: '独家授权',
    cost: 8,
    boost: 1,
    stability: 15,
    note: '能力基线 +1，降低失误风险，擅长交付企业产品。',
  },
  {
    title: '合成数据',
    cost: 4,
    boost: 2,
    stability: -14,
    note: '能力基线 +2，强化编程，数据偏差风险更高。',
  },
] as const
export const productionRules = {
  sampleCost: 3,
  finishCost: 6,
  fixCost: 4,
  liteThreshold: 72,
  lock: 60,
  check: 50,
  slowdown: 3,
  minimumRisk: 3,
  maxRisk: 76,
}
export const reviews = [
  {
    tag: '现场失误',
    headline: '演示中断，首批客户要求重新验收。',
    ability: -3,
    income: 0,
    appeal: -0.17,
  },
  {
    tag: '如期交付',
    headline: '盲测符合预期，第一批客户开始试用。',
    ability: 0,
    income: 3,
    appeal: 0.05,
  },
  { tag: '超出预期', headline: '独立评测引发讨论，新订单涌入。', ability: 2, income: 7, appeal: 0.19 },
] as const
