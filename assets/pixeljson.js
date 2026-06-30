/* ============================================================
   Chapter 13 — Pixel-Art JSON Renderer + Validator
   Left: editable JSON (4 presets: 1 valid + 3 typical model errors)
   Right: canvas render + per-check validation results
   This is the "programmatic validator" itself — evaluation, data
   filtering, and RLVR rewards all ride on this single function.
   ============================================================ */

function initPixelJsonLab() {
  const root = document.getElementById('pj-lab');
  if (!root) return;

  const PRESETS = {
    valid: {
      label: '✓ Valid sample (orange cat)',
      json: {
        size: 8,
        palette: ['#14160f', '#e8862e', '#f7b267', '#1a1208'],
        pixels: [
          [0,3,0,0,0,0,3,0],
          [0,3,3,0,0,3,3,0],
          [0,1,1,1,1,1,1,0],
          [1,1,3,1,1,3,1,1],
          [1,1,1,2,2,1,1,1],
          [0,1,2,2,2,2,1,0],
          [0,1,1,2,2,1,1,0],
          [0,0,1,1,1,1,0,0],
        ],
      },
    },
    badIndex: {
      label: '✗ Error 1: palette index out of range',
      json: {
        size: 8,
        palette: ['#14160f', '#e8862e'],
        pixels: [
          [0,1,0,0,0,0,1,0],
          [0,1,1,0,0,1,1,0],
          [0,1,1,1,1,1,1,0],
          [1,1,5,1,1,5,1,1],   // 5 is out of range — the model "wanted" a third color but never declared it
          [1,1,1,2,2,1,1,1],   // 2 is out of range too
          [0,1,2,2,2,2,1,0],
          [0,1,1,2,2,1,1,0],
          [0,0,1,1,1,1,0,0],
        ],
      },
    },
    ragged: {
      label: '✗ Error 2: uneven row lengths',
      json: {
        size: 8,
        palette: ['#14160f', '#e8862e', '#f7b267'],
        pixels: [
          [0,1,0,0,0,0,1,0],
          [0,1,1,0,0,1,1],      // 7 entries — models easily miscount over long generated sequences
          [0,1,1,1,1,1,1,0],
          [1,1,0,1,1,0,1,1],
          [1,1,1,2,2,1,1,1],
          [0,1,2,2,2,2,1,0],
          [0,1,1,2,2,1,1,0,0],  // 9 entries
          [0,0,1,1,1,1,0,0],
        ],
      },
    },
    badHex: {
      label: '✗ Error 3: invalid color value',
      json: {
        size: 8,
        palette: ['#14160f', 'orange', '#f7b26', '#1a1208'],  // natural-language color name + 5-digit hex
        pixels: [
          [0,3,0,0,0,0,3,0],
          [0,3,3,0,0,3,3,0],
          [0,1,1,1,1,1,1,0],
          [1,1,3,1,1,3,1,1],
          [1,1,1,2,2,1,1,1],
          [0,1,2,2,2,2,1,0],
          [0,1,1,2,2,1,1,0],
          [0,0,1,1,1,1,0,0],
        ],
      },
    },
  };

  root.innerHTML = `
    <div class="pg-controls" style="margin-bottom:10px">
      ${Object.entries(PRESETS).map(([k, p]) => `<button class="secondary" data-pj="${k}">${p.label}</button>`).join('')}
    </div>
    <div style="display:grid;grid-template-columns:1fr 240px;gap:18px;align-items:start" class="pj-grid">
      <textarea id="pj-input" spellcheck="false" style="width:100%;min-height:300px;background:var(--ink);color:var(--paper);border:1px solid var(--line);border-radius:4px;font-family:var(--font-mono);font-size:12px;padding:12px;line-height:1.5;resize:vertical"></textarea>
      <div>
        <canvas id="pj-canvas" width="8" height="8" style="width:240px;height:240px;image-rendering:pixelated;border:1px solid var(--line);border-radius:4px;cursor:default"></canvas>
        <div class="cv-col-label">Render</div>
      </div>
    </div>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:4px;margin-top:14px">
      <span style="color:var(--paper-dim)">validate(json) — evaluation, data cleaning, and RLVR rewards all share this one function:</span>
      <div id="pj-checks" style="line-height:1.9;font-size:12.5px"></div>
      <span id="pj-verdict" style="font-weight:600;margin-top:4px"></span>
    </div>`;

  const input = root.querySelector('#pj-input');
  const canvas = root.querySelector('#pj-canvas');
  const ctx = canvas.getContext('2d');

  // ---- Validator: mirrors the Python version from the eval section, check for check ----
  function validate(text) {
    const checks = [];
    const add = (name, ok, detail) => checks.push({ name, ok, detail });
    let data = null;
    try {
      data = JSON.parse(text);
      add('JSON parses', true);
    } catch (e) {
      add('JSON parses', false, String(e.message).slice(0, 60));
      return { checks, data: null };
    }
    const hasFields = ['size', 'palette', 'pixels'].every(k => k in data);
    add('required fields size/palette/pixels', hasFields);
    if (!hasFields) return { checks, data };

    const hexOk = Array.isArray(data.palette) && data.palette.every(c => /^#[0-9a-fA-F]{6}$/.test(c));
    add('palette all #RRGGBB', hexOk,
      hexOk ? '' : 'invalid: ' + data.palette.filter(c => !/^#[0-9a-fA-F]{6}$/.test(c)).join(', '));

    const palOk = Array.isArray(data.palette) && data.palette.length >= 2 && data.palette.length <= 16;
    add('palette size ∈ [2,16]', palOk);

    const rect = Array.isArray(data.pixels) && data.pixels.length === data.size &&
      data.pixels.every(r => Array.isArray(r) && r.length === data.size);
    add(`pixels is a ${data.size}×${data.size} rectangle`, rect,
      rect ? '' : 'row lengths: [' + (data.pixels || []).map(r => r?.length).join(',') + ']');

    let idxOk = rect;
    if (rect) {
      const bad = [];
      data.pixels.forEach((row, y) => row.forEach((v, x) => {
        if (!Number.isInteger(v) || v < 0 || v >= data.palette.length) bad.push(`(${x},${y})=${v}`);
      }));
      idxOk = bad.length === 0;
      add('indices ∈ [0, |palette|)', idxOk, idxOk ? '' : 'out of range: ' + bad.slice(0, 4).join(' ') + (bad.length > 4 ? '…' : ''));
    } else {
      add('indices ∈ [0, |palette|)', false, '(rectangle check failed, skipped)');
    }
    return { checks, data };
  }

  function render() {
    const { checks, data } = validate(input.value);
    document.getElementById('pj-checks').innerHTML = checks.map(c =>
      `<span style="color:${c.ok ? 'var(--signal)' : 'var(--red)'}">${c.ok ? '✓' : '✗'} ${c.name}</span>` +
      (c.detail ? ` <span style="color:var(--paper-dim)">${c.detail}</span>` : '')
    ).join('<br>');
    const pass = checks.every(c => c.ok);
    const v = document.getElementById('pj-verdict');
    v.textContent = pass ? 'PASS — counts toward the eval numerator / enters the training set / reward +1' : 'FAIL — scored 0 in eval / filtered out of the data / reward 0';
    v.style.color = pass ? 'var(--signal)' : 'var(--red)';

    // Best-effort render (draw even partially valid input, so you can see what the errors look like)
    ctx.fillStyle = '#0a0b09';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (data && Array.isArray(data.pixels)) {
      const n = data.size || data.pixels.length;
      canvas.width = canvas.height = n;
      ctx.fillStyle = '#0a0b09'; ctx.fillRect(0, 0, n, n);
      data.pixels.forEach((row, y) => (row || []).forEach((idx, x) => {
        const c = data.palette?.[idx];
        ctx.fillStyle = /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#ef4444';  // invalid cells in bright red
        ctx.fillRect(x, y, 1, 1);
      }));
    }
  }

  root.querySelectorAll('[data-pj]').forEach(btn => {
    btn.addEventListener('click', () => {
      input.value = JSON.stringify(PRESETS[btn.dataset.pj].json, null, 1);
      render();
    });
  });
  input.addEventListener('input', render);

  input.value = JSON.stringify(PRESETS.valid.json, null, 1);
  render();
}

document.addEventListener('DOMContentLoaded', initPixelJsonLab);
