// Stands in for the real server, answering the same addresses with the same shapes.
// Everything lives in this browser tab and is gone when it closes.
import { start } from './people.js';

const KEY = 'nkwapa-demo';
const units = { bloodPressure: 'mmHg', bloodGlucose: 'mmol/L', weight: 'kg', height: 'cm' };

let db;
try { db = JSON.parse(sessionStorage.getItem(KEY)); } catch {}
if (!db?.readings) db = start();
const save = () => sessionStorage.setItem(KEY, JSON.stringify(db));
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function become(id) { db.signedIn = id; save(); }
export function reset() { sessionStorage.removeItem(KEY); }

class Refusal extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const find = (id) => db.users.find((u) => u.id === id);
const name = (id) => { const u = find(id); return u ? `${u.firstname} ${u.lastname}` : 'Former user'; };
const isStaff = (u) => u.role !== 'patient';
const canContact = (me, u) => u && u.id !== me.id && (isStaff(u) || isStaff(me));
const card = ({ id, firstname, middlename, lastname, role, cohort, specialization }) => ({ id, firstname, middlename, lastname, role, cohort, specialization });

function contact(me, id) {
  const person = find(id);
  if (!canContact(me, person)) throw new Refusal(404, 'We could not find that person.');
  return person;
}
function record(me, id) {
  const person = find(id);
  if (!person || (person.id !== me.id && !(isStaff(me) && person.role === 'patient'))) throw new Refusal(404, 'We could not find that patient.');
  return person;
}
function summary(id) {
  const list = db.reviews.filter((r) => r.staff === id);
  return {
    count: list.length,
    average: list.length ? list.reduce((sum, r) => sum + r.rating, 0) / list.length : null,
    reviews: list.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, author: `${find(r.author)?.firstname} ${find(r.author)?.lastname[0]}.` })),
  };
}
const showMessage = (me) => (m) => ({ id: m.id, content: m.content, sentAt: m.sentAt, mine: m.from === me.id });
const showVisit = (me) => (a) => ({ ...a, mine: a.organizer === me.id, with: name(a.organizer === me.id ? a.participant : a.organizer) });

const open = {
  'POST /auth/signin': ({ body }) => {
    const user = db.users.find((u) => u.email === body.email.trim().toLowerCase());
    if (!user) throw new Refusal(401, 'No one in this demo has that email. Use the buttons at the top, or join.');
    db.signedIn = user.id;
    return user;
  },
  // The password is dropped here, and staff skip the approval step the real server has.
  'POST /auth/signup': ({ body: { password, ...details } }) => {
    const email = details.email.trim().toLowerCase();
    if (db.users.some((u) => u.email === email)) throw new Refusal(409, 'That email already has an account.');
    const user = { ...details, id: newId(), email, ...(details.role !== 'patient' && { approved: true }) };
    db.users.push(user);
    db.signedIn = user.id;
    return user;
  },
  'POST /auth/signout': () => { db.signedIn = null; return null; },
};

const signedIn = {
  'GET /auth/me': ({ me }) => me,
  'GET /users': ({ me, query }) => {
    const text = (query.get('search') ?? '').trim().toLowerCase();
    return db.users.filter((u) => canContact(me, u) && `${u.firstname} ${u.lastname}`.toLowerCase().includes(text)).map(card);
  },
  'GET /users/:id': ({ me, id }) => (id === me.id || find(id)?.role === 'patient' ? record(me, id) : card(contact(me, id))),
  'PATCH /users/:id': ({ me, id, body }) => Object.assign(record(me, id), body),
  'GET /users/:id/reviews': ({ id }) => summary(id),
  'PUT /users/:id/reviews': ({ me, id, body }) => {
    contact(me, id);
    db.reviews = db.reviews.filter((r) => !(r.staff === id && r.author === me.id));
    db.reviews.unshift({ id: newId(), staff: id, author: me.id, rating: body.rating, comment: body.comment });
    return summary(id);
  },
  'GET /messages': ({ me }) => {
    const latest = new Map();
    for (const m of db.messages) {
      if (m.from === me.id || m.to === me.id) latest.set(m.from === me.id ? m.to : m.from, m.sentAt);
    }
    return [...latest].map(([id, at]) => ({ id, lastMessageAt: at, partner: card(find(id)) })).sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  },
  'GET /messages/:id': ({ me, id }) => ({
    partner: card(contact(me, id)),
    messages: db.messages.filter((m) => (m.from === me.id && m.to === id) || (m.from === id && m.to === me.id)).map(showMessage(me)),
  }),
  'POST /messages/:id': ({ me, id, body }) => {
    contact(me, id);
    const message = { id: newId(), from: me.id, to: id, content: body.content, sentAt: new Date().toISOString() };
    db.messages.push(message);
    return showMessage(me)(message);
  },
  'GET /appointments': ({ me }) => db.appointments.filter((a) => a.organizer === me.id || a.participant === me.id).sort((a, b) => a.date.localeCompare(b.date)).map(showVisit(me)),
  'POST /appointments': ({ me, body }) => {
    const visit = { ...body, id: newId(), organizer: me.id, status: 'booked' };
    db.appointments.push(visit);
    return showVisit(me)(visit);
  },
  'PATCH /appointments/:id': ({ me, id, body }) => showVisit(me)(Object.assign(db.appointments.find((a) => a.id === id), { status: body.status })),
  'GET /observations/:id': ({ me, id }) => {
    record(me, id);
    return db.readings.filter((r) => r.patient === id).sort((a, b) => b.takenAt.localeCompare(a.takenAt)).map((r) => ({ ...r, unit: units[r.kind] }));
  },
  'POST /observations/:id': ({ me, id, body }) => {
    record(me, id);
    if (body.kind === 'bloodPressure' && body.diastolic >= body.value) throw new Refusal(400, 'The first number must be higher than the second.');
    const reading = { id: newId(), patient: id, kind: body.kind, value: body.value, diastolic: body.kind === 'bloodPressure' ? body.diastolic : undefined, takenAt: new Date().toISOString() };
    db.readings.push(reading);
    return { ...reading, unit: units[reading.kind] };
  },
};

function answer(method, url, body) {
  const [area, id, rest] = url.pathname.replace(/^\/api\//, '').split('/');
  const me = find(db.signedIn);
  const exact = `${method} /${[area, id].filter(Boolean).join('/')}`;
  if (open[exact]) return open[exact]({ body });
  if (!me) throw new Refusal(401, 'Please sign in.');
  const handler = signedIn[exact] ?? signedIn[`${method} /${area}/:id${rest ? `/${rest}` : ''}`];
  if (!handler) throw new Refusal(404, 'Not found');
  return handler({ me, id, body, query: url.searchParams });
}

const realFetch = window.fetch.bind(window);
window.fetch = async (input, options = {}) => {
  const url = new URL(String(input?.url ?? input), location.origin);
  if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return realFetch(input, options);
  try {
    const data = answer(options.method ?? 'GET', url, options.body ? JSON.parse(options.body) : {});
    save();
    return new Response(JSON.stringify(data), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: err.status ?? 500 });
  }
};
