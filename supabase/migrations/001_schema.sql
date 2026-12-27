-- V.Imperial Estates attendance + payslip portal
-- Run this ONCE in Supabase > SQL Editor.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  employee_code text not null unique,
  full_name text not null,
  email text not null,
  designation text,
  role text not null default 'employee' check (role in ('admin','accountant','employee','ceo')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
-- There can only ever be ONE admin.
create unique index only_one_admin on public.profiles (role) where role = 'admin';

create table public.office_settings (
  id int primary key default 1 check (id = 1),
  latitude double precision,
  longitude double precision,
  radius_m int not null default 150 check (radius_m > 0)
);
insert into public.office_settings (id) values (1);

create table public.attendance (
  id bigint generated always as identity primary key,
  employee_id uuid not null references public.profiles(id),
  work_date date not null,
  sign_in_at timestamptz not null,
  sign_in_lat double precision not null,
  sign_in_lng double precision not null,
  sign_in_accuracy double precision,
  sign_in_distance_m int,
  sign_out_at timestamptz,
  sign_out_lat double precision,
  sign_out_lng double precision,
  sign_out_accuracy double precision,
  sign_out_distance_m int,
  admin_note text,
  unique (employee_id, work_date)
);

create table public.payslips (
  id bigint generated always as identity primary key,
  employee_id uuid not null references public.profiles(id),
  period_label text not null,
  period_start date not null,
  period_end date not null,
  basic numeric(12,2) not null default 0 check (basic >= 0),
  allowances numeric(12,2) not null default 0 check (allowances >= 0),
  overtime numeric(12,2) not null default 0 check (overtime >= 0),
  ssf_deduction numeric(12,2) not null default 0 check (ssf_deduction >= 0),
  tax_deduction numeric(12,2) not null default 0 check (tax_deduction >= 0),
  other_deduction numeric(12,2) not null default 0 check (other_deduction >= 0),
  net_pay numeric(12,2) generated always as
    (basic + allowances + overtime - ssf_deduction - tax_deduction - other_deduction) stored,
  days_present int not null default 0,
  hours_worked numeric(7,2) not null default 0,
  note text,
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  check (period_end >= period_start),
  unique (employee_id, period_start, period_end)
);

-- ---------- helper functions ----------
-- Returns the caller's role, or NULL if not an active staff member.
create function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create function public.distance_m(lat1 double precision, lng1 double precision,
                                  lat2 double precision, lng2 double precision)
returns int language sql immutable set search_path = '' as $$
  select (2 * 6371000 * asin(least(1, sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))))::int
$$;

-- Sign in / sign out. Time always comes from the SERVER, never from the phone.
create function public.clock_in(p_lat double precision, p_lng double precision, p_accuracy double precision)
returns public.attendance language plpgsql security definer set search_path = '' as $$
declare r public.attendance; o public.office_settings;
begin
  if public.my_role() is null then raise exception 'Not allowed'; end if;
  if p_lat is null or p_lng is null or not (p_lat between -90 and 90) or not (p_lng between -180 and 180)
    then raise exception 'A valid location is required'; end if;
  select * into o from public.office_settings where id = 1;
  insert into public.attendance (employee_id, work_date, sign_in_at, sign_in_lat, sign_in_lng,
                                 sign_in_accuracy, sign_in_distance_m)
  values (auth.uid(), (now() at time zone 'Asia/Kathmandu')::date, now(), p_lat, p_lng, p_accuracy,
          public.distance_m(p_lat, p_lng, o.latitude, o.longitude))
  on conflict (employee_id, work_date) do nothing
  returning * into r;
  if r.id is null then raise exception 'You have already signed in today'; end if;
  return r;
end $$;

