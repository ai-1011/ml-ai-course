/* ============================================================
   全站搜索（首页）
   数据源：assets/search-index.json（构建命令见 PROGRESS.md，
   新增/改名章节小节后需重建索引）。
   纯前端子串匹配：章节标题 + h2 小节（可跳锚点）+ h3 关键词。
   快捷键 “/” 聚焦搜索框。
   ============================================================ */

function initSiteSearch() {
  const box = document.getElementById('search-box');
  if (!box) return;
  const input = box.querySelector('input');
  const results = box.querySelector('.search-results');
  let INDEX = null;

  async function ensureIndex() {
    if (INDEX) return INDEX;
    const res = await fetch('assets/search-index.json');
    INDEX = await res.json();
    return INDEX;
  }

  function search(q) {
    q = q.trim().toLowerCase();
    if (q.length < 1) return [];
    const hits = [];
    for (const page of INDEX) {
      if (page.title.toLowerCase().includes(q)) {
        hits.push({ title: page.title, sub: '章节', href: page.href });
      }
      for (const s of page.sections) {
        if (s.text.toLowerCase().includes(q)) {
          hits.push({ title: s.text, sub: page.title, href: `${page.href}#${s.id}` });
        }
      }
      for (const h of page.extra) {
        if (h.toLowerCase().includes(q)) {
          hits.push({ title: h, sub: page.title, href: page.href });
        }
      }
      if (hits.length > 30) break;
    }
    return hits.slice(0, 12);
  }

  let activeIdx = -1;
  function render(hits) {
    activeIdx = -1;
    if (!hits.length) {
      results.innerHTML = input.value.trim()
        ? '<div class="sr-empty">没有匹配的章节或小节——试试更短的关键词（如「注意力」「LoRA」「量化」）</div>' : '';
      results.classList.toggle('show', !!input.value.trim());
      return;
    }
    results.innerHTML = hits.map((h, i) =>
      `<a class="sr-item" data-i="${i}" href="${h.href}">
         <span class="sr-title">${h.title}</span>
         <span class="sr-sub">${h.sub}</span>
       </a>`).join('');
    results.classList.add('show');
  }

  input.addEventListener('input', async () => {
    await ensureIndex();
    render(search(input.value));
  });
  input.addEventListener('keydown', e => {
    const items = results.querySelectorAll('.sr-item');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      activeIdx = (activeIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % (items.length || 1);
      items.forEach((el, i) => el.classList.toggle('active', i === activeIdx));
    } else if (e.key === 'Enter' && items.length) {
      window.location.href = items[Math.max(0, activeIdx)].href;
    } else if (e.key === 'Escape') {
      input.value = ''; render([]);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== input) {
      e.preventDefault(); input.focus();
    }
  });
  document.addEventListener('click', e => {
    if (!box.contains(e.target)) results.classList.remove('show');
  });
}

document.addEventListener('DOMContentLoaded', initSiteSearch);
