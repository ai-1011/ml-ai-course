/* ============================================================
   Chapter 6 — Self-Attention Step Calculator
   5 tokens, a toy dimension of d=4, computing Q/K/V for real:
   Stage 1 QKᵀ raw scores -> 2 ÷√d scaling -> 3 causal mask
   -> 4 softmax -> 5 output = weights × V
   The step buttons advance one stage at a time; each matrix is
   rendered as a numeric heatmap.
   ============================================================ */

function initSelfAttnLab() {
  const root = document.getElementById('sa-lab');
  if (!root) return;

  const TOKENS = ['cat', 'sat', 'on', 'the', 'mat'];
  const N = TOKENS.length, D = 4;

  // Deterministic pseudo-random (LCG) — identical results on every refresh, handy for walking through the explanation
  let seed = 42;
  const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296 - 0.5;

  // Toy embeddings and projection matrices
  const E = Array.from({ length: N }, () => Array.from({ length: D }, () => rand() * 2));
  const Wq = Array.from({ length: D }, () => Array.from({ length: D }, () => rand()));
  const Wk = Array.from({ length: D }, () => Array.from({ length: D }, () => rand()));
  const Wv = Array.from({ length: D }, () => Array.from({ length: D }, () => rand()));

  const matmul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  const Q = matmul(E, Wq), K = matmul(E, Wk), V = matmul(E, Wv);

  // Stage-by-stage computation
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
    { key: 'raw',    title: '1. Raw scores S = QKᵀ',
      desc: 'Each query dots with each key — "how relevant am I to you?". Notice how wild the range is (well past ±3); it grows wilder as the dimension increases.',
      data: () => raw, fmt: v => v.toFixed(2), sym: true },
    { key: 'scaled', title: '2. Scaling S/√d',
      desc: 'd=4, so divide by √4=2. The variance of the dot product grows linearly with the dimension d; without scaling, softmax saturates into a one-hot and the gradient vanishes (this is where the √d comes from — see the derivation in the text).',
      data: () => scaled, fmt: v => v.toFixed(2), sym: true },
    { key: 'masked', title: '3. Causal mask (the key to GPT)',
      desc: 'Set every "future" position to −∞: when generating "on" you must not peek at "the". This is what lets the whole sentence train in parallel while each position depends only on the past — the foundation of language models.',
      data: () => useMask ? masked : scaled, fmt: v => v === -Infinity ? '−∞' : v.toFixed(2), sym: true },
    { key: 'soft',   title: '4. Attention weights α = softmax(each row)',
      desc: 'Each row becomes a probability distribution summing to 1 (softmax\'s third appearance, after Chapters 2 and 5). Masked positions get a weight of exactly 0.',
      data: () => useMask ? soft : softNoMask, fmt: v => v.toFixed(2), sym: false },
    { key: 'out',    title: '5. Output = αV: the weighted transport of information',
      desc: 'Each token\'s new representation = a blend of the values of all (visible) tokens, weighted by attention. The output for "mat" already mixes in information from "cat" and "sat" — contextualization complete. Columns = the 4 dimensions of the output vector.',
      data: () => useMask ? out : outNoMask, fmt: v => v.toFixed(2), sym: true, isOutput: true },
  ];
  let stage = 0;

  root.innerHTML = `
    <div class="sa-toolbar">
      <button id="sa-prev" class="secondary">◀ Prev</button>
      <span id="sa-stage-num"></span>
      <button id="sa-next">Next ▶</button>
      <label style="margin-left:auto;font-family:var(--font-mono);font-size:12px;color:var(--paper-dim);display:flex;align-items:center;gap:6px">
        <input type="checkbox" id="sa-mask" checked> Causal mask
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
