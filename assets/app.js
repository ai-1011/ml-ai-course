/* ============================================================
   ML/AI Course — Shared Interactive Engine
   Components: 1. Video cards (click to play, lazy-loaded thumbnails, no page slowdown)
              2. Quiz engine (instant feedback + detailed explanations + localStorage progress)
              3. Reading progress bar
              4. Chapter 1: Linear regression gradient descent playground
   ============================================================ */

// ---------- 1. Video cards: load only on click (instant page load) ----------
// Playback priority: local backup videos/{id}.mp4 (guards against dead links) -> YouTube embed -> external link
function initVideoCards() {
  const pathPrefix = location.pathname.includes('/chapters/') ? '../' : '';
  document.querySelectorAll('.video-frame[data-yt]').forEach(frame => {
    const id = frame.dataset.yt;
    const localSrc = `${pathPrefix}videos/${id}.mp4`;
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.alt = 'Video thumbnail';
    img.src = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
    const btn = document.createElement('div');
    btn.className = 'play-btn';
    frame.appendChild(img);
    frame.appendChild(btn);
    function playYouTube() {
      // The file:// protocol sends no referer, so the YouTube embed throws Error 153 -- open externally instead
      if (location.protocol === 'file:') {
        window.open(`https://www.youtube.com/watch?v=${id}`, '_blank');
        return;
      }
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      frame.innerHTML = '';
      frame.appendChild(iframe);
      frame.style.cursor = 'default';
    }
    function playLocal() {
      const video = document.createElement('video');
      video.src = localSrc;
      video.controls = true;
      video.autoplay = true;
      video.style.cssText = 'width:100%;height:100%;display:block;background:#000';
      frame.innerHTML = '';
      frame.appendChild(video);
      frame.style.cursor = 'default';
    }
    frame.addEventListener('click', async () => {
      // Probe whether a local backup exists (HEAD request; under file:// fetch throws, so fall back to YouTube)
      try {
        const res = await fetch(localSrc, { method: 'HEAD' });
        if (res.ok) { playLocal(); return; }
      } catch (e) { /* no local backup, or file:// protocol */ }
      playYouTube();
    });
    // Fallback: if the embed ever fails, link straight to YouTube
    const meta = frame.parentElement.querySelector('.v-author');
    if (meta) {
      const ext = document.createElement('a');
      ext.href = `https://www.youtube.com/watch?v=${id}`;
      ext.target = '_blank';
      ext.rel = 'noopener';
      ext.textContent = 'Open on YouTube ↗';
      ext.style.marginLeft = '12px';
      meta.appendChild(ext);
    }
  });
}

