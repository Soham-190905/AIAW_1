// Shared pieces of markup. Each maps to a React component in the plan.
const ICONS = {
  check: '<path d="M4 12l5 5L20 6"/>', x: '<path d="M5 5l14 14M19 5L5 19"/>', alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.500v.5"/>',
  people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M17 5a3.500 3.500 0 010 6.500M18.500 14.500c2 .8 3 2.700 3 5.500"/>', flag: '<path d="M5 21V4h13l-3 4.500 3 4.500H5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', home: '<path d="M4 4h7v9H4zM15 4h5v5h-5zM15 13h5v7h-5zM4 17h7v3H4z"/>',
  cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.500-7 8-7s8 2 8 7"/>', out: '<path d="M14 4H5v16h9M10 12h11M17 8l4 4-4 4"/>',
  edit: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', file: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>', back: '<path d="M20 12H4M10 6l-6 6 6 6"/>', chev: '<path d="M6 9l6 6 6-6"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', plus: '<path d="M12 5v14M5 12h14"/>', lock: '<path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3"/>'
};
const I = n => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const D = s => new Date(s.length > 10 ? s : s + 'T12:00');
const short = s => `${D(s).getDate()} ${MON[D(s).getMonth()]}`;
const long = s => `${DAY[D(s).getDay()]}, ${D(s).getDate()} ${MONTH[D(s).getMonth()]} ${D(s).getFullYear()}`;
const multi = e => e.start.slice(0, 10) !== e.end.slice(0, 10);
const when = e => multi(e) ? `${long(e.start)}, ${e.start.slice(11)}, to ${long(e.end)}, ${e.end.slice(11)}` : `${long(e.start)}, ${e.start.slice(11)} to ${e.end.slice(11)}`;
const under = e => multi(e) ? `to ${short(e.end)} ${D(e.end).getFullYear()}` : `${DAY[D(e.start).getDay()]}, ${D(e.start).getFullYear()}`;
const dateBlock = (e, sub = under(e)) => `<span class="date">${short(e.start)}<small>${sub}</small></span>`;

const link = (file, state = '') => `${file}.html${state ? '#' + state : ''}`;
// Status is always a word, an icon and a colour.
const BADGE = { upcoming: ['cal', 'Upcoming'], ongoing: ['clock', 'Ongoing'], completed: ['flag', 'Completed'], cancelled: ['x', 'Cancelled'], full: ['people', 'Full'],
  active: ['check', 'Active'], regcancelled: ['x', 'Cancelled'] };
const badge = s => `<span class="badge is-${s}">${I(BADGE[s][0])}${BADGE[s][1]}</span>`;
const regBadge = st => badge(st === 'cancelled' ? 'regcancelled' : st).replace('class="badge', 'class="badge even'); // all the same width
const badges = e => `<span class="badges">${badge(status(e))}${isFull(e) ? badge('full') : ''}</span>`;
const seats = e => { const s = status(e), n = left(e);
  if (s === 'cancelled') return '<div class="seats">Not taking place</div>';
  if (s === 'completed') return `<div class="seats">${active(e)} people registered</div>`;
  return `<div class="seats${n ? '' : ' full'}"><i style="--fill:${Math.min(100, active(e) / e.cap * 100)}%"></i>${n ? `${n} of ${e.cap} seats left` : `All ${e.cap} seats taken`}</div>`; };
