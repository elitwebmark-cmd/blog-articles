/* Клік на суму частотності кластера → вікно з усіма запитами, їх частотністю та позицією.
   Дані: /clusters.json (генерується з семантичного ядра). Підключається сервером автоматично. */
(function () {
  'use strict';
  let DATA = null, loading = null;
  const load = () => loading || (loading = fetch('/clusters.json', { cache: 'no-cache' }).then(r => {
    if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
  }).then(d => (DATA = d)));

  const css = `
.cl-click{cursor:pointer;position:relative}
.cl-click:hover{background:#F4F0FA}
.cl-click:hover>div:first-child{text-decoration:underline}
.cl-click::after{content:'🔍';position:absolute;left:4px;top:8px;font-size:10px;opacity:0}
.cl-click:hover::after{opacity:.6}
.cl-ov{position:fixed;inset:0;z-index:3000;background:rgba(20,10,40,.55);display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;overflow:auto;font-family:'Mulish',sans-serif}
.cl-box{background:#fff;width:100%;max-width:860px;border-top:6px solid #5A3F8C;box-shadow:10px 10px 0 rgba(90,63,140,.3)}
.cl-head{display:flex;gap:12px;align-items:flex-start;padding:18px 22px 12px}
.cl-head h3{font-size:15px;font-weight:900;text-transform:uppercase;line-height:1.3}
.cl-head a{font-family:monospace;font-size:11px;color:#5A3F8C;word-break:break-all}
.cl-x{margin-left:auto;background:#000;color:#fff;border:0;font-size:16px;width:34px;height:34px;cursor:pointer;flex:none}
.cl-x:hover{background:#FE391F}
.cl-kpis{display:flex;gap:10px;padding:0 22px 12px;flex-wrap:wrap}
.cl-kpi{background:#F8F7FA;padding:8px 12px;border-left:4px solid #5A3F8C;min-width:120px}
.cl-kpi b{display:block;font-size:18px;font-weight:900}
.cl-kpi span{font-size:9px;font-weight:800;text-transform:uppercase;color:#5A5A5A;letter-spacing:.4px}
.cl-tools{display:flex;gap:8px;padding:0 22px 10px;align-items:center;flex-wrap:wrap}
.cl-tools input{flex:1;min-width:180px;font-family:inherit;font-size:13px;padding:8px 10px;border:2px solid #DDD}
.cl-tools input:focus{outline:none;border-color:#5A3F8C}
.cl-tools button{font-family:inherit;font-size:11px;font-weight:800;text-transform:uppercase;padding:9px 12px;border:0;background:#5A3F8C;color:#fff;cursor:pointer}
.cl-tools button:hover{background:#FE391F}
.cl-note{font-size:11px;color:#777}
.cl-tw{max-height:60vh;overflow:auto;border-top:1px solid #EEE}
.cl-t{width:100%;border-collapse:collapse;font-size:13px}
.cl-t th{position:sticky;top:0;background:#000;color:#fff;font-size:10px;font-weight:800;text-transform:uppercase;padding:9px 12px;text-align:left;cursor:pointer;white-space:nowrap;user-select:none}
.cl-t th.n,.cl-t td.n{text-align:right}
.cl-t th:hover{background:#5A3F8C}
.cl-t th.on::after{content:' ↓'}.cl-t th.on.asc::after{content:' ↑'}
.cl-t td{padding:7px 12px;border-bottom:1px solid #F0F0F0}
.cl-t tr:hover td{background:#FAF8FD}
.cl-t td.n{font-variant-numeric:tabular-nums;font-weight:800}
.cl-t .na{color:#BBB;font-weight:400}
.cl-up{color:#0F6E56;font-size:11px}.cl-dn{color:#9F2D26;font-size:11px}
.cl-empty{padding:30px;text-align:center;color:#777}
`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));

  const fmt = n => n == null ? '—' : n.toLocaleString('uk-UA').replace(/\u00a0/g, ' ');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const posColor = p => p == null ? '#BBB' : p <= 3 ? '#0F6E56' : p <= 10 ? '#3E8E7E' : p <= 20 ? '#856404' : p <= 50 ? '#C77C02' : '#9F2D26';
  const norm = u => (u || '').trim().replace(/\/+$/, '');

  // позначаємо клітинки «Кластер» як клікабельні
  function mark() {
    document.querySelectorAll('#tbody tr, #ntBody tr').forEach(tr => {
      const td = [...tr.children].find(td => / кл\.<\/div>\s*$/.test(td.innerHTML.trim()) || (td.dataset.keys && +td.dataset.keys > 0));
      if (!td || td.classList.contains('cl-click')) return;
      const url = tr.dataset.url || (tr.querySelector('a[href]') || {}).href;
      if (!url) return;
      td.classList.add('cl-click');
      td.title = 'Показати всі запити кластера';
      td.dataset.clUrl = url;
    });
  }
  document.addEventListener('click', e => {
    const td = e.target.closest('.cl-click');
    if (!td) return;
    e.stopPropagation();
    open(td.dataset.clUrl);
  }, true);

  let ov = null;
  function close() { if (ov) { ov.remove(); ov = null; document.body.style.overflow = ''; } }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  async function open(url) {
    close();
    ov = document.createElement('div'); ov.className = 'cl-ov';
    ov.innerHTML = '<div class="cl-box"><div class="cl-empty">Завантаження…</div></div>';
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    document.body.append(ov); document.body.style.overflow = 'hidden';
    try { await load(); } catch (err) { ov.querySelector('.cl-box').innerHTML = '<div class="cl-empty">Не вдалося завантажити дані кластерів: ' + esc(err.message) + '</div>'; return; }
    const rows = (DATA.clusters[norm(url)] || []).map(r => ({ k: r[0], f: r[1], p: r[2], pp: r[3] }));
    const m = DATA.meta || {};
    const sum = rows.reduce((a, r) => a + (r.f || 0), 0);
    const ps = rows.filter(r => r.p).map(r => r.p);
    const avg = ps.length ? (ps.reduce((a, b) => a + b, 0) / ps.length).toFixed(1) : '—';
    const top10 = ps.filter(p => p <= 10).length;
    const path = url.replace(/^https?:\/\/[^/]+/, '');
    const box = ov.querySelector('.cl-box');
    box.innerHTML = `
      <div class="cl-head"><div><h3>🔑 Запити кластера</h3><a href="${esc(url)}" target="_blank">${esc(path)}</a></div>
        <button class="cl-x" title="Закрити (Esc)">✕</button></div>
      <div class="cl-kpis">
        <div class="cl-kpi"><b>${fmt(sum)}</b><span>частотність · ${esc(m.freq || '')}</span></div>
        <div class="cl-kpi"><b>${rows.length}</b><span>запитів</span></div>
        <div class="cl-kpi"><b style="color:${posColor(+avg)}">${avg}</b><span>сер. поз. ${esc(m.pos || '')}</span></div>
        <div class="cl-kpi"><b>${top10}</b><span>у ТОП-10</span></div>
      </div>
      <div class="cl-tools"><input type="search" placeholder="Пошук запиту…"><button type="button" class="cl-copy">⧉ Копіювати таблицю</button>
        <span class="cl-note"></span></div>
      <div class="cl-tw"><table class="cl-t"><thead><tr>
        <th data-s="k">Запит</th><th class="n on" data-s="f">Частот.</th><th class="n" data-s="p">Поз. ${esc(m.pos || '')}</th><th class="n" data-s="d">Δ vs ${esc(m.prev || '')}</th>
      </tr></thead><tbody></tbody></table></div>`;
    box.querySelector('.cl-x').onclick = close;
    if (!rows.length) { box.querySelector('.cl-tw').innerHTML = '<div class="cl-empty">Для цієї сторінки немає запитів у семантичному ядрі.</div>'; return; }

    const tb = box.querySelector('tbody'), q = box.querySelector('input'), note = box.querySelector('.cl-note');
    let sortKey = 'f', asc = false;
    const delta = r => (r.p && r.pp) ? r.pp - r.p : null; // + = покращення
    const val = (r, k) => k === 'k' ? r.k : k === 'd' ? delta(r) : r[k];
    function render() {
      const s = q.value.trim().toLowerCase();
      const list = rows.filter(r => !s || r.k.toLowerCase().includes(s)).sort((a, b) => {
        let x = val(a, sortKey), y = val(b, sortKey);
        if (sortKey === 'k') return asc ? x.localeCompare(y, 'uk') : y.localeCompare(x, 'uk');
        if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; // порожні — завжди внизу
        return asc ? x - y : y - x;
      });
      tb.innerHTML = list.map(r => {
        const d = delta(r);
        const dh = d == null ? '<span class="na">—</span>' : d > 0 ? `<span class="cl-up">▲ ${+d.toFixed(1)}</span>` : d < 0 ? `<span class="cl-dn">▼ ${+(-d).toFixed(1)}</span>` : '<span class="na">0</span>';
        return `<tr><td>${esc(r.k)}</td><td class="n">${r.f == null ? '<span class="na">—</span>' : fmt(r.f)}</td>`
          + `<td class="n" style="color:${posColor(r.p)}">${r.p == null ? '<span class="na">—</span>' : +r.p.toFixed(1)}</td><td class="n">${dh}</td></tr>`;
      }).join('');
      note.textContent = s ? `${list.length} з ${rows.length}` : '';
      box.querySelectorAll('th').forEach(th => { th.classList.toggle('on', th.dataset.s === sortKey); th.classList.toggle('asc', th.dataset.s === sortKey && asc); });
      render.list = list;
    }
    box.querySelectorAll('th').forEach(th => th.onclick = () => {
      const k = th.dataset.s;
      if (k === sortKey) asc = !asc; else { sortKey = k; asc = (k === 'k' || k === 'p'); }
      render();
    });
    q.oninput = render;
    box.querySelector('.cl-copy').onclick = async () => {
      const tsv = ['Запит\tЧастотність\tПозиція ' + (m.pos || '') + '\tПозиція ' + (m.prev || '')]
        .concat(render.list.map(r => [r.k, r.f ?? '', r.p ?? '', r.pp ?? ''].join('\t'))).join('\n');
      try { await navigator.clipboard.writeText(tsv); note.textContent = '✓ Скопійовано — вставте в Excel / Google Sheets'; }
      catch { note.textContent = 'Не вдалося скопіювати'; }
    };
    render();
    q.focus();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark); else mark();
})();
