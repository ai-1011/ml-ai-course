/* ============================================================
   Chapter 4 — Convolution Kernel Lab
   Left: a procedurally generated test image (circle, square, diagonals,
         text — specimens of edges in every orientation)
   Center: an editable 3×3 convolution kernel (9 numbers + classic presets)
   Right: the convolution output feature map in real time (toggle the
          ReLU / absolute-value view)
   ============================================================ */

function initConvPlayground() {
  const srcCanvas = document.getElementById('cv-src');
  if (!srcCanvas) return;
  const outCanvas = document.getElementById('cv-out');
  const S = 240; // internal resolution
  srcCanvas.width = outCanvas.width = S;
  srcCanvas.height = outCanvas.height = S;
  const sctx = srcCanvas.getContext('2d');
  const octx = outCanvas.getContext('2d');

  // ---------- Procedurally generated test image (grayscale): edge specimens in various orientations ----------
  function drawSource() {
    sctx.fillStyle = '#1a1c16';
    sctx.fillRect(0, 0, S, S);
    // gradient band (smooth variation → edge detection should output near 0)
    const grad = sctx.createLinearGradient(0, 0, S, 0);
    grad.addColorStop(0, '#1a1c16'); grad.addColorStop(1, '#cfd2c4');
    sctx.fillStyle = grad;
    sctx.fillRect(10, 14, S - 20, 30);
    // solid circle (edges in all directions)
    sctx.fillStyle = '#e9ebdf';
    sctx.beginPath(); sctx.arc(64, 110, 34, 0, Math.PI * 2); sctx.fill();
    // square (horizontal + vertical edges)
    sctx.fillRect(130, 76, 64, 64);
    // set of diagonal lines (45° edges)
    sctx.strokeStyle = '#e9ebdf'; sctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      sctx.beginPath();
      sctx.moveTo(18 + i * 18, 226); sctx.lineTo(58 + i * 18, 168);
      sctx.stroke();
    }
    // fine grid (high-frequency texture)
    sctx.lineWidth = 1.5; sctx.strokeStyle = '#9aa3b5';
    for (let i = 0; i < 5; i++) {
      sctx.beginPath(); sctx.moveTo(120 + i * 10, 168); sctx.lineTo(120 + i * 10, 226); sctx.stroke();
      sctx.beginPath(); sctx.moveTo(120, 174 + i * 10); sctx.lineTo(168, 174 + i * 10); sctx.stroke();
    }
    // text (complex strokes)
    sctx.fillStyle = '#e9ebdf';
    sctx.font = 'bold 36px Georgia';
    sctx.fillText('Ai', 188, 214);
  }
  drawSource();

  // grayscale cache
  const img = sctx.getImageData(0, 0, S, S);
  const gray = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) {
    gray[i] = (img.data[i*4] * 0.299 + img.data[i*4+1] * 0.587 + img.data[i*4+2] * 0.114) / 255;
  }

  // ---------- Convolution kernels ----------
  const PRESETS = {
    identity:  { k: [0,0,0, 0,1,0, 0,0,0],            name: 'Identity (original image)' },
    sobelx:    { k: [-1,0,1, -2,0,2, -1,0,1],          name: 'Sobel-X (vertical edges)' },
    sobely:    { k: [-1,-2,-1, 0,0,0, 1,2,1],          name: 'Sobel-Y (horizontal edges)' },
    laplace:   { k: [0,-1,0, -1,4,-1, 0,-1,0],         name: 'Laplacian (all-direction edges)' },
    sharpen:   { k: [0,-1,0, -1,5,-1, 0,-1,0],         name: 'Sharpen' },
    blur:      { k: [1/9,1/9,1/9, 1/9,1/9,1/9, 1/9,1/9,1/9], name: 'Box blur' },
    emboss:    { k: [-2,-1,0, -1,1,1, 0,1,2],          name: 'Emboss' },
    diag:      { k: [2,1,0, 1,0,-1, 0,-1,-2],          name: '45° diagonal edges' },
  };
  let kernel = [...PRESETS.sobelx.k];
  let view = 'abs'; // abs | relu | raw

  const grid = document.getElementById('cv-kernel');
  const inputs = [];
  for (let i = 0; i < 9; i++) {
    const inp = document.createElement('input');
    inp.type = 'number'; inp.step = '0.5'; inp.value = kernel[i];
    inp.addEventListener('input', () => {
      kernel[i] = parseFloat(inp.value) || 0;
      document.getElementById('cv-preset-name').textContent = 'Custom kernel';
      convolve();
    });
    grid.appendChild(inp);
    inputs.push(inp);
  }
  function setKernel(k, name) {
    kernel = [...k];
    inputs.forEach((inp, i) => inp.value = Math.round(kernel[i] * 100) / 100);
    document.getElementById('cv-preset-name').textContent = name;
    convolve();
  }

  // ---------- Convolution (padding=1, stride=1) ----------
  function convolve() {
    const out = octx.createImageData(S, S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        let sum = 0;
        for (let ky = -1; ky <= 1; ky++)
          for (let kx = -1; kx <= 1; kx++) {
            const yy = Math.min(S-1, Math.max(0, y+ky));   // edge-replication padding
            const xx = Math.min(S-1, Math.max(0, x+kx));
            sum += gray[yy*S + xx] * kernel[(ky+1)*3 + (kx+1)];
          }
        let v;
        if (view === 'relu') v = Math.max(0, sum);
        else if (view === 'abs') v = Math.abs(sum);
        else v = sum * 0.5 + 0.5;                          // raw: center 0 in the displayed range
        v = Math.min(1, Math.max(0, v));
        const i4 = (y*S + x) * 4;
        // render the feature map in phosphor green — this is "neuron activation strength," not a photo
        out.data[i4]   = Math.round(v * 184);
        out.data[i4+1] = Math.round(v * 240);
        out.data[i4+2] = Math.round(v * 77);
        out.data[i4+3] = 255;
      }
    }
    octx.putImageData(out, 0, 0);
  }

  document.querySelectorAll('[data-cv-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.cvPreset];
      setKernel(p.k, p.name);
    });
  });
  document.getElementById('cv-view').addEventListener('change', function () {
    view = this.value; convolve();
  });

  setKernel(PRESETS.sobelx.k, PRESETS.sobelx.name);
}

document.addEventListener('DOMContentLoaded', initConvPlayground);
