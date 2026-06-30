/* ============================================================
   第 7 章 — Scaling 计算器
   C ≈ 6ND 经验公式 + Chinchilla 20:1 最优配比 + GPU 集群估算。
   内置真实模型预设，拖滑块感受「训练一个大模型要烧多少算力」。
   ============================================================ */

function initScalingLab() {
  const root = document.getElementById('scaling-lab');
  if (!root) return;

  // 真实模型预设（参数量、训练 token 数）
  const PRESETS = [
    { name: 'GPT-2 (2019)',        N: 1.5e9,   D: 21e9 },
    { name: 'GPT-3 (2020)',        N: 175e9,   D: 300e9 },
    { name: 'Chinchilla (2022)',   N: 70e9,    D: 1.4e12 },
    { name: 'LLaMA-3 8B (2024)',   N: 8e9,     D: 15e12 },
    { name: 'DeepSeek-V3 (2024)',  N: 37e9,    D: 14.8e12, note: 'MoE：总 671B，每 token 激活 37B（按激活算 C）' },
  ];

  let N = 8e9, D = 15e12, gpus = 8192, mfu = 0.4;
  const H100_FLOPS = 0.989e15; // bf16 dense peak ≈ 989 TFLOPs

  root.innerHTML = `
    <div class="pg-controls" style="margin-bottom:6px">
      ${PRESETS.map((p, i) => `<button class="secondary" data-sc-preset="${i}">${p.name}</button>`).join('')}
    </div>
    <div class="pg-controls">
      <label>参数量 N <input type="range" id="sc-n" min="8" max="12.3" step="0.05" value="${Math.log10(8e9)}" style="width:180px"> <b id="sc-n-val"></b></label>
      <label>训练数据 D <input type="range" id="sc-d" min="9.5" max="13.6" step="0.05" value="${Math.log10(15e12)}" style="width:180px"> <b id="sc-d-val"></b></label>
      <label>H100 数量 <input type="range" id="sc-g" min="3" max="17" step="1" value="13"> <b id="sc-g-val"></b></label>
    </div>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:8px">
      <span>训练算力 C ≈ 6ND = <b id="sc-c"></b> FLOPs</span>
      <span>Chinchilla 最优数据量 D* = 20N = <b id="sc-dstar"></b> · 当前 D/N = <b id="sc-ratio"></b> → <span id="sc-verdict"></span></span>
      <span>用 <b id="sc-gpus"></b> 张 H100（MFU 40%）：训练约 <b id="sc-days"></b></span>
      <span id="sc-note" style="color:var(--amber)"></span>
    </div>`;

  const fmt = v => {
    if (v >= 1e12) return (v / 1e12).toFixed(1) + 'T';
    if (v >= 1e9)  return (v / 1e9).toFixed(1) + 'B';
    if (v >= 1e6)  return (v / 1e6).toFixed(0) + 'M';
    return v.toFixed(0);
  };
  const fmtC = v => {
    const e = Math.floor(Math.log10(v));
    return (v / 10 ** e).toFixed(2) + '×10' + String(e).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
  };

  function render(note) {
    const C = 6 * N * D;
    const dstar = 20 * N;
    const ratio = D / N;
    const secs = C / (gpus * H100_FLOPS * mfu);
    const days = secs / 86400;

    document.getElementById('sc-n-val').textContent = fmt(N);
    document.getElementById('sc-d-val').textContent = fmt(D) + ' tokens';
    document.getElementById('sc-g-val').textContent = gpus.toLocaleString();
    document.getElementById('sc-c').textContent = fmtC(C);
    document.getElementById('sc-dstar').textContent = fmt(dstar) + ' tokens';
    document.getElementById('sc-ratio').textContent = ratio.toFixed(0) + ':1';
    document.getElementById('sc-gpus').textContent = gpus.toLocaleString();
    document.getElementById('sc-days').textContent = days >= 365 ? (days / 365).toFixed(1) + ' 年' : days >= 1 ? days.toFixed(1) + ' 天' : (days * 24).toFixed(1) + ' 小时';
    const verdictEl = document.getElementById('sc-verdict');
    if (ratio < 10) { verdictEl.textContent = '欠训练（浪费参数，loss 还能降很多）'; verdictEl.style.color = 'var(--red)'; }
    else if (ratio < 60) { verdictEl.textContent = '≈ Chinchilla 训练最优（给定算力下 loss 最低）'; verdictEl.style.color = 'var(--signal)'; }
    else { verdictEl.textContent = '过训练 → 推理最优（多花训练算力换小模型，部署省钱）'; verdictEl.style.color = 'var(--cyan)'; }
    document.getElementById('sc-note').textContent = note || '';
  }

  document.getElementById('sc-n').addEventListener('input', function () { N = 10 ** +this.value; render(); });
  document.getElementById('sc-d').addEventListener('input', function () { D = 10 ** +this.value; render(); });
  document.getElementById('sc-g').addEventListener('input', function () { gpus = 2 ** +this.value; render(); });
  root.querySelectorAll('[data-sc-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = PRESETS[+btn.dataset.scPreset];
      N = p.N; D = p.D;
      document.getElementById('sc-n').value = Math.log10(N);
      document.getElementById('sc-d').value = Math.log10(D);
      render(p.note);
    });
  });

  render();
}

document.addEventListener('DOMContentLoaded', initScalingLab);
