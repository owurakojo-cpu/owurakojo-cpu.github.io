// Stands in for the StatsHub account server, so signing in works without a real account.
// NBA data is not touched: it comes live from the same feed the app uses.
const SERVER = 'https://csci-430-server-dubbabadgmf8hpfk.eastus2-01.azurewebsites.net';
let me = JSON.parse(sessionStorage.getItem('statshub-demo-user')) ?? { username: 'courtside', email: 'demo@example.com' };

const routes = {
  'POST /user/login': ({ email }) => ({ token: 'demo', user: (me = { ...me, email }) }),
  // The password is never kept.
  'POST /user': ({ username, email }) => ({ token: 'demo', user: (me = { username, email }) }),
  'POST /user/logout': () => ({}),
  'GET /user/me': () => me,
  'PATCH /user/me': ({ username, email }) => (me = { username, email }),
  'DELETE /user/me': () => ({}),
};

const realFetch = window.fetch.bind(window);
window.fetch = async (input, options = {}) => {
  const address = String(input?.url ?? input);
  if (!address.startsWith(SERVER)) return realFetch(input, options);
  const answer = routes[`${options.method ?? 'GET'} ${address.slice(SERVER.length)}`]?.(options.body ? JSON.parse(options.body) : {});
  sessionStorage.setItem('statshub-demo-user', JSON.stringify(me));
  return new Response(JSON.stringify(answer ?? {}), { status: answer ? 200 : 404 });
};

export function reset() {
  sessionStorage.removeItem('statshub-demo-user');
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('statshub-saved:') || key === 'token' || key === 'username') localStorage.removeItem(key);
  }
}
