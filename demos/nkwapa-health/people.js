// Everyone and everything here is made up. Phone numbers and emails are not real.
const day = 24 * 60 * 60 * 1000;
const ago = (days, minutes = 0) => new Date(Date.now() - days * day + minutes * 60000).toISOString();
const ahead = (days) => new Date(Date.now() + days * day).toISOString().slice(0, 10);
const home = (street, city) => ({ street, city, stateOrRegion: 'Central Region' });

export const start = () => ({
  signedIn: null,
  users: [
    { id: 'ama', role: 'patient', firstname: 'Ama', lastname: 'Serwaa', email: 'ama@example.com', phone: '000 555 0101', dob: '1988-04-12', gender: 'Female', address: home('12 Palm Street', 'Cape Coast'),
      emergencyContact: { name: 'Yaw Serwaa', email: 'yaw@example.com', phone: '000 555 0102' }, nhisStatus: { isActive: true, nhisExpiry: ahead(300), nhisId: 'DEMO-0001' } },
    { id: 'kojo', role: 'patient', firstname: 'Kojo', lastname: 'Antwi', email: 'kojo@example.com', phone: '000 555 0103', dob: '1975-09-30', gender: 'Male', address: home('4 Market Road', 'Elmina'),
      emergencyContact: { name: 'Esi Antwi', email: 'esi@example.com', phone: '000 555 0104' }, nhisStatus: { isActive: false } },
    { id: 'kwame', role: 'doctor', approved: true, firstname: 'Kwame', lastname: 'Boateng', email: 'kwame@example.com', phone: '000 555 0105', dob: '1996-01-20', gender: 'Male', address: home('8 College Lane', 'Cape Coast'), cohort: '2025', specialization: 'Hypertension care' },
    { id: 'abena', role: 'doctor', approved: true, firstname: 'Abena', lastname: 'Owusu', email: 'abena@example.com', phone: '000 555 0106', dob: '1997-06-08', gender: 'Female', address: home('21 Hill View', 'Cape Coast'), cohort: '2026', specialization: 'Diabetes care' },
    { id: 'efua', role: 'preceptor', approved: true, firstname: 'Efua', lastname: 'Mensah', email: 'efua@example.com', phone: '000 555 0107', dob: '1979-11-02', gender: 'Female', address: home('3 Clinic Close', 'Cape Coast'), cohort: '2025', specialization: 'Family medicine' },
  ],
  messages: [
    { id: 'm1', from: 'efua', to: 'kwame', content: 'Kwame, can we go over the follow-up plan before clinic on Thursday?', sentAt: ago(2) },
    { id: 'm2', from: 'kwame', to: 'efua', content: 'Yes, I will have my notes ready.', sentAt: ago(2, 5) },
    { id: 'm3', from: 'kwame', to: 'ama', content: 'Good morning Ama. How have your blood pressure readings been this week?', sentAt: ago(1) },
    { id: 'm4', from: 'ama', to: 'kwame', content: 'Good morning Doctor. Mostly around 130 over 85.', sentAt: ago(1, 8) },
    { id: 'm5', from: 'kwame', to: 'ama', content: 'Thank you. Please bring your notebook to your follow-up so we can look at them together.', sentAt: ago(1, 12) },
  ],
  appointments: [
    { id: 'a1', organizer: 'efua', participant: 'ama', type: 'follow-up', date: ahead(6), reason: 'Review blood pressure readings', status: 'booked' },
    { id: 'a2', organizer: 'efua', participant: 'kwame', type: 'counseling', date: ahead(3), reason: 'Go over the follow-up plan', status: 'booked' },
    { id: 'a3', organizer: 'efua', participant: 'ama', type: 'screening', date: ahead(-36), reason: 'First blood pressure and glucose check', status: 'fulfilled' },
  ],
  readings: [
    { id: 'r1', patient: 'ama', kind: 'bloodPressure', value: 130, diastolic: 85, takenAt: ago(8) },
    { id: 'r3', patient: 'ama', kind: 'bloodPressure', value: 136, diastolic: 88, takenAt: ago(36) },
    { id: 'r4', patient: 'ama', kind: 'bloodGlucose', value: 5.4, takenAt: ago(36) },
    { id: 'r2', patient: 'ama', kind: 'weight', value: 68, takenAt: ago(8) },
  ],
  reviews: [
    { id: 'v1', staff: 'kwame', author: 'ama', rating: 5, comment: 'Explained my readings clearly.' },
    { id: 'v2', staff: 'kwame', author: 'efua', rating: 4, comment: 'Careful notes and good follow-up.' },
    { id: 'v3', staff: 'efua', author: 'ama', rating: 5, comment: 'Made time for my questions.' },
  ],
});
