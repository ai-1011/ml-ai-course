/* ============================================================
   Chapter 8 — LoRA Calculator
   Pick a base model -> drag rank r -> check target modules, and
   compute in real time: trainable parameter count, its fraction of
   the full model, training-VRAM estimates for three methods, and
   the verdict on whether a given machine can fit it.
   ============================================================ */

function initLoraLab() {
  const root = document.getElementById('lora-lab');
  if (!root) return;

  // Simplified model skeleton (d = hidden dim, L = number of layers, ffn = FFN intermediate-dim multiplier, N = total params)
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
    { name: 'Mac Studio 64G', gb: 64 * 0.75 },     // reserve 25% of unified memory for the system
    { name: 'A100/H100 80G', gb: 80 },
    { name: 'Mac Studio 512G', gb: 512 * 0.8 },
  ];

  root.innerHTML = `
    <div class="pg-controls">
      <label>Base <select id="lr-model">${MODELS.map((m, i) => `<option value="${i}" ${i===1?'selected':''}>${m.name}</option>`).join('')}</select></label>
      <label>Rank r <input type="range" id="lr-r" min="2" max="7" step="1" value="4"> <b id="lr-r-val">16</b></label>
      <label style="gap:4px"><input type="checkbox" id="lr-attn" checked> Attention (Q,K,V,O)</label>
      <label style="gap:4px"><input type="checkbox" id="lr-mlp"> MLP (gate,up,down)</label>
    </div>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:8px">
      <span>LoRA trainable params: <b id="lr-train"></b> (<b id="lr-pct"></b> of full model)</span>
      <span>Training-VRAM estimate — Full fine-tune: <b id="lr-mem-full"></b> · LoRA: <b id="lr-mem-lora"></b> · QLoRA: <b id="lr-mem-qlora"></b></span>
      <span id="lr-verdicts" style="line-height:2"></span>
    </div>`;

  const fmt = v => v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : (v / 1e3).toFixed(0) + 'K';

  function calc() {
    const m = MODELS[mi];
    // Sum of (d_in + d_out) over the target matrices in each layer
    let dims = 0;
    if (useAttn) dims += 4 * (m.d + m.d);                       // Q K V O
    if (useMlp)  dims += 2 * (m.d + m.ffnX * m.d) + (m.ffnX * m.d + m.d); // gate up down
    const trainable = r * dims * m.L;

    // VRAM (training, rough estimate; batch/activations add ~+10-20% on top — here we account for the weight side)
    // Full: bf16 weights 2 + gradients 2 + Adam fp32 two moments 8 ≈ 12 bytes/param (fp32 master adds +4, take 14)
    const memFull = m.N * 14 / 2 ** 30;
    // LoRA: frozen weights bf16 2 bytes + trainable x 14
    const memLora = (m.N * 2 + trainable * 14) / 2 ** 30;
    // QLoRA: weights NF4 ≈ 0.55 bytes + trainable x 14
    const memQlora = (m.N * 0.55 + trainable * 14) / 2 ** 30;

    document.getElementById('lr-train').textContent = fmt(trainable);
    document.getElementById('lr-pct').textContent = (trainable / m.N * 100).toFixed(2) + '%';
    document.getElementById('lr-mem-full').textContent = memFull.toFixed(0) + ' GB';
    document.getElementById('lr-mem-lora').textContent = memLora.toFixed(1) + ' GB';
    document.getElementById('lr-mem-qlora').textContent = memQlora.toFixed(1) + ' GB';

    const v = HW.map(hw => {
      const ok = x => x <= hw.gb;
      const tag = (label, mem) => `<span style="color:${ok(mem) ? 'var(--signal)' : 'var(--red)'}">${label}${ok(mem) ? '✓' : '✗'}</span>`;
      return `<span style="color:var(--paper-dim)">${hw.name}:</span> ${tag('Full', memFull)} ${tag('LoRA', memLora)} ${tag('QLoRA', memQlora)}`;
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
