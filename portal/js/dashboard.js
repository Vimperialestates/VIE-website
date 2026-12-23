let me, radius = 150;
const msg = $('#msg');

function getLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('This device has no location support'));
    navigator.geolocation.getCurrentPosition((p) => resolve(p.coords),
      () => reject(new Error('Please allow location access, then try again')),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}

async function clock(fn) {
  $('#in').disabled = $('#out').disabled = true;
  say(msg, 'Getting your location…', true);
  try {
    const c = await getLocation();
    const { error } = await sb.rpc(fn, { p_lat: c.latitude, p_lng: c.longitude, p_accuracy: c.accuracy });
    if (error) throw error;
    say(msg, fn === 'clock_in' ? 'Signed in.' : 'Signed out.', true);
  } catch (err) { say(msg, err.message); }
  await loadAttendance();
}

async function loadAttendance() {
  const { data, error } = await sb.from('attendance').select('*')
    .eq('employee_id', me.id).order('sign_in_at', { ascending: false }).limit(31);
  if (error) return say(msg, error.message);
  const open = data.find((a) => !a.sign_out_at && Date.now() - new Date(a.sign_in_at) < 20 * 36e5);
  $('#in').disabled = !!open || data.some((a) => a.work_date === today());
  $('#out').disabled = !open;
  fillTable($('#att'), ['Date', 'Sign in', 'Sign out', 'Hours', 'In location', 'Out location'],
    data.map((a) => [a.work_date, fmtTime(a.sign_in_at), fmtTime(a.sign_out_at), hours(a),
      mapLink(a.sign_in_lat, a.sign_in_lng, a.sign_in_distance_m, radius),
      mapLink(a.sign_out_lat, a.sign_out_lng, a.sign_out_distance_m, radius)]));
}

async function loadPayslips() {
  const { data, error } = await sb.from('payslips').select('*')
    .eq('employee_id', me.id).eq('published', true).order('period_start', { ascending: false });
  if (error) return say(msg, error.message);
  fillTable($('#pay'), ['Period', 'Days', 'Net pay', ''],
    data.map((p) => [p.period_label, p.days_present, money(p.net_pay),
      el('button', { className: 'small', textContent: 'View', onclick: () => showPayslip(p, me) })]));
}

$('#pwform').onsubmit = async (e) => {
  e.preventDefault();
  const password = new FormData(e.target).get('password');
  const { error } = await sb.auth.updateUser({ password });
  say($('#pwmsg'), error ? error.message : 'Password changed.', !error);
  if (!error) e.target.reset();
};

(async () => {
  me = await requireProfile();
  if (!me) return;
  $('#manage').hidden = me.role === 'employee';
  const { data: office } = await sb.from('office_settings').select('radius_m').single();
  if (office) radius = office.radius_m;
  const tick = () => { $('#clock').textContent = new Date().toLocaleTimeString('en-GB', { timeZone: TZ }); };
  tick(); setInterval(tick, 1000);
  $('#in').onclick = () => clock('clock_in');
  $('#out').onclick = () => clock('clock_out');
  loadAttendance(); loadPayslips();
})();
