/* ============================================================
   第 8 章 — LoRA 计算器
   选基座 → 拖秩 r → 勾目标模块，实时计算：
   可训练参数量、占全量比例、三种方式的训练显存估算、
   以及「这台机器装不装得下」的判定。
   ============================================================ */

function initLoraLab() {
  const root = document.getElementById('lora-lab');
  if (!root) return;

  // 简化的模型骨架（d=隐藏维, L=层数, ffn=FFN中间维倍数, N=总参数）
  const MODELS = [
    { name: 'Qwen3-4B',    d: 2560, L: 36, ffnX: 3.7, N: 4e9 },
    { name: 'LLaMA-3 8B',  d: 4096, L: 32, ffnX: 3.5, N: 8e9 },
    { name: 'Qwen3-14B',   d: 5120, L: 40, ffnX: 3.4, N: 14e9 },
    { name: 'Qwen3-32B',   d: 5120, L: 64, ffnX: 5.0, N: 32e9 },
    { name: 'LLaMA-3 70B', d: 8192, L: 80, ffnX: 3.5, N: 70e9 },
  ];
  let mi = 1, r = 16, useAttn = true, useMlp = false;

  const HW = [
    { name: 'RTX 4090 (24G)', gb: 24 },
    { name: 'Mac Studio 64G', gb: 64 * 0.75 },     // 统一内存留 25% 给系统
    { name: 'A100/H100 80G', gb: 80 },
    { name: 'Mac Studio 512G', gb: 512 * 0.8 },
  ];

  root.innerHTML = `
    <div class="pg-controls">
      <label>基座 <select id="lr-model">${MODELS.map((m, i) => `<option value="${i}" ${i===1?'selected':''}>${m.name}</option>`).join('')}</select></label>
      <label>秩 r <input type="range" id="lr-r" min="2" max="7" step="1" value="4"> <b id="lr-r-val">16</b></label>
      <label style="gap:4px"><input type="checkbox" id="lr-attn" checked> 注意力 (Q,K,V,O)</label>
      <label style="gap:4px"><input type="checkbox" id="lr-mlp"> MLP (gate,up,down)</label>
    </div>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:8px">
      <span>LoRA 可训练参数：<b id="lr-train"></b>（全量的 <b id="lr-pct"></b>）</span>
      <span>训练显存估算 — 全量微调：<b id="lr-mem-full"></b> · LoRA：<b id="lr-mem-lora"></b> · QLoRA：<b id="lr-mem-qlora"></b></span>
      <span id="lr-verdicts" style="line-height:2"></span>
    </div>`;

  const fmt = v => v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : (v / 1e3).toFixed(0) + 'K';

  function calc() {
    const m = MODELS[mi];
    // 每层目标矩阵的 (d_in + d_out) 之和
    let dims = 0;
    if (useAttn) dims += 4 * (m.d + m.d);                       // Q K V O
    if (useMlp)  dims += 2 * (m.d + m.ffnX * m.d) + (m.ffnX * m.d + m.d); // gate up down
    const trainable = r * dims * m.L;

    // 显存（训练，粗估，batch/激活另计约 +10-20%，此处给权重侧账目）
    // 全量: bf16 权重2 + 梯度2 + Adam fp32 两个矩8 ≈ 12 字节/参数（fp32 master 另+4，取 14）
    const memFull = m.N * 14 / 2 ** 30;
    // LoRA: 冻结权重 bf16 2字节 + 可训练×14
    const memLora = (m.N * 2 + trainable * 14) / 2 ** 30;
    // QLoRA: 权重 NF4 ≈0.55字节 + 可训练×14
    const memQlora = (m.N * 0.55 + trainable * 14) / 2 ** 30;

    document.getElementById('lr-train').textContent = fmt(trainable);
    document.getElementById('lr-pct').textContent = (trainable / m.N * 100).toFixed(2) + '%';
    document.getElementById('lr-mem-full').textContent = memFull.toFixed(0) + ' GB';
    document.getElementById('lr-mem-lora').textContent = memLora.toFixed(1) + ' GB';
    document.getElementById('lr-mem-qlora').textContent = memQlora.toFixed(1) + ' GB';

    const v = HW.map(hw => {
      const ok = x => x <= hw.gb;
      const tag = (label, mem) => `<span style="color:${ok(mem) ? 'var(--signal)' : 'var(--red)'}">${label}${ok(mem) ? '✓' : '✗'}</span>`;
      return `<span style="color:var(--paper-dim)">${hw.name}:</span> ${tag('全量', memFull)} ${tag('LoRA', memLora)} ${tag('QLoRA', memQlora)}`;
    }).join('<br>');
    document.getElementById('lr-verdicts').innerHTML = v;
  }

  document.getElementById('lr-model').addEventListener('change', function () { mi = +this.value; calc(); });
  document.getElementById('lr-r').addEventListener('input', function () {
    r = 2 ** +this.value;
    document.getElementById('lr-r-val').textContent = r;
    calc();
  });
  document.getElementById('lr-attn').addEventListener('change', function () { useAttn = this.checked; calc(); });
  document.getElementById('lr-mlp').addEventListener('change', function () { useMlp = this.checked; calc(); });

  calc();
}

document.addEventListener('DOMContentLoaded', initLoraLab);
