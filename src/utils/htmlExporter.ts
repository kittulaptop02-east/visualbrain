import { BrainState } from '../types';

/**
 * Generates a genuinely self-contained single HTML file (HTML, CSS, and vanilla JS
 * embedded in one file with zero build step) containing the user's full second brain
 * snapshot: Quick Capture, PARA folders, [[linking]] & backlinks, interactive graph,
 * Daily Journal mode, Today resurfacing, Insights, Search, and JSON/Markdown export.
 */
export function buildStandaloneHtmlExport(state: BrainState): string {
  const safeJson = JSON.stringify(state)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>VisualBrain — Standalone Second Brain</title>
<style>
  :root {
    --bg: #f6f7f9;
    --surface: #ffffff;
    --surface-2: #f1f3f6;
    --border: #e4e7ec;
    --text: #111827;
    --muted: #64748b;
    --accent: #0d9488;
    --accent-soft: rgba(13, 148, 136, 0.12);
    --idea: #d97706;
    --task: #059669;
    --source: #4f46e5;
    --person: #e11d48;
    --project: #0d9488;
  }
  .dark {
    --bg: #0c0f14;
    --surface: #131820;
    --surface-2: #1a212c;
    --border: #232a36;
    --text: #f1f5f9;
    --muted: #94a3b8;
    --accent: #2dd4bf;
    --accent-soft: rgba(45, 212, 191, 0.15);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: var(--bg);
    color: var(--text);
    height: 100vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
  }
  .brand { font-weight: 700; font-size: 16px; letter-spacing: -0.02em; white-space: nowrap; }
  .qc { display: flex; flex: 1; gap: 8px; max-width: 680px; }
  input, textarea, select {
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text);
    border-radius: 8px;
    padding: 7px 10px;
    font: inherit;
    font-size: 13px;
  }
  input:focus, textarea:focus, select:focus { outline: 2px solid var(--accent); outline-offset: 1px; }
  .qc input { flex: 1; min-width: 0; }
  button {
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    border-radius: 8px;
    padding: 7px 12px;
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
  }
  button.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
  .dark button.primary { color: #062522; font-weight: 600; }
  button.active { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
  .shell { display: flex; flex: 1; min-height: 0; }
  aside {
    width: 240px;
    background: var(--surface);
    border-right: 1px solid var(--border);
    padding: 12px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .right {
    width: 270px;
    border-right: none;
    border-left: 1px solid var(--border);
  }
  main { flex: 1; min-width: 0; overflow-y: auto; padding: 18px; position: relative; }
  .nav-group { display: flex; flex-direction: column; gap: 4px; }
  .nav-label { font-size: 11px; color: var(--muted); font-weight: 600; padding: 0 8px 4px; }
  .nav-btn {
    text-align: left;
    border: none;
    background: transparent;
    display: flex;
    justify-content: space-between;
    padding: 7px 8px;
    border-radius: 7px;
  }
  .nav-btn:hover { background: var(--surface-2); }
  .nav-btn.active { background: var(--accent-soft); color: var(--accent); }
  .muted { color: var(--muted); font-size: 12px; }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 14px;
    margin-bottom: 12px;
  }
  .editor-title {
    width: 100%;
    font-size: 22px;
    font-weight: 600;
    background: transparent;
    border: none;
    padding: 4px 0;
    margin-bottom: 8px;
  }
  .editor-body {
    width: 100%;
    min-height: 320px;
    resize: vertical;
    line-height: 1.6;
    background: var(--surface);
  }
  .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .link-item {
    display: block;
    width: 100%;
    text-align: left;
    border: 1px solid var(--border);
    background: var(--surface-2);
    padding: 7px 9px;
    border-radius: 7px;
    margin-bottom: 6px;
    font-size: 12.5px;
  }
  svg.graph { width: 100%; height: calc(100vh - 110px); background: var(--surface); border: 1px solid var(--border); border-radius: 12px; }
  .grid-2 { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; }
  .stat { font-size: 26px; font-weight: 600; font-variant-numeric: tabular-nums; }
  @media (max-width: 900px) {
    .right { display: none; }
    aside { width: 180px; }
  }
  @media (max-width: 640px) {
    .shell { flex-direction: column; }
    aside { width: 100%; max-height: 160px; border-right: none; border-bottom: 1px solid var(--border); }
  }
</style>
</head>
<body>
<header>
  <span class="brand">VisualBrain</span>
  <form class="qc" id="qcForm">
    <input id="qcTitle" placeholder="Quick capture a thought to Inbox..." required />
    <input id="qcTags" placeholder="#tags" style="max-width:130px" />
    <button type="submit" class="primary">Capture</button>
  </form>
  <button id="themeBtn" type="button" aria-label="Toggle theme">Theme</button>
</header>
<div class="shell">
  <aside id="leftNav"></aside>
  <main id="mainView"></main>
  <aside class="right" id="rightPanel"></aside>
</div>
<script>
const STORAGE_KEY = 'visualbrain_standalone_v1';
const INITIAL_DATA = ${safeJson};
const TYPE_COLORS = { idea: '#d97706', task: '#059669', source: '#4f46e5', person: '#e11d48', project: '#0284c7' };
const FOLDERS = ['inbox', 'projects', 'areas', 'resources', 'archive'];

let state = loadState();
let view = 'graph';
let folderFilter = 'all';
let searchQuery = '';
let activeNoteId = state.notes[0] ? state.notes[0].id : null;

function initTheme() {
  const saved = localStorage.getItem('vb_standalone_theme');
  const dark = saved ? saved === 'dark' : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}
document.getElementById('themeBtn').onclick = () => {
  const next = !document.documentElement.classList.contains('dark');
  document.documentElement.classList.toggle('dark', next);
  localStorage.setItem('vb_standalone_theme', next ? 'dark' : 'light');
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.notes)) return parsed;
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(INITIAL_DATA));
}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}
function extractLinks(text) {
  const re = /\\[\\[([^\\]|]+)(?:\\|[^\\]]+)?\\]\\]/g;
  const out = []; const seen = new Set(); let m;
  while ((m = re.exec(text || '')) !== null) {
    const t = m[1].trim();
    if (t && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); out.push(t); }
  }
  return out;
}
function getBacklinks(note) {
  const k = note.title.trim().toLowerCase();
  return state.notes.filter(n => n.id !== note.id && extractLinks(n.body).some(l => l.toLowerCase() === k));
}
function getOutgoing(note) {
  const map = new Map(state.notes.map(n => [n.title.trim().toLowerCase(), n]));
  return extractLinks(note.body).map(t => map.get(t.toLowerCase())).filter(n => n && n.id !== note.id);
}
function getOrphans() {
  return state.notes.filter(n => getBacklinks(n).length === 0 && getOutgoing(n).length === 0);
}
function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function openDailyJournal() {
  const key = todayKey();
  const id = 'journal-' + key;
  let note = state.notes.find(n => n.id === id);
  if (!note) {
    note = {
      id,
      title: 'Daily Journal — ' + key,
      type: 'idea',
      folder: 'areas',
      tags: ['journal', 'date-' + key],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      body: '## Gratitude\\n- \\n- \\n- \\n\\n## Daily Highlights\\n- \\n- \\n\\n## Quick Task Check-ins\\n- [ ] Top priority for today\\n- [ ] Midday reset\\n- [ ] Review Inbox notes\\n\\n## Notes & Reflections\\n'
    };
    state.notes.unshift(note);
    saveState();
  }
  activeNoteId = note.id;
  view = 'editor';
  render();
}
function downloadFile(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
}
document.getElementById('qcForm').onsubmit = (e) => {
  e.preventDefault();
  const titleEl = document.getElementById('qcTitle');
  const tagsEl = document.getElementById('qcTags');
  const title = titleEl.value.trim();
  if (!title) return;
  const tags = tagsEl.value.split(/[,\\s]+/).map(s => s.replace(/^#+/, '').toLowerCase()).filter(Boolean);
  const note = {
    id: 'n-' + Date.now(),
    title,
    body: '',
    type: 'idea',
    folder: 'inbox',
    tags,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.notes.unshift(note);
  activeNoteId = note.id;
  titleEl.value = '';
  tagsEl.value = '';
  saveState();
  render();
};
window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    view = 'list';
    render();
    setTimeout(() => { const el = document.getElementById('searchInput'); if (el) el.focus(); }, 20);
  } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
    e.preventDefault();
    document.getElementById('qcTitle').focus();
  } else if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && e.key.toLowerCase() === 'g') {
    view = 'graph'; render();
  }
});

