// The following tactics are fictional play styles in the simulation.
export const rivals = [
  { title: '抢跑发布', text: '出资购买封测时段，立刻加快本代训练。', tech: 'decoder', cost: 7 },
  { title: '研究院扩招', text: '高薪招揽研究员，长期承担工资。', tech: 'rlhf', cost: 10 },
  { title: '包下机柜', text: '优先扩容，施工冲突时改租外部集群。', tech: 'moe', cost: 9 },
  { title: '联合实验室', text: '追加科研预算，提前完成在研项目。', tech: 'connector', cost: 6 },
  { title: '云端补贴', text: '向开发者发放额度，限时低价销售。', tech: 'tools', cost: 5 },
  { title: '效率突破', text: '攻关稀疏训练，向对手发起成本挑战。', tech: 'moe', cost: 6 },
  { title: '青年研究计划', text: '用较低成本组建新团队，加快下一代进度。', tech: 'reasoning', cost: 5 },
  { title: '应用免费季', text: '把更多算力调给产品，抢夺用户。', tech: 'connector', cost: 5 },
  { title: '开放联盟', text: '赞助开源社区，提速并开放下一代模型。', tech: 'planner', cost: 7 },
  { title: '轻量化追赶', text: '快速蒸馏抢占窗口，以低价夺取客户。', tech: 'rlhf', cost: 5 },
] as const

export const breakthroughs = [
  { id: 'decoder', title: '生成式架构', prize: 5, gift: 0, reason: '预训练基金' },
  { id: 'scaling', title: '规模定律', prize: 6, gift: 2, reason: '研究基金与学者' },
  { id: 'rlhf', title: '对话助手', prize: 9, gift: 0, reason: '助手首批订单' },
  { id: 'moe', title: '混合专家', prize: 10, gift: 0, reason: '高效训练奖' },
  { id: 'connector', title: '视觉语言', prize: 7, gift: 0, reason: '多模态授权' },
  { id: 'reasoning', title: '推理模型', prize: 8, gift: 2, reason: '数学研究院' },
  { id: 'planner', title: '自主智能体', prize: 9, gift: 2, reason: '开发者计划' },
] as const
export const raceRules = {
  award: 12,
  repeatAward: 5,
  featured: 6,
  reach: 0.32,
  earlyPercent: 55,
  sprintCost: 9,
  followCost: 5,
  points: 14,
  presale: 10,
  breach: 20,
  pivot: 5,
  pivotMonths: 2,
  pivotPoints: 6,
  responseDelay: 2,
  responseInterval: 6,
}
export const maneuvers = ['抢占封测席位', '承诺全球首发', '抽调训练团队'] as const
export const triggers = ['提前抢跑', '扩建机房', '争夺人才', '布局科研', '价格战', '新模型问世'] as const

export const expansionMonth = 16
export const expansionPlans = {
  2: '先用轻量版扩散工具链，再用完整开源版争取开发者。争夺它的开源客户能压低覆盖率。',
  3: '抢低价订单，主攻模型效率。争取即将续约的客户，打断它的连续交付。',
  4: '第四代起大幅转向推理，争取市场份额。提前扩容，留出应对降价的空间。',
} as const

export const ambitions = [
  { name: '大规模训练', track: 0, targets: ['rms', 'swiglu', 'sft', 'distributed', 'moe', 'ssm'] },
  { name: '推理攻关', track: 1, targets: ['sft', 'reward', 'distill', 'dpo', 'rlhf', 'rlvr'] },
  { name: '开放工具链', track: 2, targets: ['tools', 'distill', 'rlhf', 'int4', 'moe'] },
  { name: '低成本交付', track: 2, targets: ['int4', 'moe', 'distill', 'rlhf', 'tools'] },
  { name: '客户扩张', track: 2, targets: ['rlhf', 'window', 'int4', 'tools', 'moe'] },
] as const
// Long-term strategy varies by campaign while the lab's signature response stays fixed.
export const ambitionsByLab = [
  [0, 0, 1, 2],
  [1, 0, 3, 2],
  [0, 0, 1, 3],
  [0, 1, 1, 2],
  [2, 2, 3, 0],
  [0, 1, 2, 3],
  [1, 0, 1, 3],
  [3, 3, 2, 0],
  [2, 2, 0, 1],
  [3, 2, 1, 0],
] as const
