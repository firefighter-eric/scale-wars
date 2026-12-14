// The global race has its own thresholds. The classic campaign keeps the original targets.
export const finalRules = {
  signalScore: 80,
  signalOpen: 6,
  signalDeliver: 70,
  signalShare: 28,
  score: 100,
  quality: 63,
  audit: 14,
  editions: 8,
  trust: 69,
  adoption: 30,
  efficiency: 76,
  invoices: 120,
  accounts: 3,
  control: 40,
  reserve: 80,
  hold: 6,
  launchCost: 14,
  boost: 32,
  attention: 0.74,
  duration: 12,
  pactCost: 10,
  benefit: 18,
  reach: 0.3,
  proofCost: 8,
  advantage: 5,
  freeze: 4,
} as const
const r = finalRules
export const paths = [
  {
    name: 'AGI 验证',
    short: '验证',
    unit: '点',
    story: '跨过能力门槛后，接受跨实验室复现。',
    objective:
      '发布能力达到 ' +
      r.score +
      ' 的模型后，每月 +1 点验证。可靠性达到 ' +
      r.quality +
      ' 再 +1 点。集满 ' +
      r.audit +
      ' 点。',
    need: r.audit,
    page: 23,
    cta: '打磨下一代',
    result: '模型通过独立复现',
    closing: '多家实验室复现了同一批结果。第一次，发布会上最受关注的是验证记录。',
  },
  {
    name: '开放生态',
    short: '开放',
    unit: '月',
    story: '用开放模型把开发者留在共同的工具链上。',
    objective:
      '累计开源 ' +
      r.editions +
      ' 代，最新发布完整开源版且可靠性达 ' +
      r.trust +
      '，研究工具调用，有效覆盖达到 ' +
      r.adoption +
      '%。连续守住 ' +
      r.hold +
      ' 个月。',
    need: r.hold,
    page: 14,
    cta: '研究工具调用',
    result: '开放工具链成为行业标准',
    closing: '从入门教程到大型项目，开发者开始默认使用这套开放工具链。',
  },
  {
    name: '普惠算力',
    short: '普惠',
    unit: '月',
    story: '靠低成本推理和按月交付赢得长期订单。',
    objective:
      '累计完成 ' +
      r.invoices +
      ' 次合同月交付。低价、效率至少 ' +
      r.efficiency +
      ' 分、每月交付 ' +
      r.accounts +
      ' 单且净额非负，连续 ' +
      r.hold +
      ' 个月。',
    need: r.hold,
    page: 26,
    cta: '争夺客户',
    result: '低成本交付赢得长期采购',
    closing: '普通设备也能使用的服务进入长期采购目录。过去买不起推理的团队第一次有了稳定预算。',
  },
  {
    name: '市场主导',
    short: '市场',
    unit: '月',
    story: '扛住同行价格战，把份额变成真金白银。',
    objective:
      '连续 ' + r.hold + ' 个月份额达到 ' + r.control + '%，结算后持有 $' + r.reserve + 'M 现金。',
    need: r.hold,
    page: 3,
    cta: '预演价格战',
    result: '在价格战中守住市场',
    closing: '几轮降价之后，竞争者收回了补贴，用户依然留下。现金储备足以支撑下一轮研发。',
  },
] as const
export const finalPlays = [
  {
    name: '全力冲刺',
    cost: r.launchCost,
    detail:
      '立即加 ' +
      r.boost +
      ' 点训练进度，上限 100。未来 ' +
      r.duration +
      ' 个月每月额外获得 1 点 AGI 验证，产品需求减少 ' +
      Math.round((1 - r.attention) * 100) +
      '%。',
  },
  {
    name: '互认联盟',
    cost: r.pactCost,
    detail:
      '向盟友付费。双方立即加 ' +
      r.benefit +
      ' 点训练进度。未来 ' +
      r.duration +
      ' 个月共享对方 ' +
      Math.round(r.reach * 100) +
      '% 的开放覆盖，并在验证时共享可靠性。盟友也能赢。',
  },
  {
    name: '公开挑战',
    cost: r.proofCost,
    detail:
      '用最新评测中至少领先 ' +
      r.advantage +
      ' 分的一项挑战对手。对方的终局进度暂停 ' +
      r.freeze +
      ' 个月，发布该项达到挑战成绩的模型可提前解除。每家只可被挑战一次。',
  },
] as const
