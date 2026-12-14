// Auction sizes and hardware calendar are fictional balancing data.
export const supplyRules = {
  window: 4,
  firstDeadline: 3,
  shipment: 2,
  reserve: 0.68,
  raise: 2,
  increments: 7,
  scarcity: 0.16,
  foundry: 0.84,
  crisisRisk: 30,
  riskPremium: 0.25,
  extraDelay: 1,
}
export const supplies = [
  { title: '产线扩张', text: '现货充足，适合快速扩建。', stock: 3, lots: 2 },
  { title: '集中采购', text: '大客户锁定产能，比较现货和远期的总成本。', stock: 2, lots: 2 },
  { title: '封装短缺', text: '各型号限量，现货加价且交付延迟。远期交付日不变。', stock: 1, lots: 1 },
] as const