// An event's photo. An event without one gets a plain teal panel.
const slot = (e, ratio) => base(e.id) || e.id === 'login' ? `<img class="photo ${ratio}" src="../assets/images/${e.id}.jpg" alt="${esc(e.alt)}">` : `<div class="photo none ${ratio}">${I('cal')}<span>No photo yet</span></div>`;
const btn = (text, { to, kind = '', icon, attrs = '' } = {}) => to ? `<a class="btn ${kind}" href="${to}" ${attrs}>${icon ? I(icon) : ''}${text}</a>` : `<button type="button" class="btn ${kind}" ${attrs}>${icon ? I(icon) : ''}${text}</button>`;
const note = (kind, text) => `<div class="note ${kind}" role="${kind === 'bad' ? 'alert' : 'status'}">${I({ ok: 'check', bad: 'alert', warn: 'alert', info: 'flag' }[kind])}<p>${text}</p></div>`;
const empty = (icon, title, text, action = '') => `<div class="empty">${I(icon)}<h2>${title}</h2><p class="muted">${text}</p>${action}</div>`;
const skel = (n, label, h1) => `${h1 ? `<h1 class="sr">${label}</h1>` : ''}<div class="skel" role="status" aria-label="${label}">${Array.from({ length: n }, (_, i) => `<i style="width:${[45, 100, 80, 92, 60][i % 5]}%"></i>`).join('')}</div>`;
const head = (title, sub = '', actions = '') => `<header class="page-head"><div><h1>${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div>${actions ? `<div class="row">${actions}</div>` : ''}</header>`;
const backTo = (to, text) => `<a class="back" href="${to}">${I('back')}${text}</a>`;
const facts = rows => `<dl class="facts">${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;

// Forms. A field: { id, label, type, options, hint, wide, readonly, optional }
const field = (f, v = {}, err = {}) => {
  const val = esc(v[f.id]), bad = err[f.id], d = [bad && f.id + '-e', !bad && f.hint && f.id + '-h'].filter(Boolean).join(' ');
  const need = !f.optional && !f.readonly;
  const a = `class="input" ${need ? 'aria-required="true"' : ''} id="${f.id}" name="${f.id}" ${bad ? 'aria-invalid="true"' : ''} ${d ? `aria-describedby="${d}"` : ''} ${f.readonly ? 'readonly' : ''} ${f.attrs || ''}`;
  const c = f.options ? `<select ${a}><option value="">Choose one</option>${f.options.map(o => `<option${o === v[f.id] ? ' selected' : ''}>${o}</option>`).join('')}</select>` : f.type === 'textarea' ? `<textarea ${a}>${val}</textarea>` : `<input ${a} type="${f.type || 'text'}" value="${val}">`;
  return `<div class="field${f.wide ? ' wide' : ''}"><label for="${f.id}">${f.label}${f.optional ? ' (optional)' : ''}</label>${f.type === 'password' ? `<div class="pw">${c}<button type="button" data-show="${f.id}" aria-label="Show ${f.label.toLowerCase()}">Show</button></div>` : c}${bad ? `<p class="err" id="${f.id}-e">${I('alert')}${bad}</p>` : ''}${f.hint && !bad ? `<p class="hint" id="${f.id}-h">${f.hint}</p>` : ''}</div>`; };
const errSummary = err => { const k = Object.keys(err); return k.length ? `<div class="err-summary" role="alert" tabindex="-1"><h2>${k.length === 1 ? 'One thing needs' : k.length + ' things need'} fixing</h2><ul>${k.map(i => `<li><a href="#" data-focus="${i}">${err[i]}</a></li>`).join('')}</ul></div>` : ''; };
const readForm = form => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));

// Navigation. Each role sees only its own entries (SPEC FR-06). Name and role show who is logged in.
const NAV = {
  organizer: [['dashboard', 'Dashboard', 'organizer-dashboard', 'home'], ['events', 'My events', 'organizer-events', 'cal'], ['create', 'Create event', 'event-form', 'plus'], ['browse', 'Browse events', 'discover-events', 'search', '#organizer']],
  participant: [['browse', 'Browse events', 'discover-events', 'search']]
};
const navLinks = (role, now, icons) => NAV[role].map(([k, t, f, i, h = '']) => `<a href="${f}.html${h}" ${k === now ? 'aria-current="page"' : ''}>${icons ? I(i) : ''}${t}</a>`).join('');
const who = role => `<p class="who"><span class="sr">Logged in as </span><b>${esc(ME[role].name)}</b><span>${role === 'organizer' ? 'Organizer' : 'Participant'}</span></p>`;
const leave = icons => `<a href="login.html#loggedout">${icons ? I('out') : ''}Log out</a>`;
const shell = (role, now, body) => {
  if (!role) return `<main id="main" tabindex="-1"><div class="toasts" role="status"></div>${body}</main>`;
  const side = navLinks(role, now, 1) + who(role) + leave(1);
  const drawer = `<dialog class="drawer on-teal" id="menu" aria-label="Menu"><nav class="side" aria-label="Main"><button class="icon-btn" data-close aria-label="Close menu">${I('x')}</button><div class="brand">Event Portal</div>${side}</nav></dialog>`;
  const menu = `<button class="icon-btn menu-btn" data-open="menu" aria-label="Open menu">${I('menu')}</button>`;
  return `<a class="skip" href="#main" data-focus="main">Skip to content</a>` + (role === 'organizer'
    ? `<div class="org"><nav class="side on-teal" aria-label="Main"><div class="brand">Event Portal</div>${side}</nav><div class="org-main"><header class="org-bar"><span class="brand">Event Portal</span>${menu}</header><main id="main" class="page" tabindex="-1"><div class="toasts" role="status"></div>${body}</main></div></div>`
    : `<header class="topbar"><span class="brand">Event Portal</span><nav aria-label="Main">${navLinks(role, now)}${who(role)}${leave()}</nav>${menu}</header><main id="main" tabindex="-1"><div class="toasts" role="status"></div>${body}</main>`) + drawer;
};

// Bar chart: the filled part is active registrations, the whole bar is the capacity.
const legend = items => `<ul class="legend">${items.map(([c, t]) => `<li><i class="${c}"></i>${t}</li>`).join('')}</ul>`;
const seatChart = list => legend([['k-reg', 'Active registrations'], ['k-cap', 'Capacity']]) + `<ul class="fills">${list.map(e => { const a = active(e); return `<li title="${esc(e.name)}: ${a} registered, ${e.cap} seats"><span>${esc(e.name)}</span><span class="track">${a ? `<i style="width:${a / e.cap * 100}%"></i>` : ''}</span><span class="num">${a} of ${e.cap}</span></li>`; }).join('')}</ul>`;

// Calendar. Times are India time (UTC+05:30).
const calText = (e, st) => ({ text: e.name, details: 'You are registered for this event.', location: e.venue });
const gcal = e => 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', ...calText(e), dates: [e.start, e.end].map(t => t.replace(/[-:]/g, '') + '00').join('/'), ctz: 'Asia/Kolkata' });
const ics = e => { const t = s => new Date(s + ':00+05:30').toISOString().replace(/[-:]|\.000/g, ''), x = s => s.replace(/([,;\\])/g, '\\$1');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Event Portal//EN', 'BEGIN:VEVENT', `UID:${e.id}@event-portal`, `DTSTAMP:${t(NOW)}`, `DTSTART:${t(e.start)}`, `DTEND:${t(e.end)}`, `SUMMARY:${x(e.name)}`, `LOCATION:${x(e.venue)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'); };
// A button that opens a short list of named actions.
const more = (id, label, name, items) => `<div class="more"><button type="button" class="btn ${label === 'More' ? 'second' : 'on-dark'}" data-more aria-expanded="false" aria-controls="menu-${id}">${label}<span class="sr"> ${name}</span>${I('chev')}</button><div class="menu" id="menu-${id}" hidden>${items}</div></div>`;
