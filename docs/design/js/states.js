// Switches a screen between its states. #full shows the "full" sample, #e-chess shows that event, #o-chess shows it to an organizer.
let current;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const Dialogs = {
  cancelEvent: (ev, done) => { const n = active(ev); confirmDialog({ title: `Cancel ${esc(ev.name)}?`, keep: 'Keep event', yes: 'Cancel event', reason: { label: 'Reason (optional)', hint: 'Shown on the event page.' },
    body: (n ? `<p><b>${n === 1 ? '1 active registration' : `All ${n} active registrations`} will be cancelled too.</b> The portal doesn’t send emails, so tell people yourself.</p>` : '<p>Nobody is registered for this event.</p>') + '<p>You can’t undo this.</p>',
    onYes: why => { store.cancelled[ev.id] = why; save(); done(n ? `Event cancelled, with ${plural(n, 'registration')}.` : 'Event cancelled.'); } }); },
  deleteEvent: (ev, done) => active(ev) ? notify(`${ev.name} can’t be deleted, because it has ${plural(active(ev), 'active registration')}. Cancel the event instead.`, 'bad', { label: 'Cancel event', run: () => Dialogs.cancelEvent(ev, done) })
    : confirmDialog({ title: `Delete ${esc(ev.name)}?`, body: '<p>The event and any cancelled registrations will be permanently removed. You can’t undo this.</p>', keep: 'Keep event', yes: 'Delete event', onYes: () => { store.deleted.push(ev.id); save(); done('Event deleted.', true); } }),
  cancelPerson: (ev, p, done) => confirmDialog({ title: `Cancel ${esc(p.name)}’s registration?`, body: `<p>Their seat at ${esc(ev.name)} becomes free immediately. ${status(ev) === 'upcoming' ? 'They can register again while seats are left.' : 'The event has started, so they can’t register again.'}</p><p>The portal doesn’t send emails, so tell them yourself.</p>`, keep: 'Keep registration', yes: 'Cancel registration', onYes: () => { setReg(ev, p.email, 'cancelled'); done('Registration cancelled. The seat is free again.'); } })
};
// A message that survives moving to the next screen.
const go = (to, text) => { if (text) { store.flash = text; save(); } location.href = to; };