// ---------- 2. Quiz engine ----------
// Usage: <div class="quiz" data-quiz-id="ch1"></div> + window.QUIZ_DATA = [...]
function initQuiz() {
  const root = document.querySelector('.quiz[data-quiz-id]');
  if (!root || !window.QUIZ_DATA) return;
  const quizId = root.dataset.quizId;
  const storeKey = `mlcourse-quiz-${quizId}`;
  let answers = {};
  try { answers = JSON.parse(localStorage.getItem(storeKey) || '{}'); } catch (e) {}

  const data = window.QUIZ_DATA;
  root.innerHTML = `
    <h4>Chapter Quiz</h4>
    <div class="quiz-progress"></div>
    <div class="quiz-body"></div>
    <div class="quiz-score"></div>
    <div class="pg-controls quiz-reset"><button class="secondary">Retake Quiz</button></div>`;
  const body = root.querySelector('.quiz-body');
  const progressEl = root.querySelector('.quiz-progress');
  const scoreEl = root.querySelector('.quiz-score');

  function render() {
    body.innerHTML = '';
    data.forEach((q, qi) => {
      const qDiv = document.createElement('div');
      qDiv.className = 'quiz-q';
      const qText = document.createElement('div');
      qText.className = 'q-text';
      qText.innerHTML = `<span class="q-num">Q${qi + 1}</span>${q.q}`;
      qDiv.appendChild(qText);
      const explain = document.createElement('div');
      explain.className = 'quiz-explain';
      explain.innerHTML = `<b>Explanation: </b>${q.explain}`;
      const answered = answers[qi] !== undefined;
      q.opts.forEach((opt, oi) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-opt';
        btn.innerHTML = `${String.fromCharCode(65 + oi)}. ${opt}`;
        if (answered) {
          btn.disabled = true;
          if (oi === q.a) btn.classList.add('correct');
          else if (oi === answers[qi]) btn.classList.add('wrong');
        } else {
          btn.addEventListener('click', () => {
            answers[qi] = oi;
            localStorage.setItem(storeKey, JSON.stringify(answers));
            saveMeta();
            render();
            if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([body]);
          });
        }
        qDiv.appendChild(btn);
      });
      if (answered) explain.classList.add('show');
      qDiv.appendChild(explain);
      body.appendChild(qDiv);
    });
    const done = Object.keys(answers).length;
    progressEl.textContent = `Completed ${done} / ${data.length} questions (progress saved automatically)`;
    if (done === data.length) {
      const correct = data.filter((q, qi) => answers[qi] === q.a).length;
      scoreEl.classList.add('show');
      const pct = Math.round((correct / data.length) * 100);
      let verdict = pct === 100 ? '<i data-lucide="trophy" class="lc"></i> Perfect score! You are ready for the next chapter.'
        : pct >= 70 ? '<i data-lucide="thumbs-up" class="lc"></i> Nice work! Review the explanations for the questions you missed.'
        : '<i data-lucide="book-open" class="lc"></i> We recommend rereading the relevant sections of this chapter before retaking the quiz.';
      scoreEl.innerHTML = `Score: ${correct} / ${data.length} (${pct}%) &nbsp; ${verdict}`;
    } else {
      scoreEl.classList.remove('show');
    }
  }
  // Wrong-answer summary: the progress page (progress.html) reads this metadata
  function saveMeta() {
    let correct = 0;
    const wrong = [];
    data.forEach((q, i) => {
      if (answers[i] !== undefined) {
        if (answers[i] === q.a) correct++;
        else wrong.push(i + 1);
      }
    });
    localStorage.setItem(storeKey + '-meta', JSON.stringify({
      total: data.length, done: Object.keys(answers).length, correct, wrong,
    }));
  }

  root.querySelector('.quiz-reset button').addEventListener('click', () => {
    answers = {};
    localStorage.removeItem(storeKey);
    localStorage.removeItem(storeKey + '-meta');
    render();
    if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([body]);
  });
  render();
  if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([body]);
}

// ---------- 3. Reading progress bar ----------
function initReadProgress() {
  const bar = document.getElementById('read-progress');
  if (!bar) return;
  window.addEventListener('scroll', () => {
    const h = document.documentElement;
    const pct = h.scrollTop / (h.scrollHeight - h.clientHeight) * 100;
    bar.style.width = pct + '%';
  }, { passive: true });
}

