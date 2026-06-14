/* ============================================================
   第 2 章 — 决策边界实验室
   三个分类器在同一画布上对决：逻辑回归（线性边界）、
   kNN（局部投票）、决策树（轴对齐矩形切分）。
   点击放点（两类切换）、预设数据集、参数滑块、实时决策区域渲染。
   ============================================================ */

function initBoundaryPlayground() {
  const canvas = document.getElementById('bd-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const DPR = window.devicePixelRatio || 1;

  function size() {
    const w = canvas.clientWidth, h = Math.round(w * 0.6);
    canvas.width = w * DPR; canvas.height = h * DPR;
    canvas.style.height = h + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return { w, h };
  }
  let dim = size();

  const C0 = '#b8f04d', C1 = '#c792ea';           // 两个类别的颜色
  const C0bg = 'rgba(184,240,77,0.16)', C1bg = 'rgba(199,146,234,0.16)';

  let points = [];          // {x, y ∈ [0,1], c ∈ {0,1}}
  let curClass = 0;
  let model = 'logreg';
  let treeDepth = 4, kNeighbors = 5;

  // ---------- 预设数据集 ----------
  const R = () => Math.random();
  function gauss(cx, cy, s, c, n) {
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(-2 * Math.log(R() + 1e-9)) * s;
      points.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, c });
    }
  }
  const presets = {
    blobs() { gauss(0.32, 0.62, 0.07, 0, 28); gauss(0.68, 0.38, 0.07, 1, 28); },
    moons() {
      for (let i = 0; i < 30; i++) { const a = Math.PI * (i / 29);
        points.push({ x: 0.5 + 0.24 * Math.cos(a) - 0.1, y: 0.42 + 0.24 * Math.sin(a) + (R()-0.5)*0.05, c: 0 }); }
      for (let i = 0; i < 30; i++) { const a = Math.PI * (1 + i / 29);
        points.push({ x: 0.5 + 0.24 * Math.cos(a) + 0.1, y: 0.6 + 0.24 * Math.sin(a) + (R()-0.5)*0.05, c: 1 }); }
    },
    xor() { gauss(0.3,0.3,0.06,0,15); gauss(0.7,0.7,0.06,0,15); gauss(0.3,0.7,0.06,1,15); gauss(0.7,0.3,0.06,1,15); },
    circle() {
      gauss(0.5, 0.5, 0.07, 0, 25);
      for (let i = 0; i < 30; i++) { const a = R() * Math.PI * 2, r = 0.3 + (R()-0.5)*0.06;
        points.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r, c: 1 }); }
    },
  };

  // ---------- 模型 1：逻辑回归（带二次特征开关由 HTML 提供？保持纯线性，体现局限） ----------
  let lrW = [0, 0, 0]; // w1, w2, b
  function trainLogReg() {
    lrW = [0, 0, 0];
    if (!points.length) return;
    const eta = 2.0;
    for (let epoch = 0; epoch < 400; epoch++) {
      let g = [0, 0, 0];
      for (const p of points) {
        const z = lrW[0] * p.x + lrW[1] * p.y + lrW[2];
        const pr = 1 / (1 + Math.exp(-z));
        const err = pr - p.c;                    // 交叉熵梯度：误差 × 输入
        g[0] += err * p.x; g[1] += err * p.y; g[2] += err;
      }
      for (let j = 0; j < 3; j++) lrW[j] -= eta * g[j] / points.length;
    }
  }
  const predLogReg = (x, y) => (1 / (1 + Math.exp(-(lrW[0]*x + lrW[1]*y + lrW[2]))) > 0.5 ? 1 : 0);

  // ---------- 模型 2：kNN ----------
  function predKNN(x, y) {
    if (!points.length) return 0;
    const ds = points.map(p => ({ d: (p.x-x)**2 + (p.y-y)**2, c: p.c }))
      .sort((a, b) => a.d - b.d).slice(0, Math.min(kNeighbors, points.length));
    return ds.reduce((s, p) => s + p.c, 0) * 2 > ds.length ? 1 : 0;
  }

  // ---------- 模型 3：决策树（CART，基尼系数，轴对齐切分） ----------
  let tree = null;
  function gini(arr) {
    if (!arr.length) return 0;
    const p = arr.reduce((s, q) => s + q.c, 0) / arr.length;
    return 2 * p * (1 - p);
  }
  function buildTree(data, depth) {
    const maj = data.reduce((s, q) => s + q.c, 0) * 2 > data.length ? 1 : 0;
    if (depth >= treeDepth || data.length < 4 || gini(data) === 0) return { leaf: maj };
    let best = null;
    for (const axis of ['x', 'y']) {
      const vals = [...new Set(data.map(p => p[axis]))].sort((a, b) => a - b);
      for (let i = 1; i < vals.length; i++) {
        const t = (vals[i-1] + vals[i]) / 2;
        const L = data.filter(p => p[axis] <= t), Rt = data.filter(p => p[axis] > t);
        const score = (L.length * gini(L) + Rt.length * gini(Rt)) / data.length; // 加权基尼
        if (!best || score < best.score) best = { axis, t, L, R: Rt, score };
      }
    }
    if (!best || !best.L.length || !best.R.length) return { leaf: maj };
    return { axis: best.axis, t: best.t, L: buildTree(best.L, depth+1), R: buildTree(best.R, depth+1) };
  }
  function predTree(x, y) {
    let n = tree;
    if (!n) return 0;
    while (n.leaf === undefined) n = ((n.axis === 'x' ? x : y) <= n.t) ? n.L : n.R;
    return n.leaf;
  }

  function fit() {
    if (model === 'logreg') trainLogReg();
    if (model === 'tree') tree = points.length ? buildTree(points, 0) : null;
  }
  function predict(x, y) {
    return model === 'logreg' ? predLogReg(x, y) : model === 'knn' ? predKNN(x, y) : predTree(x, y);
  }

  // ---------- 渲染 ----------
  function draw() {
    dim = { w: canvas.clientWidth, h: parseInt(canvas.style.height) || dim.h };
    ctx.clearRect(0, 0, dim.w, dim.h);
    // 决策区域（网格采样）
    if (points.length) {
      const cell = 7;
      for (let px = 0; px < dim.w; px += cell)
        for (let py = 0; py < dim.h; py += cell) {
          const c = predict(px / dim.w, 1 - py / dim.h);
          ctx.fillStyle = c ? C1bg : C0bg;
          ctx.fillRect(px, py, cell, cell);
        }
    }
    // 数据点
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(p.x * dim.w, (1 - p.y) * dim.h, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = p.c ? C1 : C0;
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,11,9,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    if (!points.length) {
      ctx.fillStyle = 'rgba(233,235,223,0.35)';
      ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('👆 点击添加数据点（按钮切换类别），或选择预设数据集', dim.w / 2, dim.h / 2);
    }
    // 训练集准确率
    if (points.length) {
      const acc = points.filter(p => predict(p.x, p.y) === p.c).length / points.length;
      document.getElementById('bd-acc').textContent = (acc * 100).toFixed(1) + '%';
    } else {
      document.getElementById('bd-acc').textContent = '—';
    }
  }
  function refit() { fit(); draw(); }

  // ---------- 交互绑定 ----------
  canvas.addEventListener('click', e => {
    const r = canvas.getBoundingClientRect();
    points.push({ x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height, c: curClass });
    refit();
  });
  const classBtn = document.getElementById('bd-class');
  classBtn.addEventListener('click', () => {
    curClass = 1 - curClass;
    classBtn.textContent = curClass ? '● 当前画紫类' : '● 当前画绿类';
    classBtn.style.color = curClass ? C1 : C0;
    classBtn.style.borderColor = curClass ? C1 : C0;
  });
  document.getElementById('bd-model').addEventListener('change', function () {
    model = this.value;
    document.getElementById('bd-depth-wrap').style.display = model === 'tree' ? 'flex' : 'none';
    document.getElementById('bd-k-wrap').style.display = model === 'knn' ? 'flex' : 'none';
    refit();
  });
  document.getElementById('bd-depth').addEventListener('input', function () {
    treeDepth = +this.value;
    document.getElementById('bd-depth-val').textContent = treeDepth;
    refit();
  });
  document.getElementById('bd-k').addEventListener('input', function () {
    kNeighbors = +this.value;
    document.getElementById('bd-k-val').textContent = kNeighbors;
    refit();
  });
  document.getElementById('bd-preset').addEventListener('change', function () {
    if (presets[this.value]) { points = []; presets[this.value](); refit(); }
    this.value = '';
  });
  document.getElementById('bd-clear').addEventListener('click', () => { points = []; refit(); });
  window.addEventListener('resize', () => { size(); refit(); });

  // 初始
  presets.moons();
  classBtn.style.color = C0; classBtn.style.borderColor = C0;
  refit();
}

document.addEventListener('DOMContentLoaded', initBoundaryPlayground);
