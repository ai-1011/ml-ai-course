/* ============================================================
   Chapter 7 — Scaling Calculator
   The C ≈ 6ND rule of thumb + Chinchilla's optimal 20:1 ratio + a
   GPU-cluster estimate. Ships with real-model presets — drag the
   sliders to feel how much compute it takes to train a large model.
   ============================================================ */

function initScalingLab() {
  const root = document.getElementById('scaling-lab');
  if (!root) return;

  // Real-model presets (parameter count, training tokens)
  const PRESETS = [
    { name: 'GPT-2 (2019)',        N: 1.5e9,   D: 21e9 },
    { name: 'GPT-3 (2020)',        N: 175e9,   D: 300e9 },
    { name: 'Chinchilla (2022)',   N: 70e9,    D: 1.4e12 },
    { name: 'LLaMA-3 8B (2024)',   N: 8e9,     D: 15e12 },
    { name: 'DeepSeek-V3 (2024)',  N: 37e9,    D: 14.8e12, note: 'MoE: 671B total, 37B activated per token (C computed on the activated params)' },
  ];

  let N = 8e9, D = 15e12, gpus = 8192, mfu = 0.4;
  const H100_FLOPS = 0.989e15; // bf16 dense peak ≈ 989 TFLOPs

  root.innerHTML = `
    <div class="pg-controls" style="margin-bottom:6px">
      ${PRESETS.map((p, i) => `<button class="secondary" data-sc-preset="${i}">${p.name}</button>`).join('')}
    </div>
    <div class="pg-controls">
      <label>Params N <input type="range" id="sc-n" min="8" max="12.3" step="0.05" value="${Math.log10(8e9)}" style="width:180px"> <b id="sc-n-val"></b></label>
      <label>Training data D <input type="range" id="sc-d" min="9.5" max="13.6" step="0.05" value="${Math.log10(15e12)}" style="width:180px"> <b id="sc-d-val"></b></label>
      <label>H100 count <input type="range" id="sc-g" min="3" max="17" step="1" value="13"> <b id="sc-g-val"></b></label>
    </div>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:8px">
      <span>Training compute C ≈ 6ND = <b id="sc-c"></b> FLOPs</span>
      <span>Chinchilla-optimal data D* = 20N = <b id="sc-dstar"></b> · current D/N = <b id="sc-ratio"></b> → <span id="sc-verdict"></span></span>
      <span>On <b id="sc-gpus"></b> H100s (MFU 40%): about <b id="sc-days"></b> to train</span>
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
    document.getElementById('sc-days').textContent = days >= 365 ? (days / 365).toFixed(1) + ' yr' : days >= 1 ? days.toFixed(1) + ' days' : (days * 24).toFixed(1) + ' hr';
    const verdictEl = document.getElementById('sc-verdict');
    if (ratio < 10) { verdictEl.textContent = 'Undertrained (wasted params; loss could still drop a lot)'; verdictEl.style.color = 'var(--red)'; }
    else if (ratio < 60) { verdictEl.textContent = '≈ Chinchilla training-optimal (lowest loss for the given compute)'; verdictEl.style.color = 'var(--signal)'; }
    else { verdictEl.textContent = 'Overtrained → inference-optimal (spend more training compute for a smaller model, cheaper to deploy)'; verdictEl.style.color = 'var(--cyan)'; }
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
