const msg = $('#msg');
$('#form').onsubmit = async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  btn.disabled = true; say(msg, '');
  const f = new FormData(e.target);
  if (f.get('remember')) localStorage.setItem(REMEMBER, Date.now() + 30 * 24 * 36e5);
  else localStorage.removeItem(REMEMBER);
  const { error } = await sb.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') });
  btn.disabled = false;
  if (error) return say(msg, 'Wrong email or password, or the account is disabled.');
  location.replace('dashboard.html');
};
sb.auth.getSession().then(({ data }) => { if (data.session) location.replace('dashboard.html'); });
