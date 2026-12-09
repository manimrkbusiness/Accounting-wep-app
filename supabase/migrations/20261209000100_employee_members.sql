-- Individual members inside a team. A "team" is an employees row (role harvester/dehusker/loader/
-- husk_loader); its members are the individual people in it. Wages stay recorded against the team
-- (the employees row) — members are for record-keeping of who is in the team, not separate payees.

create table if not exists public.employee_members (
  id bigint generated always as identity primary key,
  trader_id uuid not null default auth.uid(),
  employee_id bigint not null references public.employees(id) on delete cascade,
  name text not null,
  phone text,
  created_at timestamptz not null default now()
);

create index if not exists employee_members_employee_idx on public.employee_members (employee_id);
create index if not exists employee_members_trader_idx on public.employee_members (trader_id);

alter table public.employee_members enable row level security;

drop policy if exists "employee_members own" on public.employee_members;
create policy "employee_members own" on public.employee_members
  for all using (trader_id = auth.uid()) with check (trader_id = auth.uid());

grant select, insert, update, delete on public.employee_members to authenticated;
