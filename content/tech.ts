export const branches = ['模型架构', '训练系统', '后训练', '推理系统', '基础设施']
export const policies = ['保密', '发表论文', '开源实现', '商业授权']
export const effects = {
  speed: '训练速度',
  gain: '单代能力',
  demand: '市场吸引力',
  revenue: '服务收入',
  cost: '扩容折扣',
  lab: '科研效率',
  reason: '推理强化能力',
  small: '蒸馏能力',
  dense: '预训练能力',
}
export type Effect = keyof typeof effects
export type Tech = {
  id: string
  name: string
  branch: number
  level: number
  needs: string[]
  effect: Effect
  value: number
}
const nodes: Tech[] = []
function branch(rows: [string, string, Effect, number, string?][]) {
  const b = nodes.length / 7
  rows.forEach(([id, name, effect, value, cross], i) => {
    const needs = [[], [0], [0], [1], [2], [3, 4], [5]][i]!.map((n) => rows[n]![0])
    if (cross) needs.push(cross)
    nodes.push({ id, name, branch: b, level: [1, 2, 2, 3, 3, 4, 5][i]!, needs, effect, value })
  })
}
branch([
  ['decoder', 'Decoder-only', 'dense', 1],
  ['rope', 'RoPE 位置编码', 'demand', 8],
  ['rms', 'RMSNorm', 'speed', 7],
  ['gqa', '分组查询 GQA', 'revenue', 9],
  ['swiglu', 'SwiGLU', 'gain', 1],
  ['moe', '混合专家 MoE', 'gain', 2, 'parallel'],
  ['mla', '潜在注意力 MLA', 'demand', 25, 'kv'],
])
branch([
  ['distributed', '分布式训练', 'speed', 7],
  ['bf16', 'BF16 混合精度', 'speed', 8],
  ['parallel', '张量并行', 'lab', 14],
  ['fp8', 'FP8 训练', 'speed', 12, 'liquid'],
  ['zero', 'ZeRO 分片', 'lab', 18],
  ['flash', 'FlashAttention', 'speed', 13],
  ['expert', '专家并行', 'gain', 2, 'moe'],
])
branch([
  ['sft', '指令微调 SFT', 'gain', 1],
  ['reward', '奖励模型', 'reason', 2],
  ['distill', '知识蒸馏', 'small', 2],
  ['rlhf', '人类反馈 RLHF', 'demand', 15],
  ['dpo', '偏好优化 DPO', 'speed', 10],
  ['rlvr', '可验证奖励 RL', 'reason', 4, 'decoder'],
  ['grpo', 'GRPO 优化', 'gain', 2, 'distributed'],
])
branch([
  ['kv', 'KV 缓存', 'demand', 10],
  ['batch', '连续批处理', 'revenue', 10],
  ['int8', 'INT8 量化', 'demand', 12],
  ['paged', '分页注意力', 'revenue', 12],
  ['int4', 'INT4 量化', 'small', 2, 'distill'],
  ['spec', '推测解码', 'demand', 22],
  ['routing', '动态模型路由', 'revenue', 18, 'gqa'],
])
branch([
  ['cloud', '云算力调度', 'cost', 10],
  ['rack', '高密度机架', 'cost', 10],
  ['network', '高速互联', 'speed', 8],
  ['liquid', '液冷集群', 'lab', 18],
  ['optics', '光互联', 'speed', 12],
  ['cluster', '超级集群', 'lab', 24, 'distributed'],
  ['asic', '自研加速器', 'cost', 25, 'fp8'],
])
export const techs: readonly Tech[] = nodes
export const byId = new Map(nodes.map((t) => [t.id, t]))
export const describe = (t: Tech) =>
  effects[t.effect] +
  ' +' +
  t.value +
  (['gain', 'reason', 'small', 'dense'].includes(t.effect) ? '' : '%')
export const plans = [
  { name: '标准', need: '', speed: 1, gain: 0 },
  { name: '轻量量化', need: 'int8', speed: 1.25, gain: -2 },
  { name: '深度推理', need: 'reward', speed: 0.8, gain: 4 },
  { name: '稀疏专家', need: 'moe', speed: 0.93, gain: 3 },
]
