-- Adds a view-only CEO role. Run ONCE, after 001_schema.sql.
begin;
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('admin','accountant','employee','ceo'));

alter policy profiles_read on public.profiles
  using ((id = auth.uid() and active) or public.my_role() in ('admin','accountant','ceo'));
alter policy attendance_read on public.attendance
  using ((employee_id = auth.uid() and public.my_role() is not null)
         or public.my_role() in ('admin','accountant','ceo'));
alter policy payslips_read on public.payslips
  using (public.my_role() in ('admin','accountant','ceo')
         or (employee_id = auth.uid() and published and public.my_role() is not null));
commit;
