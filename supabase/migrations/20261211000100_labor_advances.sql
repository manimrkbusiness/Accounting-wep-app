-- Advances paid to labor teams (employees), recoverable later by tallying against future wages.
-- An advance is money the trader hands a team on top of (or ahead of) their wage; it is NOT a business
-- expense (it does not reduce profit). Outstanding = amount - settled_amount; tallying raises settled_amount.
create table if not exists public.labor_advances (
  id bigint generated always as identity primary key,
  trader_id uuid not null default auth.uid(),
  employee_id bigint not null references public.employees(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  note text,
  advance_date date not null default current_date,
  settled_amount numeric(12,2) not null default 0 check (settled_amount >= 0),
  created_at timestamptz not null default now()
);

create index if not exists labor_advances_employee_idx on public.labor_advances (employee_id);
create index if not exists labor_advances_trader_idx on public.labor_advances (trader_id);

alter table public.labor_advances enable row level security;

drop policy if exists "labor_advances own" on public.labor_advances;
create policy "labor_advances own" on public.labor_advances
  for all using (trader_id = auth.uid()) with check (trader_id = auth.uid());

grant select, insert, update, delete on public.labor_advances to authenticated;