// ---------- 4. Linear regression playground (Chapter 1) ----------
// Click the canvas to add data points; gradient descent fits y = wx + b in real time; the loss curve is drawn on the right
function initRegressionPlayground() {
  const canvas = document.getElementById('pg-regression');
  if (!canvas) return;
  const lossCanvas = document.getElementById('pg-loss');
  const ctx = canvas.getContext('2d');
  const lctx = lossCanvas.getContext('2d');
  const DPR = window.devicePixelRatio || 1;

  function sizeCanvas(c) {
    const w = c.clientWidth;
    const h = c.dataset.h ? +c.dataset.h : Math.round(w * 0.55);
    c.width = w * DPR; c.height = h * DPR;
    c.getContext('2d').setTransform(DPR, 0, 0, DPR, 0, 0);
    return { w, h };
  }
  let dim = sizeCanvas(canvas);
  let ldim = sizeCanvas(lossCanvas);

  // Data points are stored in the normalized [0,1]^2 coordinate system (x rightward, y upward)
  let points = [];
  let w = 0, b = 0.5;        // model parameters
  let lr = 0.5;              // learning rate
  let running = false;
  let epoch = 0;
  let lossHistory = [];
  let mode = 'batch';        // batch | sgd

  function presetLinear() {
    points = [];
    for (let i = 0; i < 22; i++) {
      const x = 0.06 + 0.88 * (i / 21);
      const y = 0.18 + 0.6 * x + (Math.random() - 0.5) * 0.10;
      points.push({ x, y });
    }
  }
  function presetOutlier() {
    presetLinear();
    points.push({ x: 0.15, y: 0.95 }, { x: 0.2, y: 0.9 });
  }

  function predict(x) { return w * x + b; }

  function loss() {
    if (!points.length) return 0;
    let s = 0;
    for (const p of points) { const e = predict(p.x) - p.y; s += e * e; }
    return s / points.length;
  }

  function step() {
    if (!points.length) return;
    let gw = 0, gb = 0;
    if (mode === 'sgd') {
      const p = points[Math.floor(Math.random() * points.length)];
      const e = predict(p.x) - p.y;
      gw = 2 * e * p.x; gb = 2 * e;
    } else {
      for (const p of points) {
        const e = predict(p.x) - p.y;
        gw += 2 * e * p.x; gb += 2 * e;
      }
      gw /= points.length; gb /= points.length;
    }
    w -= lr * gw; b -= lr * gb;
    epoch++;
    lossHistory.push(loss());
    if (lossHistory.length > 400) lossHistory.shift();
  }

  // Coordinate transform: normalized -> pixels (y flipped)
  const px = v => v * dim.w;
  const py = v => (1 - v) * dim.h;

  function drawMain() {
    ctx.clearRect(0, 0, dim.w, dim.h);
    // grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) {
      ctx.beginPath(); ctx.moveTo(px(i / 10), 0); ctx.lineTo(px(i / 10), dim.h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, py(i / 10)); ctx.lineTo(dim.w, py(i / 10)); ctx.stroke();
    }
    // Residual lines (vertical distance from a point to the fit line = that point's error)
    ctx.strokeStyle = 'rgba(248,113,113,0.35)';
    for (const p of points) {
      ctx.beginPath();
      ctx.moveTo(px(p.x), py(p.y));
      ctx.lineTo(px(p.x), py(predict(p.x)));
      ctx.stroke();
    }
    // fit line
    ctx.strokeStyle = '#5b8cff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px(0), py(predict(0)));
    ctx.lineTo(px(1), py(predict(1)));
    ctx.stroke();
    // data points
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(px(p.x), py(p.y), 5, 0, Math.PI * 2);
      ctx.fillStyle = '#4ade80';
      ctx.fill();
    }
    if (!points.length) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Click here to add data points, or pick a preset dataset below', dim.w / 2, dim.h / 2);
    }
  }

  function drawLoss() {
    lctx.clearRect(0, 0, ldim.w, ldim.h);
    lctx.fillStyle = 'rgba(255,255,255,0.4)';
    lctx.font = '12px sans-serif';
    lctx.textAlign = 'left';
    lctx.fillText('Loss MSE (decreasing over iterations)', 10, 16);
    if (lossHistory.length < 2) return;
    const maxL = Math.max(...lossHistory, 1e-9);
    lctx.strokeStyle = '#fbbf24';
    lctx.lineWidth = 2;
    lctx.beginPath();
    lossHistory.forEach((l, i) => {
      const x = (i / (lossHistory.length - 1)) * (ldim.w - 20) + 10;
      const y = ldim.h - 12 - (l / maxL) * (ldim.h - 36);
      i === 0 ? lctx.moveTo(x, y) : lctx.lineTo(x, y);
    });
    lctx.stroke();
  }

  function updateReadout() {
    document.getElementById('pg-w').textContent = w.toFixed(4);
    document.getElementById('pg-b').textContent = b.toFixed(4);
    document.getElementById('pg-epoch').textContent = epoch;
    document.getElementById('pg-mse').textContent = loss().toFixed(6);
  }

  function frame() {
    if (running) { for (let i = 0; i < (mode === 'sgd' ? 8 : 2); i++) step(); }
    drawMain(); drawLoss(); updateReadout();
    requestAnimationFrame(frame);
  }

  canvas.addEventListener('click', e => {
    const r = canvas.getBoundingClientRect();
    points.push({ x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height });
  });

  document.getElementById('pg-run').addEventListener('click', function () {
    running = !running;
    this.textContent = running ? 'Pause' : '▶ Start Training';
  });
  document.getElementById('pg-step').addEventListener('click', () => step());
  document.getElementById('pg-reset').addEventListener('click', () => {
    w = 0; b = 0.5; epoch = 0; lossHistory = [];
  });
  document.getElementById('pg-clear').addEventListener('click', () => {
    points = []; w = 0; b = 0.5; epoch = 0; lossHistory = [];
  });
  document.getElementById('pg-lr').addEventListener('input', function () {
    lr = Math.pow(10, +this.value);   // the slider uses a log scale: 10^-3 ~ 10^0.5
    document.getElementById('pg-lr-val').textContent = lr.toFixed(3);
  });
  document.getElementById('pg-mode').addEventListener('change', function () { mode = this.value; });
  document.getElementById('pg-preset').addEventListener('change', function () {
    if (this.value === 'linear') presetLinear();
    if (this.value === 'outlier') presetOutlier();
    w = 0; b = 0.5; epoch = 0; lossHistory = [];
    this.value = '';
  });
  window.addEventListener('resize', () => { dim = sizeCanvas(canvas); ldim = sizeCanvas(lossCanvas); });

  presetLinear();
  frame();
}

