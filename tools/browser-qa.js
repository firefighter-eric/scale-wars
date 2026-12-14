const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function wait(test, label) {
  document.title = 'Scale Wars · 自动试玩 · ' + label
  const start = performance.now()
  for (let i = 0; i < 120; i++) {
    if (test()) return
    if (performance.now() - start > 14500) break
    await delay(100)
  }
  throw Error(
    [
      label,
      document.visibilityState,
      document.querySelector('.campusStage')?.dataset.render,
      errors[0] ?? '',
    ].join(' / '),
  )
}
const has = (text) => document.body.innerText.includes(text)
const button = (label) =>
  Array.from(document.querySelectorAll('button')).find(
    (b) => b.getAttribute('aria-label') === label || b.textContent.trim() === label,
  )
async function click(label) {
  await wait(() => button(label) && !button(label).disabled, '未找到按钮 ' + label)
  button(label).click()
  // Each following interaction waits for its own UI state. Hidden tabs clamp fixed delays.
  if (document.hidden) await Promise.resolve()
  else await delay(100)
}
const submit = (body) => fetch('/QA_RESULT', { method: 'POST', body })
const errors = []
window.addEventListener('error', (event) => errors.push(event.message))
window.addEventListener('unhandledrejection', (event) => errors.push(String(event.reason)))
try {
  await wait(() => document.querySelector('main nav'), '游戏未启动')
  const backgroundTab = document.hidden
  if (backgroundTab) {
    // Chrome suspends animation frames when the screen locks. Exercise the actual poster option.
    if (document.querySelector('.campusStage')?.dataset.render !== 'poster') {
      await click('游戏设置')
      await click('静态')
      await click('关闭')
    }
    await wait(
      () => document.querySelector('[data-render="poster"] img')?.naturalWidth > 0,
      '静态场景未就绪',
    )
  } else await wait(() => document.querySelector('[data-render="live"] canvas'), '实时场景未就绪')
  if (sessionStorage.getItem('phase') !== 'restore') {
    await click('竞赛目标')
    await wait(() => document.querySelectorAll('.routeCards button').length === 4, '决胜路线不完整')
    await click('胜负预估')
    await wait(() => document.querySelectorAll('.countdown button').length === 10, '缺少参赛实验室')
    await click('关闭')
    await click('全球竞赛')
    await wait(() => document.querySelector('.frontChoices'), '缺少首发决策')
    await click('确定抢占封测席位')
    await wait(() => document.querySelector('.frontDone'), '抢跑没有生效')
    await click('关闭')
    await wait(() => document.querySelector('.currentLab'), '不能选择模式')
    document.querySelector('.currentLab').click()
    await click('经典战役')
    await click('沿用 #42')
    await click('确认新游戏 · OpenAI')
    await wait(() => !document.querySelector('dialog,.raceTicket'), '未进入经典战役')
    await click('游戏设置')
    await wait(() => document.querySelector('.wordmark img')?.naturalWidth > 0, '观测站图标未就绪')
    await click('炭灰')
    await wait(
      () =>
        document.querySelector('main').dataset.appearance === 'night' &&
        document.querySelector('.arena').dataset.theme === 'day',
      '固定炭灰不应切换场景',
    )
    await wait(() => button('背景音乐')?.ariaPressed === 'false', '配乐默认值错误')
    await click('操作音效')
    await wait(() => button('操作音效')?.ariaPressed === 'false', '音效偏好未关闭')
    await click('保存到 I')
    await wait(() => has('写入存档'), '手动存档失败')
    await click('关闭')
    await click('竞赛目标')
    await click('市场优先')
    await wait(
      () => document.querySelector('.guideList')?.textContent.includes('KV 缓存'),
      '市场路线未更新',
    )
    document.querySelector('.guideList button').click()
    await wait(
      () => document.querySelector('.scienceHero')?.textContent.includes('KV 缓存'),
      '推荐项目未选中',
    )
    await click('返回开局指南')
    await wait(
      () => document.querySelector('.guideBudget')?.textContent.includes('$80.0M'),
      '打开指南不应扣费',
    )
    await click('关闭')
    await click('经营日历')
    await wait(() => document.querySelector('.plannerNow img')?.naturalWidth, '日历加载失败')
    await wait(
      () => document.querySelector('.dateRows')?.textContent.includes('季度竞聘截止'),
      '日历漏掉签约',
    )
    await click('2017.02')
    await wait(() => document.querySelector('.quietMonth'), '日历未按月筛选')
    await click('1×推进至 2017.02')
    await wait(() => document.querySelector('.stepMonth')?.textContent.includes('2017.02'), '时钟未前进')
    await wait(
      () => !!button('开始模拟') && !document.querySelector('.openCalendar[data-scheduled]'),
      '到月未暂停',
    )
    await delay(350)
    sessionStorage.setItem('phase', 'restore')
    location.replace('/?challenge=offer')
  } else {
    await wait(
      () =>
        document.querySelector('.challengeIndex') &&
        document.querySelectorAll('.challengeArt').length === 7 &&
        [...document.querySelectorAll('.challengeArt')].every((im) => im.naturalWidth === 904),
      '挑战页未加载',
    )
    await click('查看三星条件')
    await wait(
      () => document.querySelector('.challengeTarget')?.textContent.includes('$73M'),
      '三星条件不全',
    )
    await click('开始挑战')
    await click('增加签约金')
    await wait(() => document.querySelector('.stepper')?.textContent.includes('$9.0M'), '报价不正确')
    document.querySelector('.bidActions .main').click()
    await wait(() => document.querySelector('.withdraw'), '竞聘未提交')
    await click('关闭')
    await click('推进一个月')
    await wait(() => document.querySelector('.stepMonth')?.textContent.includes('2017.03'), '挑战未推进')
    await click('推进一个月')
    await wait(
      () => document.querySelectorAll('.challengeBrief [data-earned-star=true]').length === 3,
      '签约挑战未取得三星',
    )
    await click('选择其他挑战')
    await click('挑战 终局翻盘')
    await wait(
      () => document.querySelector('.challengeBrief h3')?.textContent === '终局翻盘',
      '新关卡未就绪',
    )
    await click('开始挑战')
    await wait(
      () => document.querySelector('.photoFinish')?.textContent.includes('对方 109'),
      '缺少同月预警',
    )
    await click('终局行动')
    const choose = async (selector) => {
      await wait(
        () => document.querySelector(selector) && !document.querySelector(selector).disabled,
        '未就绪 ' + selector,
      )
      document.querySelector(selector).click()
    }
    await choose('.finishingOptions button:nth-child(3)')
    await choose('.opponentPicks [data-target="5"]')
    await choose('.signFinal')
    await wait(() => has('终局行动已使用'), '未锁定公开挑战')
    await click('关闭')
    await wait(() => !document.querySelector('dialog'), '未返回总部')
    await click('推进一个月')
    await wait(
      () => document.querySelector('.stepMonth')?.textContent.includes('2021.09'),
      '决胜时钟未推进',
    )
    if (document.querySelector('.cycleDesk')) await click('关闭')
    await wait(() => !document.querySelector('dialog'), '预告尚未关闭')
    await click('产品运营')
    await choose('.marketLink')
    await choose('.regionPicks [data-area="2"]')
    await wait(
      () => document.querySelector('.regionPicks [data-area="2"]')?.ariaPressed === 'true',
      '未选中欧洲',
    )
    await choose('.submitPitch')
    await wait(() => has('已锁定本轮方案'), '未递交报价')
    await click('关闭')
    await wait(() => !document.querySelector('dialog'), '报价面板尚未关闭')
    for (const month of ['2021.10', '2021.11', '2021.12']) {
      await click('推进一个月')
      await wait(
        () => document.querySelector('.stepMonth')?.textContent.includes(month),
        '未到 ' + month,
      )
    }
    await wait(
      () => document.querySelectorAll('.challengeBrief [data-earned-star=true]').length === 3,
      '未赢得终局三星',
    )
    await click('返回原战役')
    await wait(
      () =>
        document.querySelector('.stepMonth')?.textContent.includes('2017.02') &&
        !document.querySelector('dialog'),
      '自动存档丢失',
    )
    await click('游戏设置')
    await wait(() => button('操作音效')?.ariaPressed === 'false', '音效偏好未保存')
    await wait(() => button('炭灰')?.ariaPressed === 'true', '明暗设置未保留')
    await click('随园区')
    await wait(() => document.querySelector('main').dataset.appearance === 'day', '未恢复暖白界面')
    await click('读取 I')
    await click('确认')
    await wait(() => has('2017.01'), '读取失败')
    await click('切换夜景')
    await wait(() => document.querySelector('.arena')?.dataset.theme === 'night', '夜景配乐主题未更新')
    await wait(() => document.querySelector('main').dataset.appearance === 'night', '界面未跟随夜景')
    if (backgroundTab) {
      await wait(() => document.querySelector('.campusPoster').naturalWidth > 0, '静态夜景未就绪')
      await click('进入科技树')
      await wait(() => document.querySelector('.research'), '静态画质未保留建筑标签入口')
      await click('关闭')
    }
    await click('切换日景')
    if (!backgroundTab) {
      await click('放大园区')
      await click('镜头复位')
      await click('园区巡览')
      await click('巡览算力中心')
      await wait(() => has('2 组机柜'), '巡览未显示已装机组')
      await click('隐藏界面')
      await click('恢复界面')
      await click('退出巡览')
    }
    await click('全球地图')
    await wait(() => document.querySelector('.arena')?.dataset.theme === 'map', '地图配乐主题未更新')
    await wait(() => document.querySelectorAll('.marker').length === 10, '地图缺少实验室')
    await click('地图图层')
    await click('发布预估')
    await wait(() => document.querySelectorAll('.marker em').length === 10, '发布时间图层未就绪')
    await click('地图 · Google DeepMind')
    await click('追踪')
    await click('预演配置')
    await wait(() => has('训练 75%'), '抢发预演比例错误')
    await click('关闭')
    await wait(() => document.querySelector('.watchedStar'), '追踪标记丢失')
    await click('追踪 Google DeepMind')
    await click('已追踪')
    await click('关闭')
    await click('返回总部')
    await click('科技树')
    await wait(() => button('Decoder-only'), '科技树未显示')
    await click('Decoder-only')
    await wait(() => has('启动研究'), '研究费用未显示')
    await click('关闭')
    await click('算力中心')
    await wait(() => document.querySelector('.rackStage img')?.naturalWidth > 0, '机房素材加载失败')
    await click('放大机房')
    await wait(() => document.querySelectorAll('.rackReadings>div').length === 3, '未找到两组机柜')
    await click('投运预览')
    await wait(
      () => document.querySelector('.rackTitle')?.textContent.includes('384 GPU'),
      '机房预览错误',
    )
    await click('收起机房')
    await click('投运预览')
    await wait(
      () => document.querySelector('.rackTitle')?.textContent.includes('256 GPU'),
      '返回现状失败',
    )
    await click('新增 128 张 V100 · $20.0M')
    await wait(() => has('2017.02 投运'), '交付时间错误')
    await click('撤销工程 · 可退回 75% 预付款')
    await click('确认撤销 · 退回 $15.0M')
    await wait(() => has('$75.0M'), '退款错误')
    await click('关闭')
    await click('人才招募')
    await wait(
      () =>
        document.querySelectorAll('.shortlist .portrait').length === 4 &&
        [...document.querySelectorAll('.portrait img')].every((i) => i.naturalWidth > 0),
      '候选人或肖像未就绪',
    )
    await click('面谈 凯')
    await wait(
      () =>
        [...document.querySelectorAll('.meetingStill img')].filter((i) => i.naturalWidth > 0).length ===
        3,
      '面谈室图层未就绪',
    )
    await click('岗位比较')
    await wait(() => has('可培养研究员') && has('9 人'), '面谈岗位试算错误')
    await click('竞聘报价')
    await wait(() => has('当前最低领先价'), '面谈报价不可用')
    await click('返回招募')
    await click('增加签约金')
    document.querySelector('.bidActions .main').click()
    await wait(() => document.querySelector('.withdraw'), '意向未提交')
    document.querySelector('.withdraw').click()
    await wait(() => has('$75.0M'), '意向未退还')
    await click('关闭')
    await click('科技树')
    await click('混合专家 MoE')
    await wait(() => has('张量并行') && has('规划路线'), '未显示跨分支前置')
    await click('科研实验台')
    await wait(() => document.querySelector('.specimen img')?.naturalWidth, '展品未就绪')
    await click('增加扩招')
    await wait(() => has('30 人') && has('节省 1 个月'), '增员工期试算错误')
    await click('逐项工期')
    await wait(() => document.querySelectorAll('.benchRoute li').length === 8, '实验台路线不完整')
    await click('返回科技树')
    await wait(
      () => !!document.querySelector('.scienceText .main') && has('$75.0M'),
      '未确认的实验配置发生扣款',
    )
    document.querySelector('.scienceText .main').click()
    await click('商业授权')
    await click('$20M')
    await click('启动研究路线')
    await click('科技树')
    await wait(() => has('路线') && has('$72.0M'), '路线未正确立项')
    await click('路线')
    await wait(
      () => document.querySelector('.reserveOptions button[aria-pressed=true]')?.textContent === '$20M',
      '路线预算丢失',
    )
    await click('停止后续自动立项')
    await click('科技树')
    await wait(
      () =>
        !document.querySelector('.routeLink') &&
        document.querySelector('.scienceNode.working')?.dataset.id === 'decoder',
      '停止路线误取消实验',
    )
    await click('关闭')
    await click('竞赛目标')
    await click('操作指南')
    await wait(() => has('先分配算力'), '操作指南未就绪')
    await click('标准手柄')
    await wait(
      () => document.querySelector('.bindings')?.textContent.includes('巡览 Y'),
      '手柄巡览说明缺失',
    )
    await click('键盘与鼠标')
    await wait(
      () => document.querySelector('.bindings')?.textContent.includes('R自动巡览'),
      '键盘巡览说明缺失',
    )
    await click('关闭')
    await click('模型研发')
    await click('均衡')
    await wait(() => has('训练 50%') && has('推理 50%'), '训练预演失败')
    await click('关闭')
    await click('模型研发')
    await wait(() => has('训练 70%'), '取消预演错误修改了训练')
    await click('训练优先')
    await click('应用训练配置')
    await click('推进一个月')
    await wait(() => has('2017.02'), '单步推进失败')
    await click('模型研发')
    await wait(() => has('训练 80%') && has('36.0%') === false, '配置未应用或训练未推进')
    await click('关闭')
    await click('实验室排名')
    await click('查看 Google DeepMind 情报')
    await click('趋势')
    await wait(
      () => document.querySelector('.chartPlot')?.getAttribute('aria-valuemax') === '1',
      '对比趋势未就绪',
    )
    await click('关闭')
    await click('全球地图')
    await click('区域租约图层')
    await wait(
      () =>
        document.querySelectorAll('.leasePin').length === 3 &&
        [...document.querySelectorAll('.leasePin img')].every((img) => img.naturalWidth > 0),
      '机房图层缺少资产',
    )
    await click('区域 · 圣保罗')
    await wait(() => has('中标预演') && has('5 个月'), '区域租期有误')
    document.querySelector('.tenderAmounts button:last-child').click()
    await delay(100)
    document.querySelector('.tenderActions .main').click()
    await wait(() => document.querySelector('.backBid'), '未确认报价')
    document.querySelector('.tenderActions .main').click()
    await wait(() => has('已接入区域算力'), '区域算力未到账')
    await click('关闭')
    await click('返回总部')
    await click('算力中心')
    await wait(
      () => document.querySelector('.toTenders')?.textContent.includes('圣保罗'),
      '区域合同未显示在算力中心',
    )
    await click('关闭')
    await click('游戏设置')
    const file = await (await fetch('/QA_RESULT/campaign')).blob()
    function attach(source = file) {
      const input = document.querySelector('input[type=file]')
      const transfer = new DataTransfer()
      transfer.items.add(new File([source], 'test.json', { type: 'application/json' }))
      input.files = transfer.files
      input.dispatchEvent(new Event('change', { bubbles: true }))
    }
    attach()
    await wait(
      () => document.querySelector('.incoming')?.textContent.includes('Meta AI'),
      '文件预览缺失',
    )
    await click('取消导入')
    await wait(
      () => document.querySelector('.saveHero')?.textContent.includes('OpenAI'),
      '取消导入修改战役',
    )
    attach()
    await click('确认导入')
    await wait(
      () => document.querySelector('.stepMonth')?.textContent.includes('2021.05'),
      '便携档未替换战役',
    )
    await click('游戏设置')
    await wait(
      () => document.querySelector('.saveRow')?.textContent.includes('OpenAI'),
      '导入覆盖手动档',
    )
    await click('关闭')
    await click('竞赛目标')
    await click('战役里程碑')
    await wait(
      () =>
        document.querySelectorAll('[data-earned="true"]').length >= 8 &&
        document.querySelectorAll('.medalRow img').length === 16 &&
        [...document.querySelectorAll('.medalRoom img')].every((img) => img.naturalWidth > 0),
      '展柜未载入',
    )
    await click('千卡阵列')
    await wait(
      () => document.querySelector('.prizeArt b')?.textContent.includes('2021.03'),
      '里程碑日期有误',
    )
    await click('关闭')
    await click('游戏设置')
    attach(await (await fetch('/QA_RESULT/launch')).blob())
    await click('确认导入')
    await wait(
      () => document.querySelector('.releaseReview')?.textContent.includes('Llama-6'),
      '发布未到场',
    )
    await click('比较开源对同行的影响')
    await click('18 个月推演')
    await wait(
      () =>
        document.querySelector('[data-policy=paid][data-result=won]') &&
        document.querySelector('[data-policy=open][data-result=lost]')?.textContent.includes('GLM'),
      '双线推演结果有误',
    )
    await click('返回发布策略')
    await wait(() => document.querySelector('[data-choice="0"]'), '未回到发布策略')
    document.querySelector('[data-choice="0"]').click()
    await wait(
      () => document.querySelector('.report')?.textContent.includes('Llama-7'),
      '真实战役未发布',
    )
    if (errors.length) throw Error(errors.join(','))
    const info = [
      innerWidth,
      innerHeight,
      '存档重载',
      '日历与定月暂停',
      backgroundTab ? '静态园区 (页面隐藏)' : 'WebGL 园区',
      '地图',
      '科研实验台、路线与保留资金',
      '机房特写、预演与退款',
      '专家面谈与竞聘',
      '指南、按键表与训练预演',
      '里程碑与图鉴',
      '声音偏好与主题',
      '单月推进',
      '排名、追踪与抢发预演',
      '区域租约开标与机房到账',
      '文件预览、取消与读取',
      '发布会双线推演与正式发布',
      '全球竞赛、首发和决胜路线',
      '三星签约、公开挑战、欧洲投标、三星翻盘与返回原战役',
    ].join(' / ')
    document.title = '✓ 试玩通过 · Scale Wars'
    await submit('PASS ' + info)
  }
} catch (error) {
  await submit('FAIL ' + String(error).slice(0, 500))
}
