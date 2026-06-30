/* ============================================================
   Chapter 10 — Semantic Retrieval Lab
   18 toy documents laid out on a 2D "semantic map" (coordinates =
   a hand-designed embedding projection). Pick a query, then compare
   two kinds of retrieval: keyword (word-overlap count, a bare-bones
   stand-in for BM25) vs. semantic (nearest neighbor in embedding space).
   See for yourself how "Can I get my money back?" comes up empty in
   keyword mode yet lands a precise hit in semantic mode.
   ============================================================ */

function initRetrievalLab() {
  const root = document.getElementById('rag-lab');
  if (!root) return;

  // Docs: text, tokens (bare-bones), 2D semantic coords (hand-clustered: refunds / delivery / membership / product / off-topic)
  const DOCS = [
    { t: 'Refund policy: unshipped orders are fully refundable; shipped orders must be refused on delivery', w: ['refund','policy','unshipped','orders','fully','refundable','shipped','refused'], x: 0.15, y: 0.20 },
    { t: 'After a refund request, money is returned to the original payment account in 3-5 business days', w: ['refund','request','money','returned','original','payment','account','business','days'], x: 0.20, y: 0.28 },
    { t: 'Seven-day no-questions-asked returns require the product tags to stay intact', w: ['seven','day','returns','require','product','tags','intact'], x: 0.12, y: 0.33 },
    { t: 'Some custom-made products cannot be returned or exchanged; please confirm before ordering', w: ['custom','products','cannot','returned','exchanged','confirm','ordering'], x: 0.24, y: 0.16 },
    { t: 'Standard shipping arrives in 3 days; remote regions incur an extra freight charge', w: ['standard','shipping','arrives','days','remote','regions','freight','charge'], x: 0.70, y: 0.18 },
    { t: 'SF Express next-day delivery covers 300 cities nationwide', w: ['express','next','delivery','covers','cities','nationwide'], x: 0.78, y: 0.25 },
    { t: 'Once an order ships, track the parcel under "My Orders"', w: ['order','ships','track','parcel','my','orders'], x: 0.65, y: 0.30 },
    { t: 'Membership tiers are assigned by annual spending, in four levels', w: ['membership','tiers','assigned','annual','spending','four','levels'], x: 0.30, y: 0.75 },
    { t: 'Black Gold members enjoy free freight and a dedicated support line', w: ['black','gold','members','enjoy','free','freight','dedicated','support','line'], x: 0.38, y: 0.82 },
    { t: 'Points offset cash at checkout: 100 points for 1 yuan', w: ['points','offset','cash','checkout','yuan'], x: 0.25, y: 0.85 },
    { t: 'Members can claim a double-points voucher during their birthday month', w: ['members','claim','double','points','voucher','birthday','month'], x: 0.33, y: 0.90 },
    { t: 'The pixel-art editor supports canvases from 8x8 up to 64x64', w: ['pixel','editor','supports','canvases'], x: 0.80, y: 0.72 },
    { t: 'The palette holds up to 16 colors and supports hexadecimal import', w: ['palette','holds','colors','supports','hexadecimal','import'], x: 0.87, y: 0.78 },
    { t: 'A piece can be exported to PNG or JSON format in one click', w: ['piece','exported','png','json','format','click'], x: 0.83, y: 0.86 },
    { t: 'Remixing someone else\'s piece automatically credits the original author', w: ['remix','someone','piece','automatically','credits','original','author'], x: 0.75, y: 0.92 },
    { t: "Today's recipe: a home-style scrambled egg with tomato", w: ['today','recipe','home','scrambled','egg','tomato'], x: 0.50, y: 0.50 },
    { t: 'This week the weather turns from cloudy to clear, good for outdoor sports', w: ['week','weather','cloudy','clear','good','outdoor','sports'], x: 0.55, y: 0.45 },
    { t: 'The company year-end party is set for January 15th', w: ['company','party','january','set'], x: 0.45, y: 0.55 },
  ];

  // Queries: text, tokens, semantic coords (near the matching cluster but worded differently)
  const QUERIES = [
    { t: 'Can I get my money back?', w: ['can','get','my','money','back'], x: 0.18, y: 0.25,
      note: 'Semantic mode lands a precise hit on the refund cluster; keyword mode comes up almost empty because the query shares almost no whole word with the refund documents — and that is exactly why semantic retrieval exists.' },
    { t: 'How soon will my package arrive?', w: ['how','soon','will','my','package','arrive'], x: 0.71, y: 0.23,
      note: '"arrive" has near-zero word overlap with "delivers / shipping" yet is a semantic neighbor. Note how the recipe/weather distractors rank nowhere under either mode.' },
    { t: 'What perks do VIPs get?', w: ['what','perks','do','vips','get'], x: 0.34, y: 0.80,
      note: '"VIP" and "perks" never appear in the corpus — keyword retrieval fails completely; in embedding space the query lands right in the middle of the membership cluster.' },
    { t: 'How do I export my pixel artwork?', w: ['how','do','export','my','pixel','artwork'], x: 0.82, y: 0.82,
      note: 'Both modes hit (they share the word "pixel") — keyword retrieval is not useless; hybrid retrieval (dual recall + fusion) is the production standard.' },
  ];

  let qi = 0, mode = 'semantic', k = 5;

  root.innerHTML = `
    <div class="pg-controls">
      <label>Query <select id="rg-q">${QUERIES.map((q, i) => `<option value="${i}">${q.t}</option>`).join('')}</select></label>
      <label>Retrieval <select id="rg-mode">
        <option value="semantic">Semantic (embedding nearest neighbor)</option>
        <option value="keyword">Keyword (word overlap)</option>
      </select></label>
      <label>Top-k <input type="range" id="rg-k" min="1" max="8" value="5"> <b id="rg-k-val">5</b></label>
    </div>
    <canvas id="rg-canvas" style="cursor:default"></canvas>
    <div class="pg-readout" style="flex-direction:column;align-items:flex-start;gap:6px">
      <span style="color:var(--paper-dim)">Results (sorted by score):</span>
      <div id="rg-results" style="line-height:2;width:100%"></div>
      <span id="rg-note" style="color:var(--amber)"></span>
    </div>`;

  const canvas = root.querySelector('#rg-canvas');
  const ctx = canvas.getContext('2d');
  const DPR = window.devicePixelRatio || 1;
  function size() {
    const w = canvas.clientWidth, h = Math.round(w * 0.52);
    canvas.width = w * DPR; canvas.height = h * DPR; canvas.style.height = h + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return { w, h };
  }
  let dim = size();

  function scores() {
    const q = QUERIES[qi];
    return DOCS.map((d, i) => {
      let s;
      if (mode === 'semantic') {
        const dist = Math.hypot(d.x - q.x, d.y - q.y);
        s = 1 / (1 + 3 * dist);                       // distance -> similarity
      } else {
        const overlap = d.w.filter(w => q.w.includes(w)).length;
        s = overlap / Math.sqrt(d.w.length);          // naive TF normalization
      }
      return { i, s };
    }).sort((a, b) => b.s - a.s);
  }

  function render() {
    const q = QUERIES[qi];
    const ranked = scores();
    const topk = ranked.slice(0, k).filter(r => r.s > 0);
    const topSet = new Map(topk.map((r, rank) => [r.i, rank]));

    ctx.clearRect(0, 0, dim.w, dim.h);
    // Lines: query -> top-k
    for (const r of topk) {
      const d = DOCS[r.i];
      ctx.strokeStyle = 'rgba(184,240,77,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(q.x * dim.w, q.y * dim.h);
      ctx.lineTo(d.x * dim.w, d.y * dim.h);
      ctx.stroke();
    }
    // Document points
    DOCS.forEach((d, i) => {
      const hit = topSet.has(i);
      ctx.beginPath();
      ctx.arc(d.x * dim.w, d.y * dim.h, hit ? 7 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = hit ? 'var(--signal)' : 'rgba(233,235,223,0.30)';
      ctx.fillStyle = hit ? '#b8f04d' : 'rgba(233,235,223,0.30)';
      ctx.shadowColor = '#b8f04d'; ctx.shadowBlur = hit ? 12 : 0;
      ctx.fill(); ctx.shadowBlur = 0;
      if (hit) {
        ctx.fillStyle = '#0a0b09';
        ctx.font = 'bold 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(topSet.get(i) + 1), d.x * dim.w, d.y * dim.h);
      }
    });
    // Query point
    ctx.beginPath();
    ctx.arc(q.x * dim.w, q.y * dim.h, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#6fd7c8';
    ctx.shadowColor = '#6fd7c8'; ctx.shadowBlur = 16;
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#0a0b09';
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Q', q.x * dim.w, q.y * dim.h);

    // Result list
    const resEl = document.getElementById('rg-results');
    if (!topk.length) {
      resEl.innerHTML = '<span style="color:var(--red)">(zero results — every document scored 0)</span>';
    } else {
      resEl.innerHTML = topk.map((r, rank) =>
        `<span style="color:var(--signal);font-family:var(--font-mono)">#${rank + 1}</span> ` +
        `<span style="font-family:var(--font-mono);color:var(--paper-dim)">${r.s.toFixed(3)}</span> ${DOCS[r.i].t}`
      ).join('<br>');
    }
    document.getElementById('rg-note').textContent = q.note;
  }

  document.getElementById('rg-q').addEventListener('change', function () { qi = +this.value; render(); });
  document.getElementById('rg-mode').addEventListener('change', function () { mode = this.value; render(); });
  document.getElementById('rg-k').addEventListener('input', function () {
    k = +this.value;
    document.getElementById('rg-k-val').textContent = k;
    render();
  });
  window.addEventListener('resize', () => { dim = size(); render(); });

  render();
}

document.addEventListener('DOMContentLoaded', initRetrievalLab);
