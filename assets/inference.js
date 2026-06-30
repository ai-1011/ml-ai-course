/* ============================================================
   Chapter 9 — Two labs
   ① KV cache memory calculator: model × context × concurrency → memory budget
   ② Product inference cost estimator: usage funnel × cache hit rate × model tier → monthly cost
   ============================================================ */

// ---------- ① KV cache calculator ----------
function initKvLab() {
  const root = document.getElementById('kv-lab');
  if (!root) return;

  // bytes/token = 2(K,V) × L × n_kv × d_head × 2(bf16)
  const MODELS = [
    { name: 'LLaMA-3 8B (GQA, 8 KV heads)',   L: 32, kv: 8,  dh: 128, note: '' },
    { name: 'LLaMA-3 70B (GQA, 8 KV heads)',  L: 80, kv: 8,  dh: 128, note: '' },
    { name: 'GPT-3-style 175B (MHA, full heads)', L: 96, kv: 96, dh: 128, note: 'MHA doesn\'t reduce KV heads — compare against GQA to see the gap' },
    { name: 'DeepSeek-V3 (MLA compression)',     L: 61, kv: 1,  dh: 576, note: 'MLA: KV is compressed into a 576-dim latent vector per layer (from ~538KB/token down to 34KB); covered in detail in the video' },
  ];
  let mi = 0, ctx = 8192, batch = 8, gpu = 80;

  root.innerHTML = `
    <div class="pg-controls">
      <label>Model <select id="kv-m">${MODELS.map((m, i) => `<option value="${i}">${m.name}</option>`).join('')}</select></label>
      <label>Context <input type="range" id="kv-ctx" min="10" max="17" step="1" value="13"> <b id="kv-ctx-val">8K</b></label>
      <label>Concurrency <input type="range" id="kv-b" min="0" max="7" step="1" value="3"> <b id="kv-b-val">8</b></label>
      <label>VRAM <select id="kv-gpu"><option value="24">24G (4090)</option><option value="80" selected>80G (H100)</option><option value="192">192G (B200)</option></select></label>
    </div>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:8px">
      <span>KV per token: <b id="kv-pt"></b> · single sequence (full context): <b id="kv-seq"></b></span>
      <span>Total KV cache at this concurrency: <b id="kv-total"></b> (weights counted separately: <b id="kv-w"></b>)</span>
      <span id="kv-verdict"></span>
      <span id="kv-note" style="color:var(--amber)"></span>
    </div>`;

  const fmtB = b => b >= 2**30 ? (b / 2**30).toFixed(1) + ' GB' : (b / 2**20).toFixed(0) + ' MB';

  function calc() {
    const m = MODELS[mi];
    const perTok = 2 * m.L * m.kv * m.dh * 2;
    const perSeq = perTok * ctx;
    const total = perSeq * batch;
    // Rough weight estimate: 8B→16G bf16 / 70B→140G / 175B→350G / V3 37B active→int4≈19G? bf16 total params are too large, so add a quantization note
    const wGB = [16, 140, 350, 38][mi];
    document.getElementById('kv-pt').textContent = (perTok / 1024).toFixed(0) + ' KB';
    document.getElementById('kv-seq').textContent = fmtB(perSeq);
    document.getElementById('kv-total').textContent = fmtB(total);
    document.getElementById('kv-w').textContent = wGB + ' GB' + (mi === 3 ? ' (rough estimate of the int4-quantized active part)' : ' (bf16)');
    const totalGB = total / 2**30 + wGB;
    const v = document.getElementById('kv-verdict');
    if (totalGB <= gpu) {
      v.innerHTML = `<span style="color:var(--signal)">✓ Weights + KV ≈ ${totalGB.toFixed(0)}GB, fits on a single ${gpu}GB GPU</span>`;
    } else {
      v.innerHTML = `<span style="color:var(--red)">✗ Weights + KV ≈ ${totalGB.toFixed(0)}GB, exceeds ${gpu}GB — lower concurrency / quantize KV / switch to a GQA·MLA model / use multiple GPUs</span>`;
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

// ---------- ② Product inference cost estimator ----------
function initCostLab() {
  const root = document.getElementById('cost-lab');
  if (!root) return;

  // Price $/M tokens: [input, cached input, output]
  const TIERS = [
    { name: 'Flagship model API',       pi: 3.0,  pc: 0.30, po: 15.0 },
    { name: 'Flash-tier API',           pi: 0.10, pc: 0.025, po: 0.40 },
    { name: 'Self-hosted fine-tuned small model (8B)', pi: 0.015, pc: 0.015, po: 0.06 },
  ];
  let dau = 100000, consumes = 20, remixN = 100, pgcN = 1000, hit = 70;
  const TOK_IN = 2400, TOK_OUT = 700;   // per generation: template + assets input / JSON output

  root.innerHTML = `
    <div class="pg-controls">
      <label>DAU <input type="range" id="ct-dau" min="3" max="7" step="0.5" value="5" style="width:150px"> <b id="ct-dau-val"></b></label>
      <label>Content consumed per user/day <input type="range" id="ct-c" min="5" max="60" step="5" value="20"> <b id="ct-c-val">20</b> times</label>
      <label>Remix rate 1/<input type="range" id="ct-r" min="1" max="3" step="0.25" value="2" style="width:110px"> <b id="ct-r-val">100</b></label>
      <label>PGC rate 1/<input type="range" id="ct-p" min="2" max="4" step="0.25" value="3" style="width:110px"> <b id="ct-p-val">1000</b></label>
      <label>Cache hit rate <input type="range" id="ct-h" min="0" max="95" step="5" value="70"> <b id="ct-h-val">70%</b></label>
    </div>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:8px">
      <span>Generations per day = DAU × consumption × (remix rate + PGC rate) = <b id="ct-gens"></b> /day (consumption itself reads ready-made content, zero generation cost)</span>
      <span id="ct-table" style="line-height:2.1;width:100%"></span>
      <span style="color:var(--paper-dim)">Each generation counted as ${TOK_IN} input tok (template + assets, cacheable) + ${TOK_OUT} output tok · cache-hit portion billed at the cached price</span>
    </div>`;

  function calc() {
    const gens = dau * consumes * (1 / remixN + 1 / pgcN);
    const inTok = gens * TOK_IN * 30, outTok = gens * TOK_OUT * 30; // monthly
    const h = hit / 100;
    document.getElementById('ct-gens').textContent = gens >= 1e6 ? (gens / 1e6).toFixed(2) + 'M' : Math.round(gens).toLocaleString();
    const rows = TIERS.map(t => {
      const cost = (inTok * (1 - h) * t.pi + inTok * h * t.pc + outTok * t.po) / 1e6;
      const per = cost / (dau * 30) * 1000;  // per 1K DAU·day
      const c = cost < 1000 ? 'var(--signal)' : cost < 20000 ? 'var(--amber)' : 'var(--red)';
      return `<span style="color:var(--paper-dim)">${t.name}: </span><b style="color:${c}">$${cost >= 1000 ? (cost/1000).toFixed(1) + 'K' : cost.toFixed(0)}/mo</b> <span style="color:var(--paper-dim)">($${per.toFixed(3)}/1K DAU·day)</span>`;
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