create function public.clock_out(p_lat double precision, p_lng double precision, p_accuracy double precision)
returns public.attendance language plpgsql security definer set search_path = '' as $$
declare r public.attendance; o public.office_settings;
begin
  if public.my_role() is null then raise exception 'Not allowed'; end if;
  if p_lat is null or p_lng is null or not (p_lat between -90 and 90) or not (p_lng between -180 and 180)
    then raise exception 'A valid location is required'; end if;
  select * into o from public.office_settings where id = 1;
  update public.attendance set sign_out_at = now(), sign_out_lat = p_lat, sign_out_lng = p_lng,
         sign_out_accuracy = p_accuracy,
         sign_out_distance_m = public.distance_m(p_lat, p_lng, o.latitude, o.longitude)
  where id = (select id from public.attendance
              where employee_id = auth.uid() and sign_out_at is null
                and sign_in_at > now() - interval '20 hours'
              order by sign_in_at desc limit 1)
  returning * into r;
  if r.id is null then raise exception 'No open sign in found'; end if;
  return r;
end $$;

-- Admin only: fix a forgotten sign out. A reason is recorded.
create function public.admin_set_sign_out(p_id bigint, p_time timestamptz, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() is distinct from 'admin' then raise exception 'Admin only'; end if;
  if coalesce(trim(p_note), '') = '' then raise exception 'A reason is required'; end if;
  update public.attendance set sign_out_at = p_time, admin_note = p_note
   where id = p_id and p_time > sign_in_at and p_time < sign_in_at + interval '24 hours';
  if not found then raise exception 'Sign out time must be within 24 hours after sign in'; end if;
end $$;

-- Fills days/hours on a payslip from the attendance records.
create function public.fill_payslip() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then new.created_by := auth.uid(); end if;
  if tg_op = 'INSERT' or not old.published then
    select count(*), coalesce(sum(extract(epoch from (sign_out_at - sign_in_at))) / 3600, 0)
      into new.days_present, new.hours_worked
      from public.attendance
     where employee_id = new.employee_id and work_date between new.period_start and new.period_end;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger fill_payslip before insert or update on public.payslips
  for each row execute function public.fill_payslip();

-- ---------- permissions ----------
revoke all on public.profiles, public.office_settings, public.attendance, public.payslips
  from anon, authenticated;

grant select on public.profiles, public.attendance to authenticated;
grant select, update on public.office_settings to authenticated;
grant select, insert, update, delete on public.payslips to authenticated;
grant all on public.profiles, public.office_settings, public.attendance, public.payslips to service_role;

revoke execute on function public.my_role(), public.clock_in(double precision,double precision,double precision),
  public.clock_out(double precision,double precision,double precision),
  public.admin_set_sign_out(bigint,timestamptz,text), public.fill_payslip() from public, anon;
grant execute on function public.my_role(), public.clock_in(double precision,double precision,double precision),
  public.clock_out(double precision,double precision,double precision),
  public.admin_set_sign_out(bigint,timestamptz,text) to authenticated;

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.office_settings enable row level security;
alter table public.attendance enable row level security;
alter table public.payslips enable row level security;

create policy profiles_read on public.profiles for select to authenticated
  using ((id = auth.uid() and active) or public.my_role() in ('admin','accountant','ceo'));

create policy office_read on public.office_settings for select to authenticated
  using (public.my_role() is not null);
create policy office_write on public.office_settings for update to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

create policy attendance_read on public.attendance for select to authenticated
  using ((employee_id = auth.uid() and public.my_role() is not null)
         or public.my_role() in ('admin','accountant','ceo'));

create policy payslips_read on public.payslips for select to authenticated
  using (public.my_role() in ('admin','accountant','ceo')
         or (employee_id = auth.uid() and published and public.my_role() is not null));
-- An accountant cannot create or change their OWN payslip.
create policy payslips_insert on public.payslips for insert to authenticated
  with check (public.my_role() = 'admin'
              or (public.my_role() = 'accountant' and employee_id <> auth.uid()));
create policy payslips_update on public.payslips for update to authenticated
  using (public.my_role() = 'admin' or (public.my_role() = 'accountant' and employee_id <> auth.uid()))
  with check (public.my_role() = 'admin' or (public.my_role() = 'accountant' and employee_id <> auth.uid()));
create policy payslips_delete on public.payslips for delete to authenticated
  using (public.my_role() = 'admin');

select 'Portal database is ready' as result;
