// Original campaign characters. Names, careers and compensation are simulated.
export const recruitment = {
  slots: 3,
  list: 4,
  round: 3,
  term: 18,
  renewWindow: 6,
  renewRate: 0.7,
  severance: 2,
  maxPremium: 5,
  training: 6,
  growth: 2,
  maxGrowth: 3,
}
export const levels = [
  { label: '新锐', salary: 0.14, bonus: 5, mentored: 2 },
  { label: '资深', salary: 0.23, bonus: 8, mentored: 3 },
  { label: '首席', salary: 0.34, bonus: 12, mentored: 4 },
] as const
export const professions = {
  speed: {
    label: '训练架构师',
    stat: '模型训练速度',
    values: [12, 18, 24],
    color: '#61dbed',
    preference: '看重集群规模',
  },
  lab: {
    label: '研究科学家',
    stat: '新项目科研效率',
    values: [21, 30, 39],
    color: '#9eaaff',
    preference: '偏爱技术积累',
  },
  power: {
    label: '机房工程师',
    stat: '本地设备用电',
    values: [10, 14, 18],
    color: '#ffba70',
    preference: '看重基础设施',
  },
  serving: {
    label: '推理工程师',
    stat: '推理吞吐',
    values: [12, 18, 24],
    color: '#6ce9be',
    preference: '偏爱成熟产品',
  },
  revenue: {
    label: '商业负责人',
    stat: '服务收入',
    values: [6, 8, 10],
    color: '#ffd779',
    preference: '看重模型能力',
  },
  demand: {
    label: '社区负责人',
    stat: '市场吸引力',
    values: [8, 12, 16],
    color: '#f799aa',
    preference: '关注开放生态',
  },
} as const
export type Specialty = keyof typeof professions
export type Expert = {
  id: string
  name: string
  art: number
  role: Specialty
  level: 0 | 1 | 2
  strength: string
}
export const experts: readonly Expert[] = [
  {
    id: 'lan',
    name: '林澜',
    art: 1,
    role: 'lab',
    level: 1,
    strength: '善于把一个大问题拆成多组可并行的实验。',
  },
  {
    id: 'kai',
    name: '凯',
    art: 2,
    role: 'serving',
    level: 1,
    strength: '把拥挤的推理请求编成吞吐量更高的批次。',
  },
  {
    id: 'xia',
    name: '夏禾',
    art: 3,
    role: 'demand',
    level: 2,
    strength: '用开发者演示和范例项目吸引第一批用户。',
  },
  {
    id: 'rui',
    name: '陆锐',
    art: 4,
    role: 'speed',
    level: 2,
    strength: '擅长在长时间训练中找到拖慢整个集群的节点。',
  },
  {
    id: 'ifa',
    name: '伊芙',
    art: 5,
    role: 'lab',
    level: 2,
    strength: '用一轮小试验筛掉最昂贵的研究弯路。',
  },
  {
    id: 'noe',
    name: '诺亚',
    art: 6,
    role: 'power',
    level: 0,
    strength: '调整机柜的负载分布，减轻局部过热。',
  },
  {
    id: 'he',
    name: '何川',
    art: 7,
    role: 'revenue',
    level: 2,
    strength: '把大型客户的试用项目转成长周期服务。',
  },
  {
    id: 'ria',
    name: '莉娅',
    art: 8,
    role: 'revenue',
    level: 0,
    strength: '优化计费方式，让轻度用户也愿意付费。',
  },
  {
    id: 'yin',
    name: '尹柯',
    art: 9,
    role: 'speed',
    level: 0,
    strength: '一遍遍回放性能曲线，消除数据读取时的等待。',
  },
  {
    id: 'xu',
    name: '徐野',
    art: 10,
    role: 'serving',
    level: 0,
    strength: '在缓存里复用重复计算，腾出更多推理容量。',
  },
  {
    id: 'june',
    name: '乔安',
    art: 11,
    role: 'revenue',
    level: 1,
    strength: '理解企业的交付需求，擅长设计高价值服务。',
  },
  {
    id: 'leo',
    name: '里奥',
    art: 12,
    role: 'speed',
    level: 1,
    strength: '通过重排通信和计算，缩短每轮训练时间。',
  },
  {
    id: 'rae',
    name: '蕾娜',
    art: 13,
    role: 'lab',
    level: 0,
    strength: '把团队的实验笔记整理成可复用的研究流程。',
  },
  {
    id: 'du',
    name: '杜衡',
    art: 14,
    role: 'power',
    level: 2,
    strength: '结合供电和散热曲线，优化整栋机房的能耗。',
  },
  {
    id: 'ava',
    name: '艾雅',
    art: 15,
    role: 'demand',
    level: 1,
    strength: '把早期使用者的反馈变成广受欢迎的应用。',
  },
  {
    id: 'wen',
    name: '闻舟',
    art: 16,
    role: 'demand',
    level: 0,
    strength: '组织开源活动，让研究成果被更多人使用。',
  },
  {
    id: 'sol',
    name: '索拉',
    art: 17,
    role: 'serving',
    level: 2,
    strength: '统筹长短请求的调度，让服务更从容地面对峰值。',
  },
  {
    id: 'lin',
    name: '齐林',
    art: 18,
    role: 'power',
    level: 1,
    strength: '熟悉机架的电力预算，减少无效耗电。',
  },
]
export const expertById = new Map(experts.map((p) => [p.id, p]))
