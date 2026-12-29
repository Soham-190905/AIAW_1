// Sample data and the rules of the MVP SPEC (section 4). In this design, "now" is 27 December 2026, 21:00.
const NOW = '2026-12-27T21:00';
const ME = { organizer: { name: 'Meera Nair', email: 'organizer1@demo.test', phone: '+919876540001', org: 'City Engineering College', job: 'Events coordinator' }, participant: { name: 'Asha Rao', email: 'participant1@demo.test', phone: '+919876543210', org: 'City Engineering College', job: 'Third-year student' } };
const CATS = ['Conference', 'Workshop', 'Meetup', 'Webinar', 'Hackathon', 'Seminar', 'Social', 'Other'];
// id, name, start, end, venue, category, capacity, active registrations, owner, alt text of assets/images/<id>.jpg, description, extras
const EVENTS = [
  ['summit', 'Design and Technology Summit', '2027-03-20T10:00', '2027-03-20T17:00', 'Main Auditorium', 'Conference', 120, 42, 'meera', 'A man photographing a packed auditorium with his phone', 'A day of talks and short workshops on how design and engineering teams work together. Doors open at 9:30, and lunch is included.'],
  ['photo', 'Campus Photo Walk', '2027-01-23T09:00', '2027-01-23T12:00', 'North Gate', 'Meetup', 30, 18, 'meera', 'A photographer seen from above on a cobbled street', 'A slow walk around the oldest buildings on campus. Bring any camera, including your phone.'],
  ['openmic', 'Open Mic Evening', '2027-02-12T18:00', '2027-02-12T21:00', 'Studio Theatre', 'Social', 60, 60, 'meera', 'An empty stage with a stool and a microphone under a spotlight', 'Music, poetry and comedy, ten minutes each. Performers sign up at the door from 17:30.'],
  ['data', 'Data Skills Workshop', '2027-04-08T14:00', '2027-04-08T17:00', 'Lab 3', 'Workshop', 40, 17, 'meera', 'An open laptop and a phone on a round table', 'Clean a messy spreadsheet, then turn it into one clear chart. No experience needed. Laptops are provided.'],
  ['wellbeing', 'Wellbeing Morning', '2027-01-15T07:30', '2027-01-15T09:00', 'Sports Hall', 'Workshop', 50, 27, 'meera', 'Slices of toast with egg and radish on a plate', 'Gentle stretching followed by breakfast. Mats are provided, so just wear something comfortable.'],
  ['startup', 'Startup Weekend', '2027-02-19T09:00', '2027-02-21T17:00', 'Innovation Hub', 'Hackathon', 80, 64, 'meera', 'Peach sticky notes and a pen on a laptop keyboard', 'Form a team on Friday, build through Saturday and present on Sunday afternoon. Meals are included.'],
  ['firstaid', 'First Aid Basics', '2027-01-20T15:00', '2027-01-20T17:00', 'Training Room 2', 'Workshop', 24, 0, 'meera', 'A white first aid kit with a red clasp', 'A two-hour introduction led by a certified trainer.'],
  ['conference', 'Annual Inter-College Conference on Sustainable Architecture, Urban Planning and Climate-Ready Public Spaces', '2027-04-23T09:30', '2027-04-24T16:00', 'Sir Visvesvaraya Memorial Convention Centre, East Wing, Second Floor', 'Conference', 200, 73, 'meera', 'A glass building behind trees in autumn colours', 'Two days of papers and site visits, with students and practitioners from twelve colleges.'],
  ['poster', 'Poster Fair', '2027-03-05T11:00', '2027-03-05T15:00', 'Gallery Hall', 'Other', 50, 22, 'meera', 'A long gallery with framed pictures on both walls', 'Student posters from every department.', { cancelled: 'The hall is closed for repairs until April.' }],
  ['alumni', 'Alumni Meet', '2026-11-28T10:00', '2026-11-28T16:00', 'Central Lawn', 'Meetup', 100, 89, 'meera', 'A table under a blue umbrella on a lawn', 'Former students return for lunch and a campus tour.'],
  ['bookswap', 'Winter Book Swap', '2026-12-26T11:00', '2026-12-28T14:00', 'Library Foyer', 'Social', 40, 31, 'meera', 'Piles of second-hand books at a stall', 'Bring up to five books and take home as many.'],
  ['robotics', 'Robotics Demo Day', '2026-10-17T13:00', '2026-10-17T17:00', 'Engineering Block', 'Seminar', 150, 132, 'meera', 'A robot gripper above a table with small blocks', 'Final-year teams show working robots.'],
  ['garden', 'Community Garden Day', '2027-01-30T08:00', '2027-01-30T11:00', 'South Garden', 'Meetup', 45, 20, 'ravi', 'Bean seedlings pushing up through dark soil', 'Help plant the spring beds. Gloves and tools are provided.'],
  ['film', 'Short Film Night', '2027-02-19T19:00', '2027-02-19T21:30', 'Seminar Hall', 'Social', 70, 38, 'ravi', 'Rows of empty red cinema seats', 'Six short films by students, then questions with the directors.'],
  ['chess', 'Chess Open', '2027-03-13T10:00', '2027-03-13T18:00', 'Student Centre', 'Other', 64, 64, 'ravi', 'A chess board set up on a white table', 'Six rounds, open to all levels. Boards and clocks are provided.'],
  ['careers', 'Career Talks', '2027-01-20T16:00', '2027-01-20T18:00', 'Lecture Theatre 1', 'Seminar', 90, 51, 'ravi', 'A small lecture theatre with five armchairs on stage', 'Four graduates describe their first year at work and take questions.']
].map(([id, name, start, end, venue, cat, cap, taken, owner, alt, desc, more = {}]) => ({ id, name, start, end, venue, cat, cap, taken, owner, alt, desc, cancelled: !!more.cancelled, reason: more.cancelled || '' }));
const ORGANIZER = { meera: 'Meera Nair', ravi: 'Ravi Menon' };
const FIRST = ['Arjun', 'Diya', 'Kabir', 'Isha', 'Rohan', 'Neha', 'Vikram', 'Sara', 'Farhan', 'Leela', 'Dev', 'Anita', 'Joel', 'Tara'];
const LAST = ['Mehta', 'Iyer', 'Khan', 'Fernandes', 'Das', 'Pillai', 'Singh', 'Bose', 'Kulkarni', 'Thomas', 'Reddy'];
const ORGS = ['City Engineering College', 'Northside Arts College', 'Lakeview Institute', 'Brightline Software', 'Harbour Design Studio'];
const JOBS = ['Second-year student', 'Final-year student', 'Lecturer', 'Software engineer', 'Product designer'];
// Asha's own registrations. Startup Weekend was cancelled by its organizer, so she can register again.
const ASHA = { photo: 'active', careers: 'active', bookswap: 'active', alumni: 'active', poster: 'active', startup: 'cancelled' };

