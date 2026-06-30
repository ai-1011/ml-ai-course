/* ============================================================
   第 10 章 — 语义检索实验室
   18 条玩具文档摆在 2D「语义地图」上（坐标=手工设计的嵌入投影），
   选一个查询 → 对比两种检索：
   关键词（词重叠计数，BM25 的极简替身） vs 语义（嵌入空间最近邻）。
   亲眼看「钱能退吗」在关键词模式下颗粒无收、语义模式下精准命中。
   ============================================================ */

function initRetrievalLab() {
  const root = document.getElementById('rag-lab');
  if (!root) return;

  // 文档：text、分词（极简）、2D 语义坐标（手工聚类：退款/配送/会员/产品/无关）
  const DOCS = [
    { t: '退款政策：未发货订单可全额退款，已发货需先拒收', w: ['退款','政策','发货','订单','全额','拒收'], x: 0.15, y: 0.20 },
    { t: '申请退款后 3-5 个工作日原路退回支付账户', w: ['申请','退款','工作日','原路','退回','支付','账户'], x: 0.20, y: 0.28 },
    { t: '七天无理由退货需保持商品吊牌完整', w: ['七天','无理由','退货','商品','吊牌','完整'], x: 0.12, y: 0.33 },
    { t: '部分定制商品不支持退换，下单前请确认', w: ['定制','商品','不','支持','退换','下单','确认'], x: 0.24, y: 0.16 },
    { t: '标准配送 3 天送达，偏远地区加收运费', w: ['标准','配送','天','送达','偏远','地区','运费'], x: 0.70, y: 0.18 },
    { t: '顺丰次日达服务覆盖全国 300 个城市', w: ['顺丰','次日达','服务','覆盖','全国','城市'], x: 0.78, y: 0.25 },
    { t: '订单发货后可在「我的订单」查看物流轨迹', w: ['订单','发货','我的','查看','物流','轨迹'], x: 0.65, y: 0.30 },
    { t: '会员等级按年消费金额评定，分四档', w: ['会员','等级','年','消费','金额','评定','四档'], x: 0.30, y: 0.75 },
    { t: '黑金会员享免运费与专属客服通道', w: ['黑金','会员','免','运费','专属','客服','通道'], x: 0.38, y: 0.82 },
    { t: '积分可在结算时抵扣现金，100 积分抵 1 元', w: ['积分','结算','抵扣','现金','元'], x: 0.25, y: 0.85 },
    { t: '生日当月会员可领取双倍积分券', w: ['生日','当月','会员','领取','双倍','积分','券'], x: 0.33, y: 0.90 },
    { t: '像素画编辑器支持 8x8 到 64x64 画布', w: ['像素画','编辑器','支持','画布'], x: 0.80, y: 0.72 },
    { t: '调色板最多包含 16 种颜色，支持十六进制导入', w: ['调色板','包含','颜色','支持','十六进制','导入'], x: 0.87, y: 0.78 },
    { t: '作品可一键导出为 PNG 或 JSON 格式', w: ['作品','一键','导出','格式'], x: 0.83, y: 0.86 },
    { t: 'remix 他人作品会自动标注原作者署名', w: ['remix','他人','作品','自动','标注','原作者','署名'], x: 0.75, y: 0.92 },
    { t: '今日菜谱：番茄炒蛋的家常做法', w: ['今日','菜谱','番茄','炒蛋','家常','做法'], x: 0.50, y: 0.50 },
    { t: '本周天气多云转晴，适合户外运动', w: ['本周','天气','多云','晴','适合','户外','运动'], x: 0.55, y: 0.45 },
    { t: '公司年会定于一月十五日举行', w: ['公司','年会','一月','举行'], x: 0.45, y: 0.55 },
  ];

  // 查询：text、分词、语义坐标（落在对应簇附近但措辞不同）
  const QUERIES = [
    { t: '钱能退吗？', w: ['钱','能','退','吗'], x: 0.18, y: 0.25,
      note: '语义模式精准命中退款簇；关键词模式因为没有共同词（「退款」≠「退」整词匹配），几乎颗粒无收——这就是语义检索存在的理由。' },
    { t: '多久能收到货？', w: ['多久','能','收到','货'], x: 0.71, y: 0.23,
      note: '「收到货」与「送达/配送」零词重叠但语义近邻。注意菜谱/天气这些干扰项在两种模式下都排不上来。' },
    { t: 'VIP 有什么特权？', w: ['VIP','有','什么','特权'], x: 0.34, y: 0.80,
      note: '「VIP」「特权」在语料里从未出现——关键词检索彻底失败；嵌入空间里它就落在会员簇中央。' },
    { t: '怎么导出我的像素作品？', w: ['怎么','导出','我的','像素','作品'], x: 0.82, y: 0.82,
      note: '两种模式都能命中（有「导出」「作品」共同词）——关键词检索并非无用，混合检索（两路召回+融合）才是生产标准。' },
  ];

  let qi = 0, mode = 'semantic', k = 5;

  root.innerHTML = `
    <div class="pg-controls">
      <label>查询 <select id="rg-q">${QUERIES.map((q, i) => `<option value="${i}">${q.t}</option>`).join('')}</select></label>
      <label>检索方式 <select id="rg-mode">
        <option value="semantic">语义（嵌入最近邻）</option>
        <option value="keyword">关键词（词重叠）</option>
      </select></label>
      <label>Top-k <input type="range" id="rg-k" min="1" max="8" value="5"> <b id="rg-k-val">5</b></label>
    </div>
    <canvas id="rg-canvas" style="cursor:default"></canvas>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:6px">
      <span style="color:var(--paper-dim)">检索结果（按分数排序）：</span>
      <div id="rg-results" style="line-height:2;width:100%"></div>
      <span id="rg-note" style="color:var(--amber)"></span>
    </div>`;

  const canvas = root.querySelector('#rg-canvas');
  const ctx = canvas.getContext('2d');
  const DPR = window.devicePixelRatio || 1;
  function size() {
    const w = canvas.clientWidth, h = Math.round(w * 0.52);
    canvas.width = w * DPR; canvas.height = h * DPR; canvas.style.height = h + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return { w, h };
  }
  let dim = size();

  function scores() {
    const q = QUERIES[qi];
    return DOCS.map((d, i) => {
      let s;
      if (mode === 'semantic') {
        const dist = Math.hypot(d.x - q.x, d.y - q.y);
        s = 1 / (1 + 3 * dist);                       // 距离→相似度
      } else {
        const overlap = d.w.filter(w => q.w.includes(w)).length;
        s = overlap / Math.sqrt(d.w.length);          // 朴素 TF 归一化
      }
      return { i, s };
    }).sort((a, b) => b.s - a.s);
  }

  function render() {
    const q = QUERIES[qi];
    const ranked = scores();
    const topk = ranked.slice(0, k).filter(r => r.s > 0);
    const topSet = new Map(topk.map((r, rank) => [r.i, rank]));

    ctx.clearRect(0, 0, dim.w, dim.h);
    // 连线：query → top-k
    for (const r of topk) {
      const d = DOCS[r.i];
      ctx.strokeStyle = 'rgba(184,240,77,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(q.x * dim.w, q.y * dim.h);
      ctx.lineTo(d.x * dim.w, d.y * dim.h);
      ctx.stroke();
    }
    // 文档点
    DOCS.forEach((d, i) => {
      const hit = topSet.has(i);
      ctx.beginPath();
      ctx.arc(d.x * dim.w, d.y * dim.h, hit ? 7 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = hit ? 'var(--signal)' : 'rgba(233,235,223,0.30)';
      ctx.fillStyle = hit ? '#b8f04d' : 'rgba(233,235,223,0.30)';
      ctx.shadowColor = '#b8f04d'; ctx.shadowBlur = hit ? 12 : 0;
      ctx.fill(); ctx.shadowBlur = 0;
      if (hit) {
        ctx.fillStyle = '#0a0b09';
        ctx.font = 'bold 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(topSet.get(i) + 1), d.x * dim.w, d.y * dim.h);
      }
    });
    // 查询点
    ctx.beginPath();
    ctx.arc(q.x * dim.w, q.y * dim.h, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#6fd7c8';
    ctx.shadowColor = '#6fd7c8'; ctx.shadowBlur = 16;
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#0a0b09';
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Q', q.x * dim.w, q.y * dim.h);

    // 结果列表
    const resEl = document.getElementById('rg-results');
    if (!topk.length) {
      resEl.innerHTML = '<span style="color:var(--red)">（零结果——所有文档分数为 0）</span>';
    } else {
      resEl.innerHTML = topk.map((r, rank) =>
        `<span style="color:var(--signal);font-family:var(--font-mono)">#${rank + 1}</span> ` +
        `<span style="font-family:var(--font-mono);color:var(--paper-dim)">${r.s.toFixed(3)}</span> ${DOCS[r.i].t}`
      ).join('<br>');
    }
    document.getElementById('rg-note').textContent = q.note;
  }

  document.getElementById('rg-q').addEventListener('change', function () { qi = +this.value; render(); });
  document.getElementById('rg-mode').addEventListener('change', function () { mode = this.value; render(); });
  document.getElementById('rg-k').addEventListener('input', function () {
    k = +this.value;
    document.getElementById('rg-k-val').textContent = k;
    render();
  });
  window.addEventListener('resize', () => { dim = size(); render(); });

  render();
}

document.addEventListener('DOMContentLoaded', initRetrievalLab);
