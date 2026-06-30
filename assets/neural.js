/* ============================================================
   Chapter 3 — Neural Network Playground
   A 2-H-1 MLP trained in the browser with real backpropagation,
   rendering the evolving decision boundary and the loss curve live.
   See it for yourself: H=1 can't solve XOR, while H≥2 can "fold"
   the space apart.
   ============================================================ */

function initNeuralPlayground() {
  const canvas = document.getElementById('nn-canvas');
  if (!canvas) return;
  const lossCanvas = document.getElementById('nn-loss');
  const ctx = canvas.getContext('2d');
  const lctx = lossCanvas.getContext('2d');
  const DPR = window.devicePixelRatio || 1;

  function size(c, ratio) {
    const w = c.clientWidth, h = c.dataset.h ? +c.dataset.h : Math.round(w * ratio);
    c.width = w * DPR; c.height = h * DPR; c.style.height = h + 'px';
    c.getContext('2d').setTransform(DPR, 0, 0, DPR, 0, 0);
    return { w, h };
  }
  let dim = size(canvas, 0.6), ldim = size(lossCanvas, 0);

  const C0 = '#b8f04d', C1 = '#c792ea';
  const C0bg = 'rgba(184,240,77,0.16)', C1bg = 'rgba(199,146,234,0.16)';

  // ---------- Data ----------
  let points = [];
  const R = () => Math.random();
  function gauss(cx, cy, s, c, n) {
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(-2 * Math.log(R() + 1e-9)) * s;
      points.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, c });
    }
  }
  const presets = {
    xor() { points = []; gauss(0.28,0.28,0.07,0,14); gauss(0.72,0.72,0.07,0,14); gauss(0.28,0.72,0.07,1,14); gauss(0.72,0.28,0.07,1,14); },
    circle() { points = []; gauss(0.5,0.5,0.08,0,24);
      for (let i = 0; i < 28; i++) { const a = R()*Math.PI*2, r = 0.31+(R()-0.5)*0.06;
        points.push({ x: 0.5+Math.cos(a)*r, y: 0.5+Math.sin(a)*r, c: 1 }); } },
    spiral() { points = [];
      for (let c = 0; c < 2; c++) for (let i = 0; i < 35; i++) {
        const t = i / 35 * 2.4 * Math.PI + (c ? Math.PI : 0), r = 0.04 + i / 35 * 0.36;
        points.push({ x: 0.5 + Math.cos(t)*r + (R()-0.5)*0.02, y: 0.5 + Math.sin(t)*r + (R()-0.5)*0.02, c });
      } },
  };

  // ---------- Model: 2 - H - 1 ----------
  let H = 4, act = 'tanh', lr = 0.5, running = false, epoch = 0;
  let W1, b1, W2, b2;             // W1: H×2, b1: H, W2: H, b2: scalar
  let lossHist = [];

  const ACT = {
    tanh:    { f: z => Math.tanh(z),                df: (z, a) => 1 - a * a },
    relu:    { f: z => Math.max(0, z),              df: (z, a) => z > 0 ? 1 : 0 },
    sigmoid: { f: z => 1 / (1 + Math.exp(-z)),      df: (z, a) => a * (1 - a) },
  };
  const sig = z => 1 / (1 + Math.exp(-z));

  function reset() {
    // Small random init, He/Xavier style — what if it were all zeros? See "the symmetry catastrophe" in the text
    W1 = Array.from({ length: H }, () => [(R()-0.5)*2, (R()-0.5)*2]);
    b1 = Array.from({ length: H }, () => 0);
    W2 = Array.from({ length: H }, () => (R()-0.5)*2);
    b2 = 0;
    epoch = 0; lossHist = [];
  }

  function forward(x, y) {
    const z1 = [], a1 = [];
    for (let h = 0; h < H; h++) {
      z1[h] = W1[h][0]*x + W1[h][1]*y + b1[h];
      a1[h] = ACT[act].f(z1[h]);
    }
    let z2 = b2;
    for (let h = 0; h < H; h++) z2 += W2[h] * a1[h];
    return { z1, a1, p: sig(z2) };
  }

  function trainStep() {
    if (!points.length) return;
    const gW1 = W1.map(() => [0, 0]), gb1 = b1.map(() => 0);
    const gW2 = W2.map(() => 0); let gb2 = 0, L = 0;
    for (const pt of points) {
      const { z1, a1, p } = forward(pt.x, pt.y);
      L += -(pt.c * Math.log(p + 1e-9) + (1 - pt.c) * Math.log(1 - p + 1e-9));
      const dz2 = p - pt.c;                      // output layer: the error (the gift of cross-entropy + sigmoid)
      gb2 += dz2;
      for (let h = 0; h < H; h++) {
        gW2[h] += dz2 * a1[h];                   // ∂L/∂W2 = δ₂ · a1
        const dz1 = dz2 * W2[h] * ACT[act].df(z1[h], a1[h]);  // δ₁ = δ₂·W2·act'
        gW1[h][0] += dz1 * pt.x; gW1[h][1] += dz1 * pt.y;     // ∂L/∂W1 = δ₁ · x
        gb1[h] += dz1;
      }
    }
    const n = points.length;
    for (let h = 0; h < H; h++) {
      W1[h][0] -= lr * gW1[h][0] / n; W1[h][1] -= lr * gW1[h][1] / n;
      b1[h] -= lr * gb1[h] / n; W2[h] -= lr * gW2[h] / n;
    }
    b2 -= lr * gb2 / n;
    epoch++;
    lossHist.push(L / n);
    if (lossHist.length > 500) lossHist.shift();
  }

  // ---------- Render ----------
  function draw() {
    ctx.clearRect(0, 0, dim.w, dim.h);
    const cell = 7;
    for (let px = 0; px < dim.w; px += cell)
      for (let py = 0; py < dim.h; py += cell) {
        const { p } = forward(px / dim.w, 1 - py / dim.h);
        // Probability-gradient fill: the closer to 0.5, the more transparent — revealing the model's "zone of hesitation"
        const conf = Math.abs(p - 0.5) * 2;
        ctx.fillStyle = p > 0.5
          ? `rgba(199,146,234,${0.05 + conf * 0.18})`
          : `rgba(184,240,77,${0.05 + conf * 0.18})`;
        ctx.fillRect(px, py, cell, cell);
      }
    for (const pt of points) {
      ctx.beginPath();
      ctx.arc(pt.x * dim.w, (1 - pt.y) * dim.h, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = pt.c ? C1 : C0;
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,11,9,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    // Loss curve
    lctx.clearRect(0, 0, ldim.w, ldim.h);
    lctx.fillStyle = 'rgba(233,235,223,0.4)';
    lctx.font = '12px "IBM Plex Mono", monospace'; lctx.textAlign = 'left';
    lctx.fillText('Cross-entropy loss', 10, 16);
    if (lossHist.length > 1) {
      const maxL = Math.max(...lossHist, 1e-9);
      lctx.strokeStyle = '#f0b94d'; lctx.lineWidth = 2;
      lctx.beginPath();
      lossHist.forEach((l, i) => {
        const x = i / (lossHist.length - 1) * (ldim.w - 20) + 10;
        const y = ldim.h - 10 - (l / maxL) * (ldim.h - 34);
        i === 0 ? lctx.moveTo(x, y) : lctx.lineTo(x, y);
      });
      lctx.stroke();
    }
    // Readout
    const acc = points.length
      ? points.filter(pt => (forward(pt.x, pt.y).p > 0.5 ? 1 : 0) === pt.c).length / points.length
      : 0;
    document.getElementById('nn-epoch').textContent = epoch;
    document.getElementById('nn-lossv').textContent = lossHist.length ? lossHist[lossHist.length-1].toFixed(4) : '—';
    document.getElementById('nn-acc').textContent = points.length ? (acc * 100).toFixed(1) + '%' : '—';
    document.getElementById('nn-params').textContent = H * 2 + H + H + 1;
  }

  function frame() {
    if (running) for (let i = 0; i < 10; i++) trainStep();
    draw();
    requestAnimationFrame(frame);
  }

  // ---------- Controls ----------
  document.getElementById('nn-run').addEventListener('click', function () {
    running = !running;
    this.textContent = running ? '⏸ Pause' : '▶ Train';
  });
  document.getElementById('nn-reset').addEventListener('click', reset);
  document.getElementById('nn-h').addEventListener('input', function () {
    H = +this.value;
    document.getElementById('nn-h-val').textContent = H;
    reset();
  });
  document.getElementById('nn-act').addEventListener('change', function () { act = this.value; reset(); });
  document.getElementById('nn-lr').addEventListener('input', function () {
    lr = Math.pow(10, +this.value);
    document.getElementById('nn-lr-val').textContent = lr.toFixed(2);
  });
  document.getElementById('nn-preset').addEventListener('change', function () {
    if (presets[this.value]) { presets[this.value](); reset(); }
    this.value = '';
  });
  canvas.addEventListener('click', e => {
    const r = canvas.getBoundingClientRect();
    const cls = e.shiftKey ? 1 : (e.altKey ? 1 : null);
    // Click to add a green point, Shift+click to add a purple one
    points.push({ x: (e.clientX - r.left)/r.width, y: 1 - (e.clientY - r.top)/r.height, c: e.shiftKey ? 1 : 0 });
  });
  window.addEventListener('resize', () => { dim = size(canvas, 0.6); ldim = size(lossCanvas, 0); });

  presets.xor();
  reset();
  frame();
}

document.addEventListener('DOMContentLoaded', initNeuralPlayground);
