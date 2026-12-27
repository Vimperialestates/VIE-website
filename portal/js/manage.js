let me, staff = [], radius = 150, slips = [], editing = null;
const msg = $('#msg');
const person = (id) => staff.find((s) => s.id === id) || { full_name: '?', employee_code: '?' };
const fail = (error) => { if (error) say(msg, error.message); return !!error; };

async function adminCall(body) {
  const { error } = await sb.functions.invoke('admin-users', { body });
  if (!error) return true;
  let text = error.message;
  try { text = (await error.context.json()).error || text; } catch (_) {}
  say(msg, text);
  return false;
}

async function loadStaff() {
  const { data, error } = await sb.from('profiles').select('*').order('employee_code');
  if (fail(error)) return;
  staff = data;
  const options = () => data.filter((s) => me.role === 'admin' || s.id !== me.id)
    .map((s) => el('option', { value: s.id, textContent: `${s.employee_code} — ${s.full_name}` }));
  $('#slipform [name=employee_id]').replaceChildren(...options());
  fillTable($('#staff'), ['Code', 'Name', 'Email', 'Role', 'Status', 'Actions'],
    data.map((s) => [s.employee_code, s.full_name, s.email, s.role, s.active ? 'Active' : 'Disabled',
      s.id === me.id ? 'You' : el('div', { className: 'row' },
        el('button', { className: 'small', textContent: s.active ? 'Disable' : 'Enable', onclick: async () => {
          if (!confirm(`${s.active ? 'Disable' : 'Enable'} ${s.full_name}?`)) return;
          if (await adminCall({ action: 'set_active', user_id: s.id, active: !s.active })) loadStaff();
        } }),
        el('button', { className: 'small ghost', textContent: 'Reset password', onclick: async () => {
          const password = prompt(`New temporary password for ${s.full_name} (10+ characters)`);
          if (password && await adminCall({ action: 'reset_password', user_id: s.id, password })) say(msg, 'Password reset.', true);
        } }))]));
}

async function loadAttendance() {
  const { data, error } = await sb.from('attendance').select('*')
    .gte('work_date', $('#from').value).lte('work_date', $('#to').value).order('sign_in_at', { ascending: false });
  if (fail(error)) return;
  fillTable($('#att'), ['Date', 'Employee', 'In', 'Out', 'Hours', 'In location', 'Out location', 'Note'],
    data.map((a) => [a.work_date, person(a.employee_id).full_name, fmtTime(a.sign_in_at),
      !a.sign_out_at && me.role === 'admin'
        ? el('button', { className: 'small', textContent: 'Fix', onclick: () => fixSignOut(a) })
        : fmtTime(a.sign_out_at),
      hours(a), mapLink(a.sign_in_lat, a.sign_in_lng, a.sign_in_distance_m, radius),
      mapLink(a.sign_out_lat, a.sign_out_lng, a.sign_out_distance_m, radius), a.admin_note || '']));
}

async function fixSignOut(a) {
  const t = prompt(`Sign out time on ${a.work_date} (24h, HH:MM, Nepal time)`, '18:00');
  if (!t) return;
  const note = prompt('Reason');
  const when = new Date(`${a.work_date}T${t}:00+05:45`);
  if (isNaN(when)) return say(msg, 'Time must look like 18:00');
  const { error } = await sb.rpc('admin_set_sign_out', { p_id: a.id, p_time: when.toISOString(), p_note: note || '' });
  if (!fail(error)) loadAttendance();
}

async function loadSlips() {
  const { data, error } = await sb.from('payslips').select('*').order('period_start', { ascending: false });
  if (fail(error)) return;
  slips = data;
  fillTable($('#slips'), ['Employee', 'Period', 'Days', 'Hours', 'Net pay', 'Status', 'Actions'],
    data.map((p) => {
      const locked = me.role === 'ceo' || (me.role === 'accountant' && p.employee_id === me.id);
      return [person(p.employee_id).full_name, p.period_label, p.days_present, p.hours_worked, money(p.net_pay),
        p.published ? 'Published' : 'Draft',
        el('div', { className: 'row' },
          el('button', { className: 'small', textContent: 'View', onclick: () => showPayslip(p, person(p.employee_id)) }),
          ...(locked ? [] : [
            el('button', { className: 'small ghost', textContent: 'Edit', onclick: () => editSlip(p) }),
            el('button', { className: 'small alt', textContent: p.published ? 'Unpublish' : 'Publish', onclick: async () => {
              const r = await sb.from('payslips').update({ published: !p.published }).eq('id', p.id);
              if (!fail(r.error)) loadSlips();
            } })]))];
    }));
}

function editSlip(p) {
  editing = p.id;
  const f = $('#slipform');
  for (const input of f.elements) if (input.name) input.value = p[input.name] ?? '';
  $('#slipsave').textContent = 'Update payslip';
  f.scrollIntoView({ behavior: 'smooth' });
}
function resetSlipForm() { editing = null; $('#slipform').reset(); $('#slipsave').textContent = 'Save draft'; }

$('#slipform').onsubmit = async (e) => {
  e.preventDefault();
  const row = Object.fromEntries(new FormData(e.target));
  const q = editing ? sb.from('payslips').update(row).eq('id', editing) : sb.from('payslips').insert(row);
  const { error } = await q;
  if (fail(error)) return;
  say(msg, 'Saved. Check days and hours, then press Publish.', true);
  resetSlipForm(); loadSlips();
};
$('#slipcancel').onclick = resetSlipForm;

$('#userform').onsubmit = async (e) => {
  e.preventDefault();
  const body = { action: 'create', ...Object.fromEntries(new FormData(e.target)) };
  if (await adminCall(body)) { say(msg, 'User created.', true); e.target.reset(); loadStaff(); }
};

$('#officeform').onsubmit = async (e) => {
  e.preventDefault();
  const row = Object.fromEntries(new FormData(e.target));
  const { error } = await sb.from('office_settings').update(row).eq('id', 1);
  if (!fail(error)) { radius = Number(row.radius_m); say(msg, 'Office location saved.', true); }
};
$('#here').onclick = () => navigator.geolocation.getCurrentPosition((p) => {
  $('#officeform [name=latitude]').value = p.coords.latitude.toFixed(6);
  $('#officeform [name=longitude]').value = p.coords.longitude.toFixed(6);
}, () => say(msg, 'Location permission was denied'), { enableHighAccuracy: true });

function tab(name) {
  document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== name; });
  document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  say(msg, '');
}

(async () => {
  me = await requireProfile(['admin', 'accountant', 'ceo']);
  if (!me) return;
  $('#prepare').hidden = me.role === 'ceo';
  document.querySelectorAll('.admin-only').forEach((n) => { if (me.role !== 'admin') n.remove(); });
  document.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => tab(b.dataset.tab); });
  $('#from').value = today().slice(0, 8) + '01';
  $('#to').value = today();
  $('#from').onchange = $('#to').onchange = loadAttendance;
  const { data: office } = await sb.from('office_settings').select('*').single();
  if (office) {
    radius = office.radius_m;
    if (me.role === 'admin') for (const i of $('#officeform').elements) if (i.name) i.value = office[i.name] ?? '';
  }
  await loadStaff();
  tab('attendance');
  loadAttendance(); loadSlips();
})();