// ---------- 5. Home hero: token-stream animation (a visual metaphor for next-token prediction) ----------
function initTokenStream() {
  const el = document.getElementById('token-stream');
  if (!el) return;
  const seq = [
    ['p(next token)', false], ['=', false], ['"learn"', true], ['0.42', null],
    ['"understand"', true], ['0.27', null], ['"build"', true], ['0.18', null], ['…', false],
  ];
  let i = 0;
  function next() {
    if (i >= seq.length) return;
    const [text, hot] = seq[i];
    if (hot === null) {
      const last = el.lastElementChild;
      if (last) {
        const prob = document.createElement('span');
        prob.className = 'prob';
        prob.textContent = text;
        last.appendChild(prob);
      }
    } else {
      const tok = document.createElement('span');
      tok.className = 'tok' + (hot ? ' hot' : '');
      tok.textContent = text;
      el.appendChild(tok);
    }
    i++;
    setTimeout(next, 280);
  }
  setTimeout(next, 900);
}

// ---------- 6. Home: chapter quiz progress (reads each chapter's quiz localStorage) ----------
function initIndexProgress() {
  const TOTALS = { ch0: 6, ch1: 8, ch2: 8, ch3: 8, ch4: 8, ch5: 8, ch6: 10, ch7: 9, ch8: 9, ch9: 9, ch10: 9, ch11: 13, ch12: 9, ch13: 8 };
  document.querySelectorAll('a.chapter-card').forEach(card => {
    const m = (card.getAttribute('href') || '').match(/chapters\/(\d{2})-/);
    if (!m) return;
    const id = 'ch' + parseInt(m[1], 10);
    if (!(id in TOTALS)) return;
    let answers = {};
    try { answers = JSON.parse(localStorage.getItem('mlcourse-quiz-' + id) || '{}'); } catch (e) { return; }
    const done = Object.keys(answers).length;
    if (!done) return;
    const total = TOTALS[id];
    const el = document.createElement('div');
    el.className = 'ch-progress' + (done >= total ? ' full' : '');
    el.innerHTML = done >= total ? `✓ Quiz complete ${done}/${total}` : `<i data-lucide="pencil" class="lc"></i> Quiz progress ${done}/${total}`;
    card.children[1]?.appendChild(el);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initIcons();
  initVideoCards();
  initQuiz();
  initReadProgress();
  initRegressionPlayground();
  initTokenStream();
  initIndexProgress();
});

// ---------- 7. Lucide icons (replace emoji; load once from CDN, re-render dynamic content) ----------
function renderIcons() { if (window.lucide) window.lucide.createIcons(); }
function initIcons() {
  if (window.lucide) { renderIcons(); }
  else {
    var s = document.createElement('script');
    s.src = 'https://unpkg.com/lucide@latest/dist/umd/lucide.min.js';
    s.onload = renderIcons;
    document.head.appendChild(s);
  }
  // Icons injected after load (quiz scores, agent steps, progress cards…) re-render here.
  var mo = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var nodes = muts[i].addedNodes;
      for (var j = 0; j < nodes.length; j++) {
        var n = nodes[j];
        if (n.nodeType === 1 && ((n.matches && n.matches('[data-lucide]')) || (n.querySelector && n.querySelector('[data-lucide]')))) { renderIcons(); return; }
      }
    }
  });
  if (document.body) mo.observe(document.body, { childList: true, subtree: true });
}
