/* ============================================================
   第 9 章 — 两个实验室
   ① KV cache 显存计算器：模型×上下文×并发 → 显存账
   ② 产品推理成本估算器：用量漏斗×缓存命中率×模型档位 → 月成本
   ============================================================ */

// ---------- ① KV cache 计算器 ----------
function initKvLab() {
  const root = document.getElementById('kv-lab');
  if (!root) return;

  // bytes/token = 2(K,V) × L × n_kv × d_head × 2(bf16)
  const MODELS = [
    { name: 'LLaMA-3 8B（GQA, 8 kv头）',   L: 32, kv: 8,  dh: 128, note: '' },
    { name: 'LLaMA-3 70B（GQA, 8 kv头）',  L: 80, kv: 8,  dh: 128, note: '' },
    { name: 'GPT-3 风格 175B（MHA 全头）', L: 96, kv: 96, dh: 128, note: 'MHA 不省 KV 头——对比 GQA 看差距' },
    { name: 'DeepSeek-V3（MLA 压缩）',     L: 61, kv: 1,  dh: 576, note: 'MLA：KV 压成每层 576 维潜向量（538KB/token 级→34KB），视频详讲' },
  ];
  let mi = 0, ctx = 8192, batch = 8, gpu = 80;

  root.innerHTML = `
    <div class="pg-controls">
      <label>模型 <select id="kv-m">${MODELS.map((m, i) => `<option value="${i}">${m.name}</option>`).join('')}</select></label>
      <label>上下文 <input type="range" id="kv-ctx" min="10" max="17" step="1" value="13"> <b id="kv-ctx-val">8K</b></label>
      <label>并发数 <input type="range" id="kv-b" min="0" max="7" step="1" value="3"> <b id="kv-b-val">8</b></label>
      <label>显存 <select id="kv-gpu"><option value="24">24G (4090)</option><option value="80" selected>80G (H100)</option><option value="192">192G (B200)</option></select></label>
    </div>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:8px">
      <span>每 token KV：<b id="kv-pt"></b> · 单条序列（满上下文）：<b id="kv-seq"></b></span>
      <span>该并发下 KV cache 总占用：<b id="kv-total"></b>（权重另算：<b id="kv-w"></b>）</span>
      <span id="kv-verdict"></span>
      <span id="kv-note" style="color:var(--amber)"></span>
    </div>`;

  const fmtB = b => b >= 2**30 ? (b / 2**30).toFixed(1) + ' GB' : (b / 2**20).toFixed(0) + ' MB';

  function calc() {
    const m = MODELS[mi];
    const perTok = 2 * m.L * m.kv * m.dh * 2;
    const perSeq = perTok * ctx;
    const total = perSeq * batch;
    // 权重粗估：8B→16G bf16 / 70B→140G / 175B→350G / V3 激活37B→int4≈19G? 用 bf16 总参数过大，给量化注记
    const wGB = [16, 140, 350, 38][mi];
    document.getElementById('kv-pt').textContent = (perTok / 1024).toFixed(0) + ' KB';
    document.getElementById('kv-seq').textContent = fmtB(perSeq);
    document.getElementById('kv-total').textContent = fmtB(total);
    document.getElementById('kv-w').textContent = wGB + ' GB' + (mi === 3 ? '（int4 量化的激活部分粗估）' : '（bf16）');
    const totalGB = total / 2**30 + wGB;
    const v = document.getElementById('kv-verdict');
    if (totalGB <= gpu) {
      v.innerHTML = `<span style="color:var(--signal)">✓ 权重+KV ≈ ${totalGB.toFixed(0)}GB，单卡 ${gpu}GB 装得下</span>`;
    } else {
      v.innerHTML = `<span style="color:var(--red)">✗ 权重+KV ≈ ${totalGB.toFixed(0)}GB，超出 ${gpu}GB —— 降并发/量化 KV/换 GQA·MLA 模型/多卡</span>`;
    }
    document.getElementById('kv-note').textContent = m.note;
  }
  document.getElementById('kv-m').addEventListener('change', function () { mi = +this.value; calc(); });
  document.getElementById('kv-ctx').addEventListener('input', function () {
    ctx = 2 ** +this.value;
    document.getElementById('kv-ctx-val').textContent = ctx >= 1024 ? (ctx / 1024) + 'K' : ctx;
    calc();
  });
  document.getElementById('kv-b').addEventListener('input', function () {
    batch = 2 ** +this.value;
    document.getElementById('kv-b-val').textContent = batch;
    calc();
  });
  document.getElementById('kv-gpu').addEventListener('change', function () { gpu = +this.value; calc(); });
  calc();
}

