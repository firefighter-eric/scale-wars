// Parallel timeline. The markers represent regions of play, not office locations.
export const labs = [
  {
    name: 'OpenAI',
    line: 'GPT',
    color: '#51f1c4',
    x: 12,
    y: 40,
    hub: 0,
    style: '前沿研究',
    bonus: '模型能力增量 +10%',
    skill: 21,
  },
  {
    name: 'Anthropic',
    line: 'Claude',
    color: '#ffa477',
    x: 21,
    y: 22,
    hub: 0,
    style: '精益研发',
    bonus: '人才效率 +25%',
    skill: 19,
  },
  {
    name: 'xAI',
    line: 'Grok',
    color: '#eef2ff',
    x: 33,
    y: 33,
    hub: 1,
    style: '集群扩张',
    bonus: '扩容成本降低 30%',
    skill: 16,
  },
  {
    name: 'Google DeepMind',
    line: 'Gemini',
    color: '#68a3ff',
    x: 45,
    y: 21,
    hub: 2,
    style: '基础研究',
    bonus: '开局额外 6 位研究员',
    skill: 22,
  },
  {
    name: 'Qwen',
    line: 'Qwen',
    color: '#ba92ff',
    x: 90,
    y: 36,
    hub: 4,
    style: '云端服务',
    bonus: '服务收入 +15%',
    skill: 18,
  },
  {
    name: 'DeepSeek',
    line: 'DeepSeek',
    color: '#54ccff',
    x: 74,
    y: 51,
    hub: 4,
    style: '高效训练',
    bonus: '训练速度 +14%',
    skill: 17,
  },
  {
    name: 'GLM',
    line: 'GLM',
    color: '#56e8e2',
    x: 76,
    y: 26,
    hub: 3,
    style: '人才培养',
    bonus: '招募费用减半',
    skill: 16,
  },
  {
    name: 'MiniMax',
    line: 'MiniMax',
    color: '#ff83b5',
    x: 88,
    y: 57,
    hub: 4,
    style: '消费应用',
    bonus: '初始市场吸引力 +30%',
    skill: 15,
  },
  {
    name: 'Meta AI',
    line: 'Llama',
    color: '#729aff',
    x: 26,
    y: 51,
    hub: 0,
    style: '开放生态',
    bonus: '开源影响力增量翻倍',
    skill: 19,
  },
  {
    name: 'Mistral AI',
    line: 'Mistral',
    color: '#ffd26b',
    x: 54,
    y: 42,
    hub: 2,
    style: '精简运营',
    bonus: '固定开销每月减少 $0.5M',
    skill: 15,
  },
] as const

export const tracks = [
  { title: '通用预训练', gain: 10, speed: 1, detail: '均衡推进能力和产品迭代。' },
  { title: '推理强化', gain: 15, speed: 0.7, detail: '单代提升更大，能抢先跨过能力门槛。' },
  { title: '模型蒸馏', gain: 6, speed: 1.32, detail: '每次发布额外增加 20% 初始市场吸引力。' },
] as const

export const prices = [
  { title: '低价普及', demand: 1.6, price: 0.62 },
  { title: '标准订阅', demand: 1, price: 1 },
  { title: '企业溢价', demand: 0.65, price: 1.55 },
] as const

export const events = [
  {
    month: 6,
    title: '云厂商的独家邀约',
    body: '一笔预付款，还是一批紧缺的训练卡？两份合同只能选一份。',
    choices: ['签下长约 · 现金 +$18M', '接收设备 · V100 +128，立即投运'],
  },
  {
    month: 22,
    title: '开源社区的邀请',
    body: '社区希望你公开部分训练工具。研究员要为此暂停一部分新模型工作。',
    choices: ['开放工具 · 吸引力 +0.6，进度 −18 个百分点', '保留技术 · 训练进度 +20 个百分点'],
  },
  {
    month: 42,
    title: '研究团队出走',
    body: '一家创业团队希望并入实验室。你可以接收团队，或仅收购其评测方法。',
    choices: ['接收团队 · 花费 $12M，研究员 +12', '购买方法 · 免费试用，训练进度 +15 个百分点'],
  },
  {
    month: 64,
    title: '全球开发者大会',
    body: '是把舞台留给产品，还是组织一场研究挑战赛？',
    choices: ['展示产品 · 市场吸引力 +0.8', '举办挑战赛 · 研究员 +6'],
  },
  {
    month: 88,
    title: '产业基金开放申请',
    body: '基金提供两种互斥的支持，需即刻答复。',
    choices: ['研发资助 · 现金 +$25M', '算力补贴 · V100 +256，立即投运'],
  },
] as const

// 收益递减与价格战期间的调度上限。正常经营保持各自的投资节奏。
export const competition = {
  appealExponent: 0.8,
  serviceExponent: 0.58,
  pressureAllocation: 45,
  investmentPeriod: 11,
  pressurePeriod: 8,
}

// Applies only to the laboratory the player takes over. AI labs always start with the standard pool.
export const openings = [
  { name: '孵化支持', cash: 115, hint: '多一笔无分成的启动经费，适合熟悉经营。' },
  { name: '标准竞赛', cash: 80, hint: '十家实验室以相同的现金储备起步。' },
  { name: '精益起步', cash: 55, hint: '少量现金，尽快建立有收入的服务。' },
] as const
export const financing = { amount: 35, cut: 0.12, max: 3 } as const
export const victory = { score: 100, share: 40, cash: 80, streak: 6 } as const
