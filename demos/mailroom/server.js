// Stands in for Firebase. Same functions as the app's firestoreService.js, kept in memory:
// reloading the page starts over. Everyone here is made up.
import { createPackage, createTransaction, createUser, PACKAGE_STATUS, TRANSACTION_TYPES } from '@/models';

const HOUR = 3600e3;
const ago = (hours) => new Date(Date.now() - hours * HOUR);
const person = (cardId, name, unit, role, active = true) => ({ ...createUser({ cardId, name, unit, role, email: `${name.split(' ')[0].toLowerCase()}@example.com` }), id: cardId, active });

const users = [
  person('6001000000001201', 'Rosa Delgado', '204', 'resident'),
  person('6001000000001202', 'Theo Lindqvist', '118', 'resident'),
  person('6001000000001203', 'Priya Raman', '311', 'resident'),
  person('6001000000001204', 'Caleb Osei', '207', 'resident'),
  person('6001000000001205', 'Mina Park', '402', 'resident'),
  person('6001000000001206', 'Jonah Whitfield', '115', 'resident', false),
  person('6001000000005501', 'Dana Whitlock', 'Desk', 'staff'),
  person('6001000000009901', 'Alex Moreno', 'Office', 'admin'),
];
const packages = [];
const transactions = [];
let next = 1;
const newId = (kind) => `${kind}${String(next++).padStart(4, '0')}demo`;

function arrive(cardId, carrier, trackingNumber, hours, notes = '', pickedUpHours) {
  const to = users.find((u) => u.id === cardId);
  const pkg = { ...createPackage({ recipientCardId: cardId, recipientName: to.name, recipientUnit: to.unit, carrier, trackingNumber, notes, checkedInBy: '6001000000005501' }), id: newId('pkg'), checkedInAt: ago(hours) };
  packages.push(pkg);
  record(cardId, pkg.id, TRANSACTION_TYPES.CHECK_IN, '6001000000005501', ago(hours));
  if (pickedUpHours === undefined) return;
  Object.assign(pkg, { status: PACKAGE_STATUS.PICKED_UP, checkedOutBy: cardId, checkedOutAt: ago(pickedUpHours) });
  record(cardId, pkg.id, TRANSACTION_TYPES.CHECK_OUT, cardId, ago(pickedUpHours));
}
function record(cardId, packageId, type, performedBy, timestamp = new Date()) {
  transactions.push({ ...createTransaction({ cardId, packageId, type, performedBy }), id: newId('tx'), timestamp });
}
arrive('6001000000001204', 'USPS', '9400DEMO000417', 171, '', 150);
arrive('6001000000001203', 'DHL', 'DEMO7731902', 124);
arrive('6001000000001205', 'Amazon', 'TBADEMO20418', 98, '', 74);
arrive('6001000000001201', 'UPS', '1ZDEMO0000204', 51, 'Oversized, kept behind the desk');
arrive('6001000000001202', 'FedEx', 'DEMO88120455', 49, '', 26);
arrive('6001000000001204', 'Amazon', 'TBADEMO20731', 27);
arrive('6001000000001201', 'Amazon', 'TBADEMO20944', 5);
arrive('6001000000001205', 'USPS', '9400DEMO000652', 3, 'Fragile');
arrive('6001000000001202', 'UPS', '1ZDEMO0000118', 1);

// Live updates: every listener gets a fresh list after every change, as Firestore does.
const listeners = new Set();
const copy = (list) => list.map((item) => ({ ...item }));
const newest = (key) => (a, b) => b[key] - a[key];
const pending = () => packages.filter((p) => p.status === PACKAGE_STATUS.PENDING).sort(newest('checkedInAt'));
function listen(read, onData) {
  const send = () => onData(read());
  listeners.add(send);
  queueMicrotask(() => listeners.has(send) && send());
  return () => listeners.delete(send);
}
const changed = () => listeners.forEach((send) => send());
const pause = (ms = 250) => new Promise((done) => setTimeout(done, ms));
const find = (test) => { const user = users.find(test); return user ? { ...user } : null; };

export async function getUserByCardId(cardId) { await pause(500); return find((u) => u.id === cardId); }
export async function getUserByEmail(email) { await pause(); return find((u) => u.email === email.toLowerCase().trim()); }
export async function registerUser(data) {
  await pause();
  const user = { ...createUser({ ...data, email: data.email.toLowerCase().trim() }), id: data.cardId };
  users.push(user);
  changed();
  return { ...user };
}
export async function updateUser(cardId, fields) { Object.assign(users.find((u) => u.id === cardId), fields); changed(); }

export async function checkInPackage(data, by) {
  await pause();
  const pkg = { ...createPackage({ ...data, checkedInBy: by }), id: newId('pkg') };
  packages.push(pkg);
  record(data.recipientCardId, pkg.id, TRANSACTION_TYPES.CHECK_IN, by);
  changed();
  return { ...pkg };
}
export async function checkOutPackage(id, residentCardId, staffCardId = null) {
  await pause();
  const by = staffCardId || residentCardId;
  Object.assign(packages.find((p) => p.id === id), { status: PACKAGE_STATUS.PICKED_UP, checkedOutBy: by, checkedOutAt: new Date() });
  record(residentCardId, id, TRANSACTION_TYPES.CHECK_OUT, by);
  changed();
}

export const subscribeToUser = (cardId, onData) => listen(() => find((u) => u.id === cardId), onData);
export const subscribeToAllUsers = (onData) => listen(() => copy(users).sort((a, b) => a.name.localeCompare(b.name)), onData);
export const subscribeToPendingPackagesForResident = (cardId, onData) => listen(() => copy(pending().filter((p) => p.recipientCardId === cardId)), onData);
export const subscribeToAllPendingPackages = (onData) => listen(() => copy(pending()), onData);
export const subscribeToRecentPackages = (count, onData) => listen(() => copy(packages).sort(newest('checkedInAt')).slice(0, count), onData);
export const subscribeToAllTransactions = (count, onData) => listen(() => copy(transactions).sort(newest('timestamp')).slice(0, count), onData);