function renderLeft() {
  const el = document.getElementById('leftNav');
  const counts = {}; FOLDERS.forEach(f => counts[f] = state.notes.filter(n => n.folder === f).length);
  el.innerHTML = \`
    <div class="nav-group">
      <div class="nav-label">Views</div>
      <button class="nav-btn \${view==='graph'?'active':''}" onclick="view='graph';render()">Graph</button>
      <button class="nav-btn \${view==='list'?'active':''}" onclick="view='list';render()">Notes <span>\${state.notes.length}</span></button>
      <button class="nav-btn" onclick="openDailyJournal()">Daily Journal</button>
      <button class="nav-btn \${view==='today'?'active':''}" onclick="view='today';render()">Today <span>\${getOrphans().length}</span></button>
      <button class="nav-btn \${view==='insights'?'active':''}" onclick="view='insights';render()">Insights</button>
    </div>
    <div class="nav-group">
      <div class="nav-label">PARA Folders</div>
      <button class="nav-btn \${folderFilter==='all'?'active':''}" onclick="folderFilter='all';view='list';render()">All <span>\${state.notes.length}</span></button>
      \${FOLDERS.map(f => \`<button class="nav-btn \${folderFilter===f?'active':''}" onclick="folderFilter='\${f}';view='list';render()">\${f[0].toUpperCase()+f.slice(1)} <span>\${counts[f]}</span></button>\`).join('')}
    </div>
    <div class="nav-group">
      <div class="nav-label">Backup</div>
      <button class="nav-btn" onclick="downloadFile('visualbrain.json', JSON.stringify(state,null,2), 'application/json')">Export JSON</button>
      <button class="nav-btn" onclick="downloadFile('visualbrain.md', state.notes.map(n=>'# '+n.title+'\\n\\n'+n.body).join('\\n\\n---\\n\\n'), 'text/markdown')">Export Markdown</button>
    </div>
  \`;
}

function renderRight() {
  const el = document.getElementById('rightPanel');
  const note = state.notes.find(n => n.id === activeNoteId);
  if (!note) { el.innerHTML = '<p class="muted">Select a note to see its connections.</p>'; return; }
  const back = getBacklinks(note);
  const out = getOutgoing(note);
  const other = state.notes.filter(n => n.id !== note.id);
  el.innerHTML = \`
    <div class="nav-group">
      <div class="nav-label">Selected Note</div>
      <strong>\${escapeHtml(note.title)}</strong>
      <div class="muted">\${note.type} · \${note.folder}</div>
    </div>
    <div class="nav-group">
      <div class="nav-label">Link to...</div>
      <select id="linkSelect">
        <option value="">Choose note...</option>
        \${other.map(o => \`<option value="\${escapeAttr(o.title)}">\${escapeHtml(o.title)}</option>\`).join('')}
      </select>
      <button onclick="addLinkToActive()">Insert [[Link]]</button>
    </div>
    <div class="nav-group">
      <div class="nav-label">Backlinks (\${back.length})</div>
      \${back.length ? back.map(b => \`<button class="link-item" onclick="activeNoteId='\${b.id}';view='editor';render()">\${escapeHtml(b.title)}</button>\`).join('') : '<span class="muted">No backlinks yet.</span>'}
    </div>
    <div class="nav-group">
      <div class="nav-label">Outgoing (\${out.length})</div>
      \${out.length ? out.map(o => \`<button class="link-item" onclick="activeNoteId='\${o.id}';view='editor';render()">\${escapeHtml(o.title)}</button>\`).join('') : '<span class="muted">No outgoing links.</span>'}
    </div>
  \`;
}

function addLinkToActive() {
  const sel = document.getElementById('linkSelect');
  const note = state.notes.find(n => n.id === activeNoteId);
  if (!sel || !sel.value || !note) return;
  const token = '[[' + sel.value + ']]';
  if (!note.body.includes(token)) {
    note.body = (note.body.trim() ? note.body.trim() + '\\n\\n' : '') + 'Related: ' + token;
    note.updatedAt = new Date().toISOString();
    saveState();
    render();
  }
}

function renderGraph(container) {
  const w = Math.max(600, container.clientWidth - 36);
  const h = Math.max(440, window.innerHeight - 115);
  const titleMap = new Map(state.notes.map(n => [n.title.trim().toLowerCase(), n.id]));
  const nodes = state.notes.map((n, i) => ({
    id: n.id, title: n.title, type: n.type,
    x: w / 2 + Math.cos(i * 2.399) * Math.min(w, h) * 0.34,
    y: h / 2 + Math.sin(i * 2.399) * Math.min(w, h) * 0.34,
    deg: 0
  }));
  const byId = new Map(nodes.map(n => [n.id, n]));
  const edges = [];
  state.notes.forEach(n => {
    extractLinks(n.body).forEach(t => {
      const targetId = titleMap.get(t.toLowerCase());
      if (targetId && targetId !== n.id) {
        edges.push({ a: byId.get(n.id), b: byId.get(targetId) });
        byId.get(n.id).deg++;
        byId.get(targetId).deg++;
      }
    });
  });
  // Light force settling
  for (let iter = 0; iter < 120; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x, dy = nodes[j].y - nodes[i].y;
        const d2 = dx * dx + dy * dy + 1;
        const f = 2600 / d2;
        nodes[i].x -= dx * f * 0.08; nodes[i].y -= dy * f * 0.08;
        nodes[j].x += dx * f * 0.08; nodes[j].y += dy * f * 0.08;
      }
    }
    edges.forEach(e => {
      const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = (d - 120) * 0.05;
      const ux = dx / d, uy = dy / d;
      e.a.x += ux * pull; e.a.y += uy * pull;
      e.b.x -= ux * pull; e.b.y -= uy * pull;
    });
    nodes.forEach(n => {
      n.x += (w / 2 - n.x) * 0.02; n.y += (h / 2 - n.y) * 0.02;
      n.x = Math.max(40, Math.min(w - 40, n.x));
      n.y = Math.max(40, Math.min(h - 40, n.y));
    });
  }
  const edgeSvg = edges.map(e => \`<line x1="\${e.a.x}" y1="\${e.a.y}" x2="\${e.b.x}" y2="\${e.b.y}" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.3" />\`).join('');
  const nodeSvg = nodes.map(n => \`
    <g style="cursor:pointer" onclick="activeNoteId='\${n.id}';view='editor';render()">
      <circle cx="\${n.x}" cy="\${n.y}" r="\${8 + Math.min(12, n.deg * 2)}" fill="\${TYPE_COLORS[n.type] || '#0d9488'}" />
      <text x="\${n.x}" y="\${n.y + 22 + Math.min(6, n.deg)}" text-anchor="middle" font-size="11" fill="currentColor">\${escapeHtml(n.title.length > 22 ? n.title.slice(0,21)+'…' : n.title)}</text>
    </g>
  \`).join('');
  container.innerHTML = \`<svg class="graph" viewBox="0 0 \${w} \${h}">\${edgeSvg}\${nodeSvg}</svg>\`;
}

function renderMain() {
  const el = document.getElementById('mainView');
  if (view === 'graph') return renderGraph(el);
  if (view === 'list') {
    const q = searchQuery.toLowerCase();
    const list = state.notes.filter(n => (folderFilter==='all' || n.folder===folderFilter) && (!q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q) || n.tags.join(' ').toLowerCase().includes(q)));
    el.innerHTML = \`
      <div class="row" style="margin-bottom:14px">
        <input id="searchInput" value="\${escapeAttr(searchQuery)}" oninput="searchQuery=this.value;renderMain()" placeholder="Search notes, bodies, tags..." style="flex:1;max-width:420px" />
        <span class="muted">\${list.length} note(s)</span>
      </div>
      <div class="grid-2">
        \${list.map(n => \`
          <div class="card" style="cursor:pointer" onclick="activeNoteId='\${n.id}';view='editor';render()">
            <div class="muted">\${n.type} · \${n.folder}</div>
            <div style="font-weight:600;margin:4px 0">\${escapeHtml(n.title)}</div>
            <div class="muted">\${escapeHtml((n.body||'').slice(0,110))}</div>
          </div>
        \`).join('')}
      </div>
    \`;
    return;
  }
  if (view === 'editor') {
    const note = state.notes.find(n => n.id === activeNoteId);
    if (!note) { el.innerHTML = '<p class="muted">No note selected.</p>'; return; }
    el.innerHTML = \`
      <div class="card">
        <div class="row" style="margin-bottom:10px">
          <select onchange="updateActive('type', this.value)">\${Object.keys(TYPE_COLORS).map(t => \`<option value="\${t}" \${note.type===t?'selected':''}>\${t}</option>\`).join('')}</select>
          <select onchange="updateActive('folder', this.value)">\${FOLDERS.map(f => \`<option value="\${f}" \${note.folder===f?'selected':''}>\${f}</option>\`).join('')}</select>
          <input value="\${escapeAttr(note.tags.join(', '))}" onchange="updateActive('tags', this.value.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean))" placeholder="tags" />
        </div>
        <input class="editor-title" value="\${escapeAttr(note.title)}" oninput="updateActive('title', this.value)" />
        <textarea class="editor-body" oninput="updateActive('body', this.value)">\${escapeHtml(note.body)}</textarea>
      </div>
    \`;
    return;
  }
  if (view === 'today') {
    const orphans = getOrphans();
    const older = [...state.notes].sort((a,b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)).slice(0, 3);
    el.innerHTML = \`
      <h2>Today — Resurfacing</h2>
      <div class="grid-2">
        \${older.map(n => \`<div class="card" style="cursor:pointer" onclick="activeNoteId='\${n.id}';view='editor';render()"><div class="muted">Rediscover · \${n.type}</div><strong>\${escapeHtml(n.title)}</strong></div>\`).join('')}
      </div>
      <h3>Orphan Notes (\${orphans.length})</h3>
      <div class="grid-2">
        \${orphans.length ? orphans.map(n => \`<div class="card" style="cursor:pointer" onclick="activeNoteId='\${n.id}';view='editor';render()"><div class="muted">No links yet</div><strong>\${escapeHtml(n.title)}</strong></div>\`).join('') : '<p class="muted">All notes are connected.</p>'}
      </div>
    \`;
    return;
  }
  if (view === 'insights') {
    const orphans = getOrphans().length;
    const totalLinks = state.notes.reduce((sum, n) => sum + getOutgoing(n).length, 0);
    el.innerHTML = \`
      <h2>Insights</h2>
      <div class="grid-2">
        <div class="card"><div class="muted">Total Notes</div><div class="stat">\${state.notes.length}</div></div>
        <div class="card"><div class="muted">Total Links</div><div class="stat">\${totalLinks}</div></div>
        <div class="card"><div class="muted">Orphan Notes</div><div class="stat">\${orphans}</div></div>
        <div class="card"><div class="muted">Inbox</div><div class="stat">\${state.notes.filter(n=>n.folder==='inbox').length}</div></div>
      </div>
    \`;
  }
}

function updateActive(field, value) {
  const note = state.notes.find(n => n.id === activeNoteId);
  if (!note) return;
  note[field] = value;
  note.updatedAt = new Date().toISOString();
  saveState();
  renderLeft();
  renderRight();
}
function escapeHtml(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function escapeAttr(s) { return escapeHtml(s).replace(/'/g,'&#39;'); }
function render() { renderLeft(); renderMain(); renderRight(); }
initTheme();
render();
</script>
</body>
</html>`;
}
