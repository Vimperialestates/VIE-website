// Only the admin can create / disable / reset staff accounts.
// The secret key lives here on Supabase's server and never reaches the browser.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ALLOWED = ['https://vimperialestates.com.np', 'https://www.vimperialestates.com.np'];

function secretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  return keys ? JSON.parse(keys)['default'] : Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin') ?? '';
  const headers = {
    'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
    'Vary': 'Origin',
  };
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return reply(405, { error: 'Method not allowed' });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Who is calling?  2. Are they the active admin?
  const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
  const { data: who, error: whoErr } = await admin.auth.getUser(token);
  if (whoErr || !who.user) return reply(401, { error: 'Please log in again' });
  const { data: me } = await admin.from('profiles').select('role, active').eq('id', who.user.id).single();
  if (!me || me.role !== 'admin' || !me.active) return reply(403, { error: 'Admin only' });

  try {
    const b = await req.json();
    const badPassword = (p: unknown) => typeof p !== 'string' || p.length < 10;

    if (b.action === 'create') {
      if (!b.email || !b.full_name || !b.employee_code) return reply(400, { error: 'Fill in all required fields' });
      if (badPassword(b.password)) return reply(400, { error: 'Password needs at least 10 characters' });
      if (!['employee', 'accountant', 'ceo'].includes(b.role)) return reply(400, { error: 'Invalid role' });
      const { data, error } = await admin.auth.admin.createUser({
        email: b.email, password: b.password, email_confirm: true,
      });
      if (error) return reply(400, { error: error.message });
      const { error: pErr } = await admin.from('profiles').insert({
        id: data.user.id, email: b.email, full_name: b.full_name,
        employee_code: b.employee_code, designation: b.designation ?? null, role: b.role,
      });
      if (pErr) {
        await admin.auth.admin.deleteUser(data.user.id); // undo half-created account
        return reply(400, { error: pErr.message });
      }
      return reply(200, { ok: true });
    }

    if (b.user_id === who.user.id) return reply(400, { error: 'You cannot change your own account here' });

    if (b.action === 'set_active') {
      const active = b.active === true;
      const { error } = await admin.auth.admin.updateUserById(b.user_id, {
        ban_duration: active ? 'none' : '876000h',
      });
      if (error) return reply(400, { error: error.message });
      const { error: pErr } = await admin.from('profiles').update({ active }).eq('id', b.user_id);
      if (pErr) return reply(400, { error: pErr.message });
      return reply(200, { ok: true });
    }

    if (b.action === 'reset_password') {
      if (badPassword(b.password)) return reply(400, { error: 'Password needs at least 10 characters' });
      const { error } = await admin.auth.admin.updateUserById(b.user_id, { password: b.password });
      if (error) return reply(400, { error: error.message });
      return reply(200, { ok: true });
    }
    return reply(400, { error: 'Unknown action' });
  } catch (_e) {
    return reply(400, { error: 'Bad request' });
  }
});
