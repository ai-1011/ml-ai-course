/* ============================================================
   Chapter 11 — Agent Loop Simulator
   Step through two hand-authored, realistic traces:
   ① Weather + email (with a conditional branch: only send email if rain is found)
   ② Order refund (with a tool error → agent self-corrects and retries)
   Each step renders as a card: <i data-lucide="brain" class="lc"></i> Thought / <i data-lucide="wrench" class="lc"></i> Tool call / <i data-lucide="inbox" class="lc"></i> Observation / <i data-lucide="circle-check" class="lc"></i> Final answer
   ============================================================ */

function initAgentLoopLab() {
  const root = document.getElementById('agent-lab');
  if (!root) return;

  const TRACES = {
    weather: {
      name: 'Check weather → conditional branch → send email',
      steps: [
        { k: 'user', text: 'The team is doing an offsite at Olympic Forest Park tomorrow. Check the weather for me, and if it rains, email everyone to move it to an indoor venue.' },
        { k: 'think', text: 'The task has a two-step dependency: first check the weather, then decide whether to send an email based on the result. These can\'t run in parallel — the email content depends on the weather result. Call the weather tool first.' },
        { k: 'tool', name: 'get_weather', args: { city: 'Beijing', date: '2026-06-13' } },
        { k: 'obs', text: '{ "condition": "moderate rain", "precip_prob": 0.86, "temp": "18-22°C" }' },
        { k: 'think', text: 'Precipitation probability is 86%, which triggers the user\'s condition "if it rains." I need to send an email about moving indoors. The recipients are "the team" — there are no specific addresses in the context, but list_team_members is in the tool list and can look them up.' },
        { k: 'tool', name: 'list_team_members', args: { group: 'default' } },
        { k: 'obs', text: '[ "li@co.com", "wang@co.com", "zhao@co.com" ]' },
        { k: 'tool', name: 'send_email', args: { to: ['li@co.com', 'wang@co.com', 'zhao@co.com'], subject: 'Offsite update: rain tomorrow, moving to indoor venue', body: 'Moderate rain in Beijing tomorrow (86% chance of precipitation). The offsite is moving to an indoor venue; the time is unchanged…' } },
        { k: 'obs', text: '{ "status": "sent", "message_id": "m-7c21" }' },
        { k: 'done', text: 'Found moderate rain in Beijing tomorrow (86% chance of precipitation), and emailed all 3 team members about moving to an indoor venue.' },
      ],
      note: 'Note step 5: after spotting an information gap (not knowing who "the team" is), the agent looks it up on its own — this is the fundamental advantage of a "loop" over a "fixed pipeline": every step\'s decision is based on the latest observation.'
    },
    refund: {
      name: 'Order refund (tool error → self-correction)',
      steps: [
        { k: 'user', text: 'Request a refund for order 20260612-88; the reason is a defective product.' },
        { k: 'think', text: 'Call the refund tool directly with the parameters: order ID and reason.' },
        { k: 'tool', name: 'create_refund', args: { order_id: '20260612-88', reason: 'defective product' } },
        { k: 'obs', text: '<i data-lucide="circle-x" class="lc"></i> Error 422: invalid order_id format — expected "ORD-" prefix (e.g. ORD-20260612-88)', error: true },
        { k: 'think', text: 'The tool returned an error: the order ID needs an ORD- prefix. This is a format issue, not a business failure — fix the parameter and retry, rather than giving up or fabricating a result.' },
        { k: 'tool', name: 'create_refund', args: { order_id: 'ORD-20260612-88', reason: 'defective product' } },
        { k: 'obs', text: '{ "status": "pending_review", "refund_id": "RF-3309", "eta": "3-5 business days" }' },
        { k: 'done', text: 'The refund has been submitted (ID RF-3309), status pending review, expected to be returned to the original payment method in 3-5 business days. Note: the first submission was rejected due to the order ID format; it was automatically corrected to the ORD- prefix and retried successfully.' },
      ],
      note: 'Error recovery is the dividing line for agent reliability: treat an error as an observation (information), not an endpoint. Equally important, the final answer honestly reports the retry — a trustworthy agent doesn\'t hide the bumps along the way.'
    },
    multi: {
      name: 'Multi-agent orchestration (Orchestrator-Worker)',
      steps: [
        { k: 'user', text: 'Research the pricing and AI features of the two pixel-art tools PixelKit and SpriteForge, and give me a one-page comparison.' },
        { k: 'think', text: 'The two research targets are independent of each other — a good fit for dispatching subagents in parallel (Section 8: read-heavy, write-light tasks gain a lot from parallelism). Each subagent digs deep in its own clean context and returns only the conclusion; I keep the main context for the final summary.' },
        { k: 'tool', name: 'spawn_subagent', args: { task: 'Research PixelKit: pricing tiers, AI generation features, target users. Output a ≤200-word conclusion + sources', isolation: 'clean_context' } },
        { k: 'tool', name: 'spawn_subagent', args: { task: 'Research SpriteForge: same dimensions. Output a ≤200-word conclusion + sources', isolation: 'clean_context' } },
        { k: 'obs', text: 'Subagent A (took 42s, burned 31K of its own tokens, returns only the conclusion): PixelKit starts at $9/month, AI features limited to text-to-image templates, aimed at casual creators…' },
        { k: 'obs', text: 'Subagent B: SpriteForge starts at $24/month, AI supports animation in-betweening + style transfer, aimed at indie game developers… Note: features its website labels "coming soon" are not counted.' },
        { k: 'think', text: 'The two conclusions align on the same dimensions with no conflicts. Note that subagent B flagged "coming soon ≠ available" — keep that qualifier in the summary and don\'t overstate. Now synthesize the comparison page.' },
        { k: 'done', text: 'Comparison: the two are positioned differently — PixelKit is low-cost and aimed at casual users ($9/month, AI limited to template generation); SpriteForge is professional-grade ($24/month, AI includes in-betweening), making it the better fit if you need a benchmark. Detailed comparison table and source links below…' },
      ],
      note: 'Note that the main agent\'s context stays clean throughout: the two subagents each burned tens of thousands of tokens searching and reading, but the main context received only two short conclusions — this is exactly what §8 calls "the first-principles reason for multiple agents is breaking past the capacity of a single context."'
    },
  };

  let trace = 'weather', step = 0;

  root.innerHTML = `
    <div class="pg-controls">
      <label>Task <select id="ag-trace">
        <option value="weather">${TRACES.weather.name}</option>
        <option value="refund">${TRACES.refund.name}</option>
        <option value="multi">${TRACES.multi.name}</option>
      </select></label>
      <button id="ag-next">▶ Next step</button>
      <button id="ag-reset" class="secondary">Reset</button>
      <span id="ag-pos" style="font-family:var(--font-mono);font-size:12px;color:var(--paper-dim)"></span>
    </div>
    <div id="ag-feed" style="margin-top:14px"></div>
    <p id="ag-note" class="pg-hint" style="margin-top:12px"></p>`;

  const feed = root.querySelector('#ag-feed');

  function card(s) {
    const div = document.createElement('div');
    div.className = 'ag-card';
    if (s.k === 'user') {
      div.innerHTML = `<div class="ag-head" style="color:var(--cyan)"><i data-lucide="user" class="lc"></i> User</div><div>${s.text}</div>`;
    } else if (s.k === 'think') {
      div.classList.add('ag-think');
      div.innerHTML = `<div class="ag-head" style="color:var(--paper-dim)"><i data-lucide="brain" class="lc"></i> Thought (the model's reasoning tokens)</div><div style="color:#c4c7b8">${s.text}</div>`;
    } else if (s.k === 'tool') {
      div.classList.add('ag-tool');
      div.innerHTML = `<div class="ag-head" style="color:var(--signal)"><i data-lucide="wrench" class="lc"></i> Tool call</div>
        <pre style="margin:6px 0 0;padding:10px 14px"><code>${s.name}(${JSON.stringify(s.args, null, 2).replace(/[{}]/g, '').trim()})</code></pre>`;
    } else if (s.k === 'obs') {
      div.innerHTML = `<div class="ag-head" style="color:${s.error ? 'var(--red)' : 'var(--amber)'}"><i data-lucide="inbox" class="lc"></i> Observation (tool output, fed into the next context)</div>
        <code style="display:block;padding:8px 12px;margin-top:6px;${s.error ? 'color:var(--red);border-color:rgba(239,123,109,0.4)' : ''}">${s.text}</code>`;
    } else {
      div.classList.add('ag-done');
      div.innerHTML = `<div class="ag-head" style="color:var(--signal)"><i data-lucide="circle-check" class="lc"></i> Final answer</div><div>${s.text}</div>`;
    }
    return div;
  }

  function render() {
    const t = TRACES[trace];
    feed.innerHTML = '';
    for (let i = 0; i < step; i++) feed.appendChild(card(t.steps[i]));
    document.getElementById('ag-pos').textContent = `${step} / ${t.steps.length}`;
    document.getElementById('ag-next').disabled = step >= t.steps.length;
    document.getElementById('ag-note').textContent = step >= t.steps.length ? t.note : '';
    if (step > 0) feed.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  document.getElementById('ag-trace').addEventListener('change', function () { trace = this.value; step = 0; render(); });
  document.getElementById('ag-next').addEventListener('click', () => { step++; render(); });
  document.getElementById('ag-reset').addEventListener('click', () => { step = 0; render(); });

  step = 1; // show the user message by default
  render();
}

document.addEventListener('DOMContentLoaded', initAgentLoopLab);
