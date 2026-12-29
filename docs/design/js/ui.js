// Dialogs, drawer and notifications. <dialog> holds focus and returns it on close.
const uiIcon = n => typeof I === 'function' ? I(n) : `<svg class="icon" aria-hidden="true"><use href="#${n}"/></svg>`;
function notify(text, kind = 'ok', action) {
  let stack = document.querySelector('.toasts');               // at the top of the page, never over a row's buttons
  if (!stack) { stack = document.createElement('div'); stack.className = 'toasts'; stack.setAttribute('role', 'status'); (document.getElementById('main') || document.body).prepend(stack); }
  stack.querySelectorAll('.note').forEach(o => o.remove());    // one message at a time
  const n = document.createElement('div');
  n.className = 'note ' + kind;
  n.innerHTML = uiIcon(kind === 'ok' ? 'check' : 'alert') + `<p></p><button class="icon-btn" aria-label="Dismiss notification">${uiIcon('x')}</button>`;
  n.querySelector('p').textContent = text;
  n.querySelector('button').onclick = () => { n.remove(); document.getElementById('main')?.focus({ preventScroll: true }); }; // stays until dismissed
  if (action) { const b = document.createElement('button'); b.className = 'btn second'; b.textContent = action.label; b.onclick = () => { n.remove(); action.run(); }; n.querySelector('p').after(b); }
  stack.append(n);
}
document.addEventListener('click', e => {
  const close = e.target.closest('[data-close]');
  if (close) { close.closest('dialog').close(); if (close.dataset.say) notify(close.dataset.say); }
  const open = e.target.closest('[data-open]');              // after closing, so focus returns to the first button
  if (open) document.getElementById(open.dataset.open).showModal();
  if (e.target.matches('dialog')) e.target.close();          // click on the backdrop
  const focus = e.target.closest('[data-focus]');
  if (focus) { e.preventDefault(); document.getElementById(focus.dataset.focus)?.focus(); }
  if (e.target.closest('a[href="#"]')) e.preventDefault();
});
document.addEventListener('click', e => document.querySelectorAll('.pick[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }));
document.addEventListener('keydown', e => { const d = e.key === 'Escape' && document.querySelector('.pick[open]'); if (d) { d.open = false; d.querySelector('summary').focus(); } });
// A confirm dialog built when needed. onYes runs after it closes. With `reason`, it asks for one first.
function confirmDialog({ title, body, keep, yes, kind = 'danger', reason, onYes }) {
  const d = document.createElement('dialog');
  d.className = 'modal'; d.setAttribute('aria-labelledby', 'dlg-h');
  d.innerHTML = `<div class="modal-body"><h2 id="dlg-h">${title}</h2>${body}${reason ? `<div class="field"><label for="why-in">${reason.label}</label><textarea class="input" id="why-in" maxlength="300"></textarea><p class="err" id="why-e" hidden>${uiIcon('alert')}Enter a reason of at least 3 characters</p><p class="hint">Up to 300 characters. ${reason.hint}</p></div>` : ''}<div class="row"><button class="btn second" data-close ${reason ? '' : 'autofocus'}>${keep}</button><button class="btn ${kind}" data-yes>${yes}</button></div></div>`;
  const box = d.querySelector('textarea');
  d.querySelector('[data-yes]').onclick = () => {
    if (reason?.required && box.value.trim().length < 3) { d.querySelector('#why-e').hidden = false; box.setAttribute('aria-invalid', 'true'); box.setAttribute('aria-describedby', 'why-e'); box.focus(); return; }
    d.close(); onYes(box?.value.trim() || ''); };
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
}

// Show or hide a password.
document.addEventListener('click', e => { const b = e.target.closest('[data-show]'); if (!b) return; const box = document.getElementById(b.dataset.show), on = box.type === 'password'; box.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/^\w+/, b.textContent)); });
// "More" menus. Escape and clicking outside close them. Focus goes back to the button, so dialogs can return to it.
const shut = (m, focus) => { const b = m.querySelector('[data-more]'); b.setAttribute('aria-expanded', 'false'); m.querySelector('.menu').hidden = true; if (focus) b.focus(); };
document.addEventListener('click', e => { document.querySelectorAll('.more').forEach(m => { const open = !m.querySelector('.menu').hidden, on = e.target.closest('[data-more]') && m.contains(e.target);
  if (on && !open) { m.querySelector('.menu').hidden = false; m.querySelector('[data-more]').setAttribute('aria-expanded', 'true'); } else if (open) shut(m, m.contains(e.target)); }); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.more').forEach(m => { if (!m.querySelector('.menu').hidden) shut(m, true); }); });
document.addEventListener('focusin', e => document.querySelectorAll('.more').forEach(m => { if (!m.querySelector('.menu').hidden && !m.contains(e.target)) shut(m); }));
// Buttons that show or hide a section.
document.addEventListener('click', e => { const b = e.target.closest('[data-toggle]'); if (!b) return; const box = document.getElementById(b.dataset.toggle); box.hidden = !box.hidden; b.setAttribute('aria-expanded', !box.hidden); b.textContent = box.hidden ? b.dataset.off : b.dataset.on; });
