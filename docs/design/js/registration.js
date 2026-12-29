// Shared by the three registration steps (/events/:id/register). Answers are kept between steps, per event.
const profile = () => ({ name: ME.participant.name, email: ME.participant.email, phone: ME.participant.phone, org: ME.participant.org, job: ME.participant.job });
const SAMPLE = profile();
const draft = ev => ({ ...profile(), ...store.answers[ev.id], email: ME.participant.email });
const PHONE = v => /^\+?[0-9]{10,15}$/.test((v || '').replace(/[\s-]/g, ''));
const between = (v, a, b) => (v || '').length >= a && v.length <= b;
const STEPS = [
  { title: 'Personal', fields: [{ id: 'name', label: 'Full name', wide: 1, attrs: 'autocomplete="name"' }, { id: 'email', label: 'Email', type: 'email', readonly: 1, hint: 'From your account' }, { id: 'phone', label: 'Phone', type: 'tel', attrs: 'autocomplete="tel"', hint: '10 to 15 digits. You can start with +' }],
    check: v => ({ ...(between(v.name, 2, 100) ? {} : { name: 'Enter your full name' }), ...(PHONE(v.phone) ? {} : { phone: 'Enter a phone number with 10 to 15 digits' }) }) },
  { title: 'Professional', fields: [{ id: 'org', label: 'Company or college', wide: 1 }, { id: 'job', label: 'Job title or year of study', wide: 1 }],
    check: v => ({ ...(between(v.org, 2, 150) ? {} : { org: 'Enter your company or college' }), ...(between(v.job, 2, 100) ? {} : { job: 'Enter your job title or year of study' }) }) }];
const NAMES3 = [...STEPS.map(s => s.title), 'Review'];
const stepper = n => `<ol class="stepper">${NAMES3.map((t, i) => `<li class="${i + 1 < n ? 'done' : i + 1 === n ? 'now' : ''}" ${i + 1 === n ? 'aria-current="step"' : ''}><b>${i + 1 < n ? I('check') : ''}${t}</b><span class="small">${i + 1 < n ? 'Done' : i + 1 === n ? `Step ${n} of 3` : 'Not started'}</span></li>`).join('')}</ol><div class="step-now"><b>Step ${n} of 3: ${NAMES3[n - 1]}</b><div class="prog"><i style="width:${n / 3 * 100}%"></i></div><span class="muted small">${n < 3 ? `Next: ${NAMES3[n]}` : 'Last step'}</span></div>`;
const summary = e => `<aside class="summary" aria-label="Event summary">${dateBlock(e, when(e))}<b>${esc(e.name)}</b><span class="muted">${esc(e.venue)}</span>${seats(e)}</aside>`;
const frame = (e, n, body) => `<div class="wrap">${backTo(`event-details.html#e-${e.id}`, 'Back to event')}<h1>Register</h1>${stepper(n)}<div class="reg">${body}${summary(e)}</div></div>`;
// Links straight to a step: someone who can't register goes to the event page, which shows why. Missing answers go back to that step.
const guardStep = n => ev => { if (blocked(ev)) return `event-details.html#e-${ev.id}`;
  for (let i = 1; i < n; i++) if (Object.keys(STEPS[i - 1].check(draft(ev))).length || (i === 1 && !store.answers[ev.id])) { store.flash = 'Start here. The step you opened needs these details first.'; save(); return `registration-step-${i}.html#e-${ev.id}`; } };
function formStep(n) { const S = STEPS[n - 1];
  const view = (e, v, err = {}, top = '') => frame(e, n, `<form novalidate>${top}${errSummary(err)}<h2 class="step-h">${S.title}</h2><p class="hint">All fields are required.</p><div class="form">${S.fields.map(f => field(f, v, err)).join('')}</div><div class="row"><button class="btn" type="submit">Next</button>${n > 1 ? btn('Back', { kind: 'second', to: `registration-step-${n - 1}.html#e-${e.id}` }) : ''}</div></form>`);
  const wire = e => { const form = document.querySelector('form'), keep = v => { store.answers[e.id] = { ...store.answers[e.id], ...v }; save(); }; form.oninput = () => keep(readForm(form));
    form.onsubmit = x => { x.preventDefault(); const v = readForm(form), err = S.check(v); keep(v);
      if (Object.keys(err).length) { document.getElementById('main').innerHTML = view(e, { ...draft(e), ...v }, err); wire(e); document.querySelector('.err-summary').focus(); return; }
      location.href = (n < 2 ? `registration-step-${n + 1}` : 'registration-review') + `.html#e-${e.id}`; }; };
  const st = (label, v, top = '', err) => ({ label, ev: 'summit', view: c => view(c.ev, v ? v(c.ev) : draft(c.ev), err ? S.check(v(c.ev)) : {}, top), ready: c => wire(c.ev) });
  return { st }; }