// What someone changes while clicking through. Kept for this browser tab only.
const KEY = 'event-portal-mvp';
const fresh = () => ({ cancelled: {}, deleted: [], edits: {}, regs: {}, answers: {} });
let store = fresh();
try { store = { ...store, ...JSON.parse(sessionStorage.getItem(KEY) || '{}') }; } catch {}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(store)); } catch {} };

const base = id => EVENTS.find(e => e.id === id);
const allEvents = () => [...EVENTS, ...Object.keys(store.edits).filter(k => !base(k)).map(id => ({ id, taken: 0, owner: 'meera' }))]
  .filter(e => !store.deleted.includes(e.id))
  .map(e => ({ ...e, ...store.edits[e.id], ...(e.id in store.cancelled ? { cancelled: true, reason: store.cancelled[e.id] } : {}) }));
const live = id => allEvents().find(e => e.id === id);
const mine = () => allEvents().filter(e => e.owner === 'meera');

// Event status comes from the dates. Only a cancellation is stored (SPEC 4.1).
const status = e => e.cancelled ? 'cancelled' : NOW < e.start ? 'upcoming' : NOW <= e.end ? 'ongoing' : 'completed';

// Every registration of an event. A registration is active or cancelled (SPEC 4.2).
function people(ev) {
  const n = Math.max(0, EVENTS.findIndex(e => e.id === ev.id)), today = NOW.slice(0, 10), over = store.regs[ev.id] || {}, me = ASHA[ev.id];
  const until = ev.end < NOW ? ev.start.slice(0, 10) : base(ev.id)?.cancelled ? '2026-12-20' : today;
  const list = [['active', ev.taken], ['cancelled', ev.taken > 10 ? 3 : 0]].flatMap(([st, c]) => Array.from({ length: c }, (_, i) => ({ st, asha: me === st && i === 0 })));
  if (over[ME.participant.email] && !me) list.push({ st: 'active', asha: true });
  let k = n * 7;
  return list.map(({ st, asha }, i) => {
    let p;
    if (asha) p = { ...ME.participant };
    else { const j = k++ % 154, name = FIRST[j % 14] + ' ' + LAST[j % 11]; p = { name, email: name.toLowerCase().replace(' ', '.') + '@example.com', phone: '+9198765' + (41000 + j * 7), org: ORGS[j % 5], job: JOBS[(j + 2) % 5] }; }
    const day = back => { const d = new Date(until + 'T12:00'); d.setDate(d.getDate() - back); return iso(d); }, ago = 2 + (i * 11 + n * 3 + (i % 4) * i) % 28;
    let on = day(ago), off = st === 'cancelled' ? day(ago - 1) : '';
    if (over[p.email]) { st = over[p.email][0]; if (st === 'active') { on = today; off = ''; } else off = today; }
    if (ev.cancelled && st === 'active') { st = 'cancelled'; off = until; }
    return { ...p, st, on, off, id: `R-${1000 + n * 200 + i}` };
  });
}
function iso(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const setReg = (ev, email, st) => { (store.regs[ev.id] ||= {})[email] = [st]; save(); };

// Seats left = capacity minus active registrations (SPEC 4.2).
const count = (ev, st) => people(ev).filter(p => p.st === st).length;
const active = ev => count(ev, 'active');
const left = ev => Math.max(0, ev.cap - active(ev));
const isOpen = ev => ['upcoming', 'ongoing'].includes(status(ev));
const isFull = ev => isOpen(ev) && left(ev) === 0;
const myReg = ev => people(ev).find(p => p.email === ME.participant.email);
// Why Asha can't register, or null if she can (SPEC 4.3). A cancelled registration doesn't stop her.
function blocked(ev) {
  const s = status(ev);
  if (myReg(ev)?.st === 'active' && isOpen(ev)) return 'registered';
  if (s !== 'upcoming') return s;
  return isFull(ev) ? 'full' : null;
}
