/* ============================================================
   Chapter 12 — Diffusion Denoising Lab
   A 16×16 pixel cat, moved between "pure noise ↔ clean image" using the real
   forward diffusion formula
   x_t = √ᾱ_t·x₀ + √(1-ᾱ_t)·ε   (cosine schedule).
   Drag t or click "▶ Reverse playback" to watch the 50-step denoising trajectory.
   ============================================================ */

function initDiffusionLab() {
  const root = document.getElementById('diff-lab');
  if (!root) return;

  const S = 16, T = 50;

  // ---- Draw the target pixel cat x₀ on an offscreen canvas ----
  const off = document.createElement('canvas');
  off.width = off.height = S;
  const octx = off.getContext('2d');
  octx.fillStyle = '#14160f'; octx.fillRect(0, 0, S, S);          // background
  octx.fillStyle = '#e8862e';                                      // orange head
  octx.beginPath(); octx.arc(8, 9.5, 5.4, 0, Math.PI * 2); octx.fill();
  octx.beginPath(); octx.moveTo(2.5, 7); octx.lineTo(4, 1.5); octx.lineTo(7, 5); octx.fill();   // left ear
  octx.beginPath(); octx.moveTo(13.5, 7); octx.lineTo(12, 1.5); octx.lineTo(9, 5); octx.fill(); // right ear
  octx.fillStyle = '#f7b267';                                      // light-colored muzzle
  octx.fillRect(5, 10, 6, 4);
  octx.fillStyle = '#1a1208';                                      // eyes
  octx.fillRect(5, 8, 2, 2); octx.fillRect(9, 8, 2, 2);
  octx.fillStyle = '#d96704';                                      // nose
  octx.fillRect(7, 11, 2, 1);
  const x0 = octx.getImageData(0, 0, S, S);                        // RGBA

  // ---- Fixed-seed noise ε (LCG + Box-Muller), resamplable ----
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

  // cosine schedule ᾱ(t)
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
          <label style="width:100%">Timestep t <input type="range" id="df-t" min="0" max="${T}" value="${T}" style="width:80%"> <b id="df-t-val">${T}</b></label>
          <div style="display:flex;gap:10px">
            <button id="df-play">▶ Reverse playback (denoise)</button>
            <button id="df-noise" class="secondary">Resample noise ε</button>
          </div>
        </div>
        <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:6px;margin-top:16px">
          <span>x<sub>t</sub> = √ᾱ·x₀ + √(1−ᾱ)·ε</span>
          <span>ᾱ(t) = <b id="df-abar"></b>&nbsp;&nbsp;√ᾱ = <b id="df-sa"></b>&nbsp;&nbsp;√(1−ᾱ) = <b id="df-sn"></b></span>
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
        // normalize pixels to [-1,1] before mixing (the standard convention in diffusion models)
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
    const phase = t === 0 ? '✓ t=0: back to the data distribution (clean image)'
      : t >= T * 0.9 ? 't≈T: almost pure Gaussian noise — the starting point for sampling'
      : t >= T * 0.5 ? 'Large-scale structure is emerging (the head\'s outline before the details)'
      : 'Detail stage: high-frequency information like the eyes and nose takes shape last';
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