// ---------- ② 产品推理成本估算器 ----------
function initCostLab() {
  const root = document.getElementById('cost-lab');
  if (!root) return;

  // 价格 $/M token：[input, cached input, output]
  const TIERS = [
    { name: '旗舰模型 API',       pi: 3.0,  pc: 0.30, po: 15.0 },
    { name: 'Flash 级 API',       pi: 0.10, pc: 0.025, po: 0.40 },
    { name: '自托管微调小模型(8B)', pi: 0.015, pc: 0.015, po: 0.06 },
  ];
  let dau = 100000, consumes = 20, remixN = 100, pgcN = 1000, hit = 70;
  const TOK_IN = 2400, TOK_OUT = 700;   // 单次生成：模板+素材输入 / JSON 输出

  root.innerHTML = `
    <div class="pg-controls">
      <label>日活 DAU <input type="range" id="ct-dau" min="3" max="7" step="0.5" value="5" style="width:150px"> <b id="ct-dau-val"></b></label>
      <label>人均日消费内容 <input type="range" id="ct-c" min="5" max="60" step="5" value="20"> <b id="ct-c-val">20</b> 次</label>
      <label>remix 率 1/<input type="range" id="ct-r" min="1" max="3" step="0.25" value="2" style="width:110px"> <b id="ct-r-val">100</b></label>
      <label>PGC 率 1/<input type="range" id="ct-p" min="2" max="4" step="0.25" value="3" style="width:110px"> <b id="ct-p-val">1000</b></label>
      <label>缓存命中率 <input type="range" id="ct-h" min="0" max="95" step="5" value="70"> <b id="ct-h-val">70%</b></label>
    </div>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:8px">
      <span>日生成次数 = DAU × 消费 × (remix率 + PGC率) = <b id="ct-gens"></b> 次/天（消费本身读现成内容，零生成成本）</span>
      <span id="ct-table" style="line-height:2.1;width:100%"></span>
      <span style="color:var(--paper-dim)">单次生成按输入 ${TOK_IN} tok（模板+素材，可缓存）+ 输出 ${TOK_OUT} tok 计 · 缓存命中部分按 cached 价计费</span>
    </div>`;

  function calc() {
    const gens = dau * consumes * (1 / remixN + 1 / pgcN);
    const inTok = gens * TOK_IN * 30, outTok = gens * TOK_OUT * 30; // 月
    const h = hit / 100;
    document.getElementById('ct-gens').textContent = gens >= 1e6 ? (gens / 1e6).toFixed(2) + 'M' : Math.round(gens).toLocaleString();
    const rows = TIERS.map(t => {
      const cost = (inTok * (1 - h) * t.pi + inTok * h * t.pc + outTok * t.po) / 1e6;
      const per = cost / (dau * 30) * 1000;  // 每千 DAU·日
      const c = cost < 1000 ? 'var(--signal)' : cost < 20000 ? 'var(--amber)' : 'var(--red)';
      return `<span style="color:var(--paper-dim)">${t.name}：</span><b style="color:${c}">$${cost >= 1000 ? (cost/1000).toFixed(1) + 'K' : cost.toFixed(0)}/月</b> <span style="color:var(--paper-dim)">（$${per.toFixed(3)}/千DAU日）</span>`;
    }).join('<br>');
    document.getElementById('ct-table').innerHTML = rows;
  }
  const bind = (id, fn) => document.getElementById(id).addEventListener('input', function () { fn(+this.value); calc(); });
  bind('ct-dau', v => { dau = Math.round(10 ** v); document.getElementById('ct-dau-val').textContent = dau >= 1e6 ? (dau/1e6) + 'M' : (dau/1000) + 'K'; });
  bind('ct-c', v => { consumes = v; document.getElementById('ct-c-val').textContent = v; });
  bind('ct-r', v => { remixN = Math.round(10 ** v); document.getElementById('ct-r-val').textContent = remixN; });
  bind('ct-p', v => { pgcN = Math.round(10 ** v); document.getElementById('ct-p-val').textContent = pgcN; });
  bind('ct-h', v => { hit = v; document.getElementById('ct-h-val').textContent = v + '%'; });
  document.getElementById('ct-dau-val').textContent = '100K';
  calc();
}

document.addEventListener('DOMContentLoaded', () => { initKvLab(); initCostLab(); });
