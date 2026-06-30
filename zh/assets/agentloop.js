/* ============================================================
   第 11 章 — Agent 循环模拟器
   步进播放两条手工编排的真实感轨迹：
   ① 天气+邮件（含条件分支：查到下雨才发邮件）
   ② 订单退款（含工具报错 → Agent 自主修正重试）
   每一步渲染为卡片：<i data-lucide="brain" class="lc"></i>思考 / <i data-lucide="wrench" class="lc"></i>工具调用 / <i data-lucide="inbox" class="lc"></i>观察 / <i data-lucide="circle-check" class="lc"></i>最终答复
   ============================================================ */

function initAgentLoopLab() {
  const root = document.getElementById('agent-lab');
  if (!root) return;

  const TRACES = {
    weather: {
      name: '查天气→条件分支→发邮件',
      steps: [
        { k: 'user', text: '明天团队要在奥森公园团建，帮我看下天气，如果下雨就给大家发邮件改到室内场地。' },
        { k: 'think', text: '任务有两步依赖：先查天气，根据结果决定是否发邮件。不能并行——邮件内容取决于天气结果。先调用天气工具。' },
        { k: 'tool', name: 'get_weather', args: { city: '北京', date: '2026-06-13' } },
        { k: 'obs', text: '{ "condition": "中雨", "precip_prob": 0.86, "temp": "18-22°C" }' },
        { k: 'think', text: '降水概率 86%，触发用户设定的条件「如果下雨」。需要发邮件通知改室内。收件人是「团队」——上下文里没有具体邮箱，但工具列表里有 list_team_members 可以查。' },
        { k: 'tool', name: 'list_team_members', args: { group: 'default' } },
        { k: 'obs', text: '[ "li@co.com", "wang@co.com", "zhao@co.com" ]' },
        { k: 'tool', name: 'send_email', args: { to: ['li@co.com', 'wang@co.com', 'zhao@co.com'], subject: '团建改期通知：明天有雨，改室内场地', body: '明天北京中雨（降水概率86%），团建改到室内场地，时间不变…' } },
        { k: 'obs', text: '{ "status": "sent", "message_id": "m-7c21" }' },
        { k: 'done', text: '已查到明天北京中雨（降水概率 86%），并已邮件通知全部 3 位团队成员改到室内场地。' },
      ],
      note: '注意第 5 步：Agent 发现信息缺口（不知道谁是「团队」）后自主补查——这是「循环」相对「固定管线」的本质优势：每一步的决策都基于最新观察。'
    },
    refund: {
      name: '订单退款（工具报错→自主修正）',
      steps: [
        { k: 'user', text: '帮订单 20260612-88 申请退款，理由是商品瑕疵。' },
        { k: 'think', text: '直接调用退款工具，参数：订单号和理由。' },
        { k: 'tool', name: 'create_refund', args: { order_id: '20260612-88', reason: '商品瑕疵' } },
        { k: 'obs', text: '<i data-lucide="circle-x" class="lc"></i> Error 422: invalid order_id format — expected "ORD-" prefix (e.g. ORD-20260612-88)', error: true },
        { k: 'think', text: '工具报错：订单号需要 ORD- 前缀。这是格式问题不是业务失败——修正参数重试，而不是放弃或编造结果。' },
        { k: 'tool', name: 'create_refund', args: { order_id: 'ORD-20260612-88', reason: '商品瑕疵' } },
        { k: 'obs', text: '{ "status": "pending_review", "refund_id": "RF-3309", "eta": "3-5 个工作日" }' },
        { k: 'done', text: '退款已提交（单号 RF-3309），状态为待审核，预计 3-5 个工作日原路退回。注：首次提交因订单号格式被拒，已自动修正为 ORD- 前缀重试成功。' },
      ],
      note: '错误恢复是 Agent 可靠性的分水岭：把报错当观察（信息）而不是终点。同样重要的是最终答复里如实汇报了重试过程——可信 Agent 不隐藏波折。'
    },
    multi: {
      name: '多智能体编排（Orchestrator-Worker）',
      steps: [
        { k: 'user', text: '调研 PixelKit 和 SpriteForge 这两个像素画工具的定价与 AI 功能，给我一页对比结论。' },
        { k: 'think', text: '两个调研对象相互独立——适合并行派发子代理（第 8 节：读多写少的任务并行收益大）。每个子代理在自己干净的上下文里深挖，只带回结论；我保留主上下文做最终汇总。' },
        { k: 'tool', name: 'spawn_subagent', args: { task: '调研 PixelKit：定价档位、AI 生成功能、目标用户。输出≤200字结论+来源', isolation: 'clean_context' } },
        { k: 'tool', name: 'spawn_subagent', args: { task: '调研 SpriteForge：同样维度。输出≤200字结论+来源', isolation: 'clean_context' } },
        { k: 'obs', text: '子代理A（耗时42s，烧掉自己的31K token，只返回结论）：PixelKit $9/月起，AI 功能限文生图模板，主打休闲创作者…' },
        { k: 'obs', text: '子代理B：SpriteForge $24/月起，AI 支持动画帧补间+风格迁移，面向独立游戏开发者…注：其官网称「即将推出」的功能未计入' },
        { k: 'think', text: '两份结论维度对齐，无冲突。注意子代理B标注了「即将推出≠已有」——汇总时保留这个限定，不夸大。开始合成对比页。' },
        { k: 'done', text: '对比结论：两者定位错开——PixelKit 低价面向休闲用户（$9/月，AI 限模板生成）；SpriteForge 专业向（$24/月，AI 含帧补间），适合对标的是后者。详细对比表与来源链接如下…' },
      ],
      note: '注意主代理的上下文始终干净：两个子代理各烧了几万 token 的搜索与阅读，但主上下文只收到两段结论——这就是 §8 说的「多代理的第一性理由是突破单一上下文承载力」。'
    },
  };

  let trace = 'weather', step = 0;

  root.innerHTML = `
    <div class="pg-controls">
      <label>任务 <select id="ag-trace">
        <option value="weather">${TRACES.weather.name}</option>
        <option value="refund">${TRACES.refund.name}</option>
        <option value="multi">${TRACES.multi.name}</option>
      </select></label>
      <button id="ag-next">▶ 下一步</button>
      <button id="ag-reset" class="secondary">重置</button>
      <span id="ag-pos" style="font-family:var(--font-mono);font-size:12px;color:var(--paper-dim)"></span>
    </div>
    <div id="ag-feed" style="margin-top:14px"></div>
    <p id="ag-note" class="pg-hint" style="margin-top:12px"></p>`;

  const feed = root.querySelector('#ag-feed');

  function card(s) {
    const div = document.createElement('div');
    div.className = 'ag-card';
    if (s.k === 'user') {
      div.innerHTML = `<div class="ag-head" style="color:var(--cyan)"><i data-lucide="user" class="lc"></i> 用户</div><div>${s.text}</div>`;
    } else if (s.k === 'think') {
      div.classList.add('ag-think');
      div.innerHTML = `<div class="ag-head" style="color:var(--paper-dim)"><i data-lucide="brain" class="lc"></i> 思考（模型输出的推理 token）</div><div style="color:#c4c7b8">${s.text}</div>`;
    } else if (s.k === 'tool') {
      div.classList.add('ag-tool');
      div.innerHTML = `<div class="ag-head" style="color:var(--signal)"><i data-lucide="wrench" class="lc"></i> 工具调用</div>
        <pre style="margin:6px 0 0;padding:10px 14px"><code>${s.name}(${JSON.stringify(s.args, null, 2).replace(/[{}]/g, '').trim()})</code></pre>`;
    } else if (s.k === 'obs') {
      div.innerHTML = `<div class="ag-head" style="color:${s.error ? 'var(--red)' : 'var(--amber)'}"><i data-lucide="inbox" class="lc"></i> 观察（工具返回，进入下一轮上下文）</div>
        <code style="display:block;padding:8px 12px;margin-top:6px;${s.error ? 'color:var(--red);border-color:rgba(239,123,109,0.4)' : ''}">${s.text}</code>`;
    } else {
      div.classList.add('ag-done');
      div.innerHTML = `<div class="ag-head" style="color:var(--signal)"><i data-lucide="circle-check" class="lc"></i> 最终答复</div><div>${s.text}</div>`;
    }
    return div;
  }

  function render() {
    const t = TRACES[trace];
    feed.innerHTML = '';
    for (let i = 0; i < step; i++) feed.appendChild(card(t.steps[i]));
    document.getElementById('ag-pos').textContent = `${step} / ${t.steps.length}`;
    document.getElementById('ag-next').disabled = step >= t.steps.length;
    document.getElementById('ag-note').textContent = step >= t.steps.length ? t.note : '';
    if (step > 0) feed.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  document.getElementById('ag-trace').addEventListener('change', function () { trace = this.value; step = 0; render(); });
  document.getElementById('ag-next').addEventListener('click', () => { step++; render(); });
  document.getElementById('ag-reset').addEventListener('click', () => { step = 0; render(); });

  step = 1; // 默认展示用户消息
  render();
}

document.addEventListener('DOMContentLoaded', initAgentLoopLab);
