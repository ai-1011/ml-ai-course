/* ============================================================
   第 5 章 — 注意力对齐实验室
   一个中→英翻译玩具例：点击/悬停任意英文输出词，
   看解码它时模型对中文源句的注意力分布（softmax 后的 α）。
   温度滑块实时改变 softmax 锐度——回扣第 2 章的温度参数。
   ============================================================ */

function initAttentionPlayground() {
  const root = document.getElementById('attn-lab');
  if (!root) return;

  const SRC = ['我', '昨天', '在', '公园', '看到', '一只', '猫'];
  const TGT = ['I', 'saw', 'a', 'cat', 'in', 'the', 'park', 'yesterday'];

  // 手工设计的注意力 logits（行=目标词，列=源词）
  // 模拟一个训练好的 Bahdanau 注意力学到的软对齐（注意中英语序差异）
  const LOGITS = [
    //  我   昨天   在  公园  看到  一只   猫
    [ 4.0, 0.2, 0.0, 0.0, 0.8, 0.0, 0.0],  // I
    [ 0.5, 0.8, 0.0, 0.0, 4.0, 0.2, 0.3],  // saw
    [ 0.0, 0.0, 0.2, 0.0, 0.6, 3.2, 0.8],  // a
    [ 0.0, 0.0, 0.0, 0.2, 0.4, 1.2, 4.2],  // cat
    [ 0.0, 0.3, 3.6, 1.5, 0.0, 0.0, 0.0],  // in
    [ 0.0, 0.0, 0.8, 2.6, 0.0, 0.4, 0.2],  // the
    [ 0.0, 0.2, 1.0, 4.3, 0.0, 0.0, 0.0],  // park
    [ 0.4, 4.5, 0.3, 0.2, 0.3, 0.0, 0.0],  // yesterday
  ];

  let T = 1.0;       // softmax 温度
  let sel = 1;       // 当前选中的目标词（默认 saw，对齐反差最直观）

  function softmax(logits, temp) {
    const m = Math.max(...logits);
    const ex = logits.map(z => Math.exp((z - m) / temp));
    const s = ex.reduce((a, b) => a + b, 0);
    return ex.map(e => e / s);
  }

  // ---------- DOM ----------
  root.innerHTML = `
    <div class="attn-row attn-tgt-row">
      <span class="attn-side-label">输出（英文）</span>
      <div class="attn-tokens" id="attn-tgt"></div>
    </div>
    <div class="attn-row">
      <span class="attn-side-label">源句（中文）</span>
      <div class="attn-tokens" id="attn-src"></div>
    </div>
    <div class="attn-bars" id="attn-bars"></div>
    <div class="pg-controls" style="margin-top:16px">
      <label>softmax 温度 T
        <input type="range" id="attn-temp" min="0.1" max="5" step="0.1" value="1">
        <span id="attn-temp-val">1.0</span>
      </label>
      <span style="font-family:var(--font-mono);font-size:11.5px;color:var(--paper-dim)">
        T→0 接近硬对齐（argmax）· T 大则注意力弥散
      </span>
    </div>`;

  const tgtBox = root.querySelector('#attn-tgt');
  const srcBox = root.querySelector('#attn-src');
  const barsBox = root.querySelector('#attn-bars');

  const tgtEls = TGT.map((w, i) => {
    const el = document.createElement('button');
    el.className = 'attn-tok attn-tok-tgt';
    el.textContent = w;
    el.addEventListener('mouseenter', () => { sel = i; render(); });
    el.addEventListener('click', () => { sel = i; render(); });
    tgtBox.appendChild(el);
    return el;
  });
  const srcEls = SRC.map(w => {
    const el = document.createElement('span');
    el.className = 'attn-tok attn-tok-src';
    el.textContent = w;
    srcBox.appendChild(el);
    return el;
  });
  const barEls = SRC.map((w, j) => {
    const wrap = document.createElement('div');
    wrap.className = 'attn-bar-wrap';
    wrap.innerHTML = `<div class="attn-bar"><div class="attn-bar-fill"></div></div>
                      <div class="attn-bar-label">${w}</div>
                      <div class="attn-bar-val"></div>`;
    barsBox.appendChild(wrap);
    return wrap;
  });

  root.querySelector('#attn-temp').addEventListener('input', function () {
    T = +this.value;
    root.querySelector('#attn-temp-val').textContent = T.toFixed(1);
    render();
  });

  function render() {
    const alpha = softmax(LOGITS[sel], T);
    tgtEls.forEach((el, i) => el.classList.toggle('active', i === sel));
    srcEls.forEach((el, j) => {
      const a = alpha[j];
      el.style.background = `rgba(184,240,77,${(a * 0.85).toFixed(3)})`;
      el.style.color = a > 0.45 ? '#0a0b09' : 'var(--paper)';
      el.style.borderColor = a > 0.2 ? 'var(--signal)' : 'var(--line)';
    });
    barEls.forEach((wrap, j) => {
      wrap.querySelector('.attn-bar-fill').style.height = (alpha[j] * 100).toFixed(1) + '%';
      wrap.querySelector('.attn-bar-val').textContent = alpha[j].toFixed(2);
    });
  }
  render();
}

document.addEventListener('DOMContentLoaded', initAttentionPlayground);
