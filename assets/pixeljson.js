/* ============================================================
   第 13 章 — 像素画 JSON 渲染器 + 校验器
   左：可编辑的 JSON（4 个预置样例：1 合规 + 3 种典型模型错误）
   右：canvas 渲染 + 逐条校验结果
   这就是「程序化校验器」本器——评测、数据过滤、RLVR 奖励，
   全靠它一个函数。
   ============================================================ */

function initPixelJsonLab() {
  const root = document.getElementById('pj-lab');
  if (!root) return;

  const PRESETS = {
    valid: {
      label: '✓ 合规样例（橘猫）',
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
      label: '✗ 错误①：调色板越界',
      json: {
        size: 8,
        palette: ['#14160f', '#e8862e'],
        pixels: [
          [0,1,0,0,0,0,1,0],
          [0,1,1,0,0,1,1,0],
          [0,1,1,1,1,1,1,0],
          [1,1,5,1,1,5,1,1],   // 5 越界——模型「想要」第三种颜色但没声明
          [1,1,1,2,2,1,1,1],   // 2 也越界
          [0,1,2,2,2,2,1,0],
          [0,1,1,2,2,1,1,0],
          [0,0,1,1,1,1,0,0],
        ],
      },
    },
    ragged: {
      label: '✗ 错误②：行长不齐',
      json: {
        size: 8,
        palette: ['#14160f', '#e8862e', '#f7b267'],
        pixels: [
          [0,1,0,0,0,0,1,0],
          [0,1,1,0,0,1,1],      // 7 个——长序列生成时模型容易数错
          [0,1,1,1,1,1,1,0],
          [1,1,0,1,1,0,1,1],
          [1,1,1,2,2,1,1,1],
          [0,1,2,2,2,2,1,0],
          [0,1,1,2,2,1,1,0,0],  // 9 个
          [0,0,1,1,1,1,0,0],
        ],
      },
    },
    badHex: {
      label: '✗ 错误③：非法颜色值',
      json: {
        size: 8,
        palette: ['#14160f', 'orange', '#f7b26', '#1a1208'],  // 自然语言色名+5位hex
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
        <div class="cv-col-label">渲染结果</div>
      </div>
    </div>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:4px;margin-top:14px">
      <span style="color:var(--paper-dim)">validate(json) —— 评测、数据清洗、RLVR 奖励共用这一个函数：</span>
      <div id="pj-checks" style="line-height:1.9;font-size:12.5px"></div>
      <span id="pj-verdict" style="font-weight:600;margin-top:4px"></span>
    </div>`;

  const input = root.querySelector('#pj-input');
  const canvas = root.querySelector('#pj-canvas');
  const ctx = canvas.getContext('2d');

  // ---- 校验器：与正文 eval 一节的 Python 版逐条对应 ----
  function validate(text) {
    const checks = [];
    const add = (name, ok, detail) => checks.push({ name, ok, detail });
    let data = null;
    try {
      data = JSON.parse(text);
      add('JSON 可解析', true);
    } catch (e) {
      add('JSON 可解析', false, String(e.message).slice(0, 60));
      return { checks, data: null };
    }
    const hasFields = ['size', 'palette', 'pixels'].every(k => k in data);
    add('必填字段 size/palette/pixels', hasFields);
    if (!hasFields) return { checks, data };

    const hexOk = Array.isArray(data.palette) && data.palette.every(c => /^#[0-9a-fA-F]{6}$/.test(c));
    add('palette 全部为 #RRGGBB', hexOk,
      hexOk ? '' : '非法项: ' + data.palette.filter(c => !/^#[0-9a-fA-F]{6}$/.test(c)).join(', '));

    const palOk = Array.isArray(data.palette) && data.palette.length >= 2 && data.palette.length <= 16;
    add('palette 数量 ∈ [2,16]', palOk);

    const rect = Array.isArray(data.pixels) && data.pixels.length === data.size &&
      data.pixels.every(r => Array.isArray(r) && r.length === data.size);
    add(`pixels 为 ${data.size}×${data.size} 矩形`, rect,
      rect ? '' : '行长: [' + (data.pixels || []).map(r => r?.length).join(',') + ']');

    let idxOk = rect;
    if (rect) {
      const bad = [];
      data.pixels.forEach((row, y) => row.forEach((v, x) => {
        if (!Number.isInteger(v) || v < 0 || v >= data.palette.length) bad.push(`(${x},${y})=${v}`);
      }));
      idxOk = bad.length === 0;
      add('索引 ∈ [0, |palette|)', idxOk, idxOk ? '' : '越界: ' + bad.slice(0, 4).join(' ') + (bad.length > 4 ? '…' : ''));
    } else {
      add('索引 ∈ [0, |palette|)', false, '（矩形检查未通过，跳过）');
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
    v.textContent = pass ? 'PASS —— 可入评测分子 / 进训练集 / 发奖励 +1' : 'FAIL —— 评测记 0 / 数据被过滤 / 奖励 0';
    v.style.color = pass ? 'var(--signal)' : 'var(--red)';

    // 尽力渲染（部分合法也画，让人看见错误长什么样）
    ctx.fillStyle = '#0a0b09';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (data && Array.isArray(data.pixels)) {
      const n = data.size || data.pixels.length;
      canvas.width = canvas.height = n;
      ctx.fillStyle = '#0a0b09'; ctx.fillRect(0, 0, n, n);
      data.pixels.forEach((row, y) => (row || []).forEach((idx, x) => {
        const c = data.palette?.[idx];
        ctx.fillStyle = /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#ef4444';  // 非法格子亮红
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
