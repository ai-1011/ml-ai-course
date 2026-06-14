/* ============================================================
   第 12 章 — 扩散去噪实验室
   一张 16×16 像素猫，用真实的前向扩散公式
   x_t = √ᾱ_t·x₀ + √(1-ᾱ_t)·ε   （余弦调度）
   在「纯噪声 ↔ 清晰图像」之间穿行。
   拖动 t 或点「▶ 逆向播放」看 50 步去噪轨迹。
   ============================================================ */

function initDiffusionLab() {
  const root = document.getElementById('diff-lab');
  if (!root) return;

  const S = 16, T = 50;

  // ---- 用离屏 canvas 画出目标像素猫 x₀ ----
  const off = document.createElement('canvas');
  off.width = off.height = S;
  const octx = off.getContext('2d');
  octx.fillStyle = '#14160f'; octx.fillRect(0, 0, S, S);          // 背景
  octx.fillStyle = '#e8862e';                                      // 橘色头
  octx.beginPath(); octx.arc(8, 9.5, 5.4, 0, Math.PI * 2); octx.fill();
  octx.beginPath(); octx.moveTo(2.5, 7); octx.lineTo(4, 1.5); octx.lineTo(7, 5); octx.fill();   // 左耳
  octx.beginPath(); octx.moveTo(13.5, 7); octx.lineTo(12, 1.5); octx.lineTo(9, 5); octx.fill(); // 右耳
  octx.fillStyle = '#f7b267';                                      // 浅色口鼻
  octx.fillRect(5, 10, 6, 4);
  octx.fillStyle = '#1a1208';                                      // 眼睛
  octx.fillRect(5, 8, 2, 2); octx.fillRect(9, 8, 2, 2);
  octx.fillStyle = '#d96704';                                      // 鼻子
  octx.fillRect(7, 11, 2, 1);
  const x0 = octx.getImageData(0, 0, S, S);                        // RGBA

  // ---- 固定种子噪声 ε（LCG + Box-Muller），可重采样 ----
  let seed = 7;
  function makeNoise() {
    let s = seed;
    const lcg = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const n = new Float32Array(S * S * 3);
    for (let i = 0; i < n.length; i++) {
      const u1 = Math.max(lcg(), 1e-9), u2 = lcg();
      n[i] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);  // N(0,1)
    }
    return n;
  }
  let eps = makeNoise();

  // 余弦调度 ᾱ(t)
  const sOff = 0.008;
  const abar = t => {
    const f = u => Math.cos(((u / T + sOff) / (1 + sOff)) * Math.PI / 2) ** 2;
    return f(t) / f(0);
  };

  let t = T, playing = false;

  root.innerHTML = `
    <div style="display:flex;gap:22px;align-items:flex-start;flex-wrap:wrap">
      <canvas id="df-canvas" width="${S}" height="${S}"
        style="width:288px;height:288px;image-rendering:pixelated;border:1px solid var(--line);border-radius:4px;cursor:default"></canvas>
      <div style="flex:1;min-width:260px">
        <div class="pg-controls" style="flex-direction:column;align-items:flex-start;gap:14px">
          <label style="width:100%">时间步 t <input type="range" id="df-t" min="0" max="${T}" value="${T}" style="width:80%"> <b id="df-t-val">${T}</b></label>
          <div style="display:flex;gap:10px">
            <button id="df-play">▶ 逆向播放（去噪）</button>
            <button id="df-noise" class="secondary">重采样噪声 ε</button>
          </div>
        </div>
        <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:6px;margin-top:16px">
          <span>x<sub>t</sub> = √ᾱ·x₀ + √(1−ᾱ)·ε</span>
          <span>ᾱ(t) = <b id="df-abar"></b>　√ᾱ = <b id="df-sa"></b>　√(1−ᾱ) = <b id="df-sn"></b></span>
          <span id="df-phase" style="color:var(--amber)"></span>
        </div>
      </div>
    </div>`;

  const canvas = root.querySelector('#df-canvas');
  const ctx = canvas.getContext('2d');

  function render() {
    const a = abar(t), sa = Math.sqrt(a), sn = Math.sqrt(1 - a);
    const img = ctx.createImageData(S, S);
    for (let p = 0; p < S * S; p++) {
      for (let c = 0; c < 3; c++) {
        // 像素归一化到 [-1,1] 再混合（扩散模型的标准约定）
        const v0 = x0.data[p * 4 + c] / 127.5 - 1;
        const vt = sa * v0 + sn * eps[p * 3 + c];
        img.data[p * 4 + c] = Math.min(255, Math.max(0, (vt + 1) * 127.5));
      }
      img.data[p * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    document.getElementById('df-t-val').textContent = t;
    document.getElementById('df-t').value = t;
    document.getElementById('df-abar').textContent = a.toFixed(4);
    document.getElementById('df-sa').textContent = sa.toFixed(3);
    document.getElementById('df-sn').textContent = sn.toFixed(3);
    const phase = t === 0 ? '✓ t=0：回到数据分布（清晰图像）'
      : t >= T * 0.9 ? 't≈T：几乎纯高斯噪声——采样的起点'
      : t >= T * 0.5 ? '大尺度结构正在浮现（头的轮廓先于细节）'
      : '细节阶段：眼睛鼻子这类高频信息最后成形';
    document.getElementById('df-phase').textContent = phase;
  }

  function play() {
    if (t <= 0) { playing = false; return; }
    t--;
    render();
    if (playing) setTimeout(play, 90);
  }

  document.getElementById('df-t').addEventListener('input', function () {
    playing = false; t = +this.value; render();
  });
  document.getElementById('df-play').addEventListener('click', function () {
    if (t === 0) t = T;
    playing = true; play();
  });
  document.getElementById('df-noise').addEventListener('click', () => {
    seed = (seed * 16807) % 2147483647 || 7;
    eps = makeNoise();
    render();
  });

  render();
}

document.addEventListener('DOMContentLoaded', initDiffusionLab);
