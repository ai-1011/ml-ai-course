/* ============================================================
   第 6 章 — 自注意力步进计算器
   5 个 token，d=4 的玩具维度，真实计算 Q/K/V：
   阶段① QKᵀ 原始分数 → ② ÷√d 缩放 → ③ 因果掩码
   → ④ softmax → ⑤ 输出 = 权重 × V
   步进按钮逐阶段推进，矩阵渲染为数值热图。
   ============================================================ */

function initSelfAttnLab() {
  const root = document.getElementById('sa-lab');
  if (!root) return;

  const TOKENS = ['猫', '坐', '在', '垫子', '上'];
  const N = TOKENS.length, D = 4;

  // 确定性伪随机（LCG）——每次刷新结果一致，便于对照讲解
  let seed = 42;
  const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296 - 0.5;

  // 玩具 embedding 与投影矩阵
  const E = Array.from({ length: N }, () => Array.from({ length: D }, () => rand() * 2));
  const Wq = Array.from({ length: D }, () => Array.from({ length: D }, () => rand()));
  const Wk = Array.from({ length: D }, () => Array.from({ length: D }, () => rand()));
  const Wv = Array.from({ length: D }, () => Array.from({ length: D }, () => rand()));

  const matmul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  const Q = matmul(E, Wq), K = matmul(E, Wk), V = matmul(E, Wv);

  // 阶段计算
  const raw = Q.map(q => K.map(k => q.reduce((s, v, i) => s + v * k[i], 0)));        // QKᵀ
  const scaled = raw.map(r => r.map(v => v / Math.sqrt(D)));                          // ÷√d
  const masked = scaled.map((r, i) => r.map((v, j) => j > i ? -Infinity : v));        // causal
  const soft = masked.map(r => {
    const m = Math.max(...r.filter(v => v !== -Infinity));
    const ex = r.map(v => v === -Infinity ? 0 : Math.exp(v - m));
    const s = ex.reduce((a, b) => a + b, 0);
    return ex.map(e => e / s);
  });
  const out = matmul(soft, V);                                                        // α·V

  let useMask = true;
  const softNoMask = scaled.map(r => {
    const m = Math.max(...r);
    const ex = r.map(v => Math.exp(v - m));
    const s = ex.reduce((a, b) => a + b, 0);
    return ex.map(e => e / s);
  });
  const outNoMask = matmul(softNoMask, V);

  const STAGES = [
    { key: 'raw',    title: '① 原始分数 S = QKᵀ',
      desc: '每个 query 和每个 key 做点积——「我和你有多相关」。注意数值范围很野（±3 以上都有），维度越大会越野。',
      data: () => raw, fmt: v => v.toFixed(2), sym: true },
    { key: 'scaled', title: '② 缩放 S/√d',
      desc: 'd=4，除以 √4=2。点积的方差随维度 d 线性增长，不缩放的话 softmax 会饱和成 one-hot，梯度归零（√d 的由来，见正文推导）。',
      data: () => scaled, fmt: v => v.toFixed(2), sym: true },
    { key: 'masked', title: '③ 因果掩码（GPT 的关键）',
      desc: '把「未来」位置设为 −∞：生成「在」时不许偷看「垫子」。这一步使训练时全句可并行、而每个位置只依赖过去——语言模型的根基。',
      data: () => useMask ? masked : scaled, fmt: v => v === -Infinity ? '−∞' : v.toFixed(2), sym: true },
    { key: 'soft',   title: '④ 注意力权重 α = softmax(每行)',
      desc: '每行变成和为 1 的概率分布（第 2、5 章的 softmax 第三次登场）。被掩码的位置权重恰好为 0。',
      data: () => useMask ? soft : softNoMask, fmt: v => v.toFixed(2), sym: false },
    { key: 'out',    title: '⑤ 输出 = αV：信息的加权搬运',
      desc: '每个 token 的新表示 = 按注意力权重混合所有（可见）token 的 value。「垫子」的输出里已经混入了「猫」「坐」的信息——上下文化完成。列=输出向量的 4 个维度。',
      data: () => useMask ? out : outNoMask, fmt: v => v.toFixed(2), sym: true, isOutput: true },
  ];
  let stage = 0;

  root.innerHTML = `
    <div class="sa-toolbar">
      <button id="sa-prev" class="secondary">◀ 上一步</button>
      <span id="sa-stage-num"></span>
      <button id="sa-next">下一步 ▶</button>
      <label style="margin-left:auto;font-family:var(--font-mono);font-size:12px;color:var(--paper-dim);display:flex;align-items:center;gap:6px">
        <input type="checkbox" id="sa-mask" checked> 因果掩码
      </label>
    </div>
    <div class="sa-title" id="sa-title"></div>
    <p class="pg-hint" id="sa-desc"></p>
    <div id="sa-matrix"></div>`;

  const matBox = root.querySelector('#sa-matrix');

  function heatColor(v, min, max) {
    if (v === -Infinity) return 'rgba(239,123,109,0.25)';
    const t = (v - min) / (max - min + 1e-9);
    return `rgba(184,240,77,${(0.04 + t * 0.5).toFixed(3)})`;
  }

  function render() {
    const st = STAGES[stage];
    root.querySelector('#sa-title').textContent = st.title;
    root.querySelector('#sa-desc').textContent = st.desc;
    root.querySelector('#sa-stage-num').textContent = `${stage + 1} / ${STAGES.length}`;
    root.querySelector('#sa-prev').disabled = stage === 0;
    root.querySelector('#sa-next').disabled = stage === STAGES.length - 1;

    const M = st.data();
    const cols = st.isOutput ? D : N;
    const flat = M.flat().filter(v => v !== -Infinity);
    const min = Math.min(...flat), max = Math.max(...flat);

    let html = `<div class="sa-grid" style="grid-template-columns: 64px repeat(${cols}, 1fr)">`;
    html += `<div class="sa-cell sa-head"></div>`;
    for (let j = 0; j < cols; j++)
      html += `<div class="sa-cell sa-head">${st.isOutput ? 'd' + j : TOKENS[j]}</div>`;
    M.forEach((row, i) => {
      html += `<div class="sa-cell sa-head">${TOKENS[i]}</div>`;
      row.forEach((v, j) => {
        html += `<div class="sa-cell" style="background:${heatColor(v, min, max)}">${st.fmt(v)}</div>`;
      });
    });
    html += '</div>';
    matBox.innerHTML = html;
  }

  root.querySelector('#sa-prev').addEventListener('click', () => { stage = Math.max(0, stage - 1); render(); });
  root.querySelector('#sa-next').addEventListener('click', () => { stage = Math.min(STAGES.length - 1, stage + 1); render(); });
  root.querySelector('#sa-mask').addEventListener('change', function () { useMask = this.checked; render(); });

  render();
}

document.addEventListener('DOMContentLoaded', initSelfAttnLab);
