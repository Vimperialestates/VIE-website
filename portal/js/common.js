// "Remember me" keeps the login on this device for 30 days.
// Without it, closing the tab logs you out. The password itself is never stored.
const REMEMBER = 'portal_remember_until';
const remembered = () => Number(localStorage.getItem(REMEMBER)) > Date.now();
const storage = {
  getItem(key) {
    if (!remembered()) localStorage.removeItem(key); // expired or not wanted
    return sessionStorage.getItem(key) ?? localStorage.getItem(key);
  },
  setItem(key, value) {
    const [keep, drop] = remembered() ? [localStorage, sessionStorage] : [sessionStorage, localStorage];
    drop.removeItem(key);
    keep.setItem(key, value);
  },
  removeItem(key) { sessionStorage.removeItem(key); localStorage.removeItem(key); },
};
const sb = supabase.createClient(PORTAL_CONFIG.SUPABASE_URL, PORTAL_CONFIG.SUPABASE_KEY, { auth: { storage } });
const $ = (s) => document.querySelector(s);
const TZ = 'Asia/Kathmandu';
const fmtTime = (t) => t ? new Date(t).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }) : '—';
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
const hours = (a) => a.sign_out_at ? ((new Date(a.sign_out_at) - new Date(a.sign_in_at)) / 36e5).toFixed(2) : '—';

// Build elements with textContent only, so stored text can never run as code.
function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
}
function fillTable(table, heads, rows) {
  table.replaceChildren(
    el('thead', {}, el('tr', {}, ...heads.map((h) => el('th', { textContent: h })))),
    el('tbody', {}, ...(rows.length
      ? rows.map((r) => el('tr', {}, ...r.map((c) => el('td', {}, c ?? '—'))))
      : [el('tr', {}, el('td', { textContent: 'No records yet', colSpan: heads.length }))])));
}
function mapLink(lat, lng, dist, radius) {
  if (lat == null) return '—';
  const label = dist == null ? 'Map' : dist <= radius ? `Office (${dist} m)` : `Outside (${dist} m)`;
  return el('a', { href: `https://www.google.com/maps?q=${lat},${lng}`, target: '_blank', rel: 'noopener', textContent: label });
}
function say(node, text, ok = false) { node.textContent = text; node.classList.toggle('ok', ok); }

// The Log out button ends the login on every device. An idle timeout ends only this one.
async function logout(scope = 'global') {
  await sb.auth.signOut({ scope });
  localStorage.removeItem(REMEMBER);
  location.replace('index.html');
}

async function requireProfile(roles) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { location.replace('index.html'); return null; }
  const { data: me } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
  if (!me || !me.active) { await logout(); return null; }
  if (roles && !roles.includes(me.role)) { location.replace('dashboard.html'); return null; }
  $('#who').textContent = `${me.full_name} (${me.role})`;
  $('#logout').onclick = () => logout();
  // Without "Remember me", log out after 15 minutes without activity.
  if (!remembered()) {
    let timer;
    const reset = () => { clearTimeout(timer); timer = setTimeout(() => logout('local'), 15 * 60 * 1000); };
    ['click', 'keydown', 'touchstart', 'mousemove'].forEach((e) => addEventListener(e, reset));
    reset();
  }
  return me;
}

function showPayslip(p, person) {
  const d = $('#slip');
  const line = (k, v, cls) => [el('dt', { textContent: k, className: cls || '' }), el('dd', { textContent: v, className: cls || '' })];
  d.replaceChildren(
    el('h2', { textContent: 'V.Imperial Estates — Payslip' }),
    el('div', { textContent: `${person.full_name} · ${person.employee_code} · ${person.designation || ''}` }),
    el('div', { textContent: `${p.period_label}  (${p.period_start} to ${p.period_end})` }),
    el('dl', {},
      ...line('Days present', p.days_present), ...line('Hours worked', p.hours_worked),
      ...line('Basic salary', money(p.basic)), ...line('Allowances', money(p.allowances)),
      ...line('Overtime', money(p.overtime)), ...line('SSF / PF deduction', '- ' + money(p.ssf_deduction)),
      ...line('Tax (TDS)', '- ' + money(p.tax_deduction)), ...line('Other deductions', '- ' + money(p.other_deduction)),
      ...line('Net pay', money(p.net_pay), 'net')),
    el('p', { textContent: p.note || '' }),
    el('div', { className: 'row' },
      el('button', { textContent: 'Print / Save PDF', onclick: () => print() }),
      el('button', { textContent: 'Close', className: 'ghost', onclick: () => d.close() })));
  d.showModal();
}