function screen(cfg) {
  const file = location.pathname.split('/').pop().replace('.html', ''), keys = Object.keys(cfg.states);
  const show = () => {
    const h = location.hash.slice(1), id = /^[eo]-/.test(h) ? h.slice(2) : '', ev = id ? live(id) : null;
    if (id && !ev) return location.replace('not-found.html');
    if (ev && cfg.role === 'organizer' && ev.owner !== 'meera') return location.replace('no-access.html#organizer');
    const away = ev && cfg.guard?.(ev);                      // a link this screen can't serve goes somewhere useful
    if (away) return location.replace(away);
    const key = ev ? cfg.pick(ev) : keys.includes(h) ? h : keys[0], st = cfg.states[key];
    const c = current = { key, ev: ev || (st.ev && base(st.ev)), sample: !ev };
    if (h.startsWith('o-') && ev.owner === 'meera') return location.replace(`organizer-event-details.html#e-${ev.id}`);
    document.querySelectorAll('body>dialog,.toasts').forEach(n => n.remove());
    const role = h.startsWith('o-') ? 'organizer' : st.role || cfg.role; c.role = role;
    document.getElementById('app').innerHTML = shell(role, st.nav || cfg.nav, st.view(c));
    document.title = `${cfg.title} | Event Portal`;
    scrollTo(0, 0);
    st.ready?.(c); 
    if (store.flash) { notify(store.flash); delete store.flash; save(); document.getElementById('main').focus({ preventScroll: true }); }
    if (st.say) notify(st.say[1], st.say[0]);
    const list = keys.map(k => [k, cfg.states[k].label]);
    if (parent !== window) parent.postMessage({ type: 'screen', file, state: key, own: !!ev }, '*');
    else switcher(list, key);
  };
  addEventListener('hashchange', show);
  show();
}
// Opened on its own, a screen carries a small switcher. In the viewer the toolbar does this job.
function switcher(list, key) {
  let s = document.getElementById('switcher');
  if (!s) { s = document.createElement('div'); s.id = 'switcher'; document.body.append(s); }
  s.innerHTML = `<label for="sw">Design state</label><select id="sw" class="input">${list.map(([k, l]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  s.querySelector('select').onchange = e => { location.hash = e.target.value; };
}
const busy = (b, text, then) => { b.disabled = true; b.setAttribute('aria-busy', 'true'); b.textContent = text; setTimeout(then, 600); };

// Search, filters, tabs, sort and pages for any list.
// A filter is { id, label, options: [[value, label]], start: [], test(item, value) }, or { type: 'dates' }.
function lister({ hiddenBy, root, items, text, filters = [], sorts, per, sizes, render, noun, searchLabel, tabs, onTab }) {
  const start = () => ({ q: '', sort: sorts[0].id, ...Object.fromEntries(filters.map(f => [f.id, f.options ? [...(f.start || [])] : f.type === 'dates' ? ['', ''] : false])) });
  let f = start(), page = 1, size = per, tab = tabs?.start, timer;
  const inner = (x, p) => x.options ? x.options.map(([v, l]) => `<label class="check"><input type="checkbox" id="${p}${x.id}-${v}" data-f="${x.id}" value="${v}">${l}</label>`).join('') : ['From', 'To'].map((l, i) => `<div class="field"><label for="${p}${x.id}-${i}">${l}</label><input class="input" type="date" id="${p}${x.id}-${i}" data-f="${x.id}" data-i="${i}"></div>`).join('');
  const one = (x, p) => x.type === 'check' ? `<label class="check"><input type="checkbox" id="${p}${x.id}" data-f="${x.id}">${x.label}</label>`
    : p === 'f-' ? `<details class="pick"><summary class="input" data-sum="${x.id}"><span>${x.label}</span>${I('chev')}</summary><fieldset class="pop"><legend class="sr">${x.label}</legend>${inner(x, p)}</fieldset></details>` : `<fieldset class="pop"><legend class="legend-t">${x.label}</legend>${inner(x, p)}</fieldset>`;
  const sortBox = p => `<div class="field sort"><label for="${p}sort">Sort by</label><select class="input" id="${p}sort" data-f="sort">${sorts.map(s => `<option value="${s.id}">${s.label}</option>`).join('')}</select></div>`;
  root.innerHTML = `${tabs ? `<div class="tabs" role="tablist" aria-label="${tabs.label}">${tabs.list.map(([id, l]) => `<button role="tab" id="tab-${id}" data-tab="${id}" aria-controls="results">${l}</button>`).join('')}</div>` : ''}
    <div class="tools ${filters.length > 2 ? 'many' : ''}" role="search"><div class="field search"><label for="q">${searchLabel}</label><div class="search-box">${I('search')}<input class="input" id="q" type="search" autocomplete="off"></div></div><div class="inline-filters">${filters.map(x => one(x, 'f-')).join('')}${sortBox('f-')}</div><button class="btn second filter-btn" data-open="sheet">${I('filter')}${filters.length ? 'Filters and sort' : 'Sort'}</button></div>
    <div class="row chips"></div><div class="results" id="results" ${tabs ? 'role="tabpanel" tabindex="-1"' : ''}></div>
    <dialog class="sheet" id="sheet" aria-labelledby="sheet-h"><div class="modal-body"><h2 id="sheet-h">${filters.length ? 'Filters and sort' : 'Sort'}</h2>${filters.map(x => one(x, 'm-')).join('')}${sortBox('m-')}<div class="row"><button class="btn" data-close>Show results</button></div></div></dialog>`;
  const $ = s => root.querySelector(s), chips = $('.chips'), res = $('.results'), q = $('#q');
  const passes = (x, i) => { const v = f[x.id]; return x.options ? !v.length || v.some(o => x.test(i, o)) : x.type === 'dates' ? (!v[0] || i.end.slice(0, 10) >= v[0]) && (!v[1] || i.start.slice(0, 10) <= v[1]) : !v || x.test(i); };
  const found = () => items().filter(i => text(i).toLowerCase().includes(f.q.trim().toLowerCase()) && filters.every(x => passes(x, i)));
  const changed = () => { const s = start(); return f.q || filters.some(x => JSON.stringify([...[f[x.id]].flat()].sort()) !== JSON.stringify([...[s[x.id]].flat()].sort())); };
  // A link to what the starting filter leaves out.
  const rest = () => { if (!hiddenBy || !f[hiddenBy.id].length) return ''; const n = items().filter(i => hiddenBy.values.some(v => !f[hiddenBy.id].includes(v) && filters.find(x => x.id === hiddenBy.id).test(i, v))).length; return n && !hiddenBy.values.some(v => f[hiddenBy.id].includes(v)) ? `<button class="linkish" data-rest>${hiddenBy.label} (${n})</button>` : ''; };
  const draw = () => {
    const keep = document.activeElement?.dataset?.k;
    root.querySelectorAll('[data-f]').forEach(n => { const v = f[n.dataset.f]; if (n.type === 'checkbox') n.checked = Array.isArray(v) ? v.includes(n.value) : v; else n.value = n.dataset.i ? v[n.dataset.i] : v; });
    filters.forEach(x => { const s = $(`[data-sum="${x.id}"] span`), n = [f[x.id]].flat().filter(Boolean).length; if (s) s.textContent = x.label + (n ? ` (${n})` : ''); });
    const tags = filters.flatMap(x => x.options ? f[x.id].map(v => [x.id, v, x.options.find(o => o[0] === v)[1]]) : x.type === 'dates' ? f[x.id].flatMap((v, i) => v ? [[x.id, i, `${i ? 'To' : 'From'} ${short(v)}`]] : []) : f[x.id] ? [[x.id, '', x.label]] : []);
    chips.innerHTML = tags.map(([id, v, l]) => `<button class="chip" data-drop="${id}" data-v="${v}" aria-label="Remove filter: ${l}">${l}${I('x')}</button>`).join('') + (changed() ? '<button class="btn second" data-clear>Clear filters</button>' : '') + rest();
    let all = found();
    if (tabs) { root.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === tab, t = tabs.list.find(x => x[0] === b.dataset.tab); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; b.textContent = `${t[1]} (${items().filter(t[2]).length})`; }); res.setAttribute('aria-labelledby', 'tab-' + tab); all = all.filter(tabs.list.find(x => x[0] === tab)[2]); }
    const hit = all.sort(sorts.find(s => s.id === f.sort).by), pages = Math.max(1, Math.ceil(hit.length / size)); page = Math.min(page, pages);
    const from = (page - 1) * size, part = hit.slice(from, from + size);
    res.innerHTML = !hit.length ? (changed() || !tabs ? empty('search', `No ${noun} match`, 'Try another word, or clear the filters.', '<button class="btn second" data-clear>Clear filters</button>') : empty(...tabs.empty(tab)))
      : render(part, f.sort, tab) + `<div class="foot"><nav class="pages" aria-label="Pages">${pages > 1 ? `<button data-page="${page - 1}" data-k="prev" ${page === 1 ? 'disabled' : ''}>Previous</button>${Array.from({ length: pages }, (_, i) => `<button data-page="${i + 1}" data-k="p${i + 1}" ${i + 1 === page ? 'aria-current="page"' : ''} aria-label="Page ${i + 1}">${i + 1}</button>`).join('')}<button data-page="${page + 1}" data-k="next" ${page === pages ? 'disabled' : ''}>Next</button>` : ''}<span class="muted" role="status">${from + 1} to ${from + part.length} of ${hit.length} ${hit.length === 1 ? noun.replace(/s$/, '') : noun}</span></nav>${sizes ? `<div class="size"><label for="size">Per page</label><select class="input" id="size" data-size>${sizes.map(n => `<option ${n === size ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` : ''}</div>`;
    if (keep) res.querySelector(`[data-k="${keep}"]`)?.focus();
    onTab?.(tab, hit);
  };
  q.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { f.q = q.value; page = 1; draw(); }, 400); };
  root.onchange = e => { const n = e.target, k = n.dataset.f; if ('size' in n.dataset) { size = +n.value; page = 1; draw(); $('#size')?.focus(); return; } if (!k) return;
    if (n.type === 'checkbox') f[k] = Array.isArray(f[k]) ? n.checked ? [...f[k], n.value] : f[k].filter(v => v !== n.value) : n.checked; else if (n.dataset.i) f[k][n.dataset.i] = n.value; else f[k] = n.value; page = 1; draw(); };
  root.onkeydown = e => { if (!e.target.dataset.tab || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const ids = tabs.list.map(t => t[0]), n = ids[(ids.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length]; tab = n; page = 1; draw(); $(`[data-tab="${n}"]`).focus(); };
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) { tab = b.dataset.tab; page = 1; draw(); }
    if (b.dataset.drop) { const k = b.dataset.drop; f[k] = Array.isArray(f[k]) ? b.dataset.v.length === 1 && /[01]/.test(b.dataset.v) ? f[k].map((v, i) => i === +b.dataset.v ? '' : v) : f[k].filter(v => v !== b.dataset.v) : false; page = 1; draw(); q.focus(); }
    if ('rest' in b.dataset) { f[hiddenBy.id] = [...f[hiddenBy.id], ...hiddenBy.values]; page = 1; draw(); q.focus(); }
    if ('clear' in b.dataset) { f = { ...start(), sort: f.sort }; q.value = ''; page = 1; draw(); q.focus(); }
    if (b.dataset.page) { page = +b.dataset.page; draw(); }
    if (b.dataset.sort) { const [a, z] = [b.dataset.sort + '-asc', b.dataset.sort + '-desc']; f.sort = f.sort === a ? z : a; page = 1; draw(); } });
  draw();
  return { draw, search: t => { q.value = f.q = t; draw(); }, show: t => { tab = t; page = 1; draw(); }, set: (k, v) => { f[k] = v; draw(); } };
}
const cmp = fn => (a, b) => fn(a) < fn(b) ? -1 : fn(a) > fn(b) ? 1 : 0;
const both = (id, label1, label2, fn) => [{ id: id + '-asc', label: label1, by: cmp(fn) }, { id: id + '-desc', label: label2, by: (a, b) => cmp(fn)(b, a) }];
const th = (id, label, sort) => { const on = sort.startsWith(id + '-'), asc = sort.endsWith('asc'); return `<th scope="col" ${on ? `aria-sort="${asc ? 'ascending' : 'descending'}"` : ''}><button data-sort="${id}" data-k="s-${id}">${label}${on ? I(asc ? 'up' : 'down') : ''}</button></th>`; };
// The viewer's Reset button.
addEventListener('message', e => { if (e.source === parent && e.data?.type === 'reset') { store = fresh(); save(); location.reload(); } });
// Redraw after a change, keeping the message.
const again = c => t => { store.flash = t; save(); c.sample ? location.hash = 'e-' + c.ev.id : dispatchEvent(new Event('hashchange')); };
// After a list changes, keep the keyboard in the list.
const settle = t => { notify(t); const r = document.getElementById('results'); if (r) { r.tabIndex = -1; r.focus({ preventScroll: true }); } };
