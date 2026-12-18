-- Partial payment of a labour wage / cost: how much of this expense has actually been handed over.
-- Outstanding on an expense = (paid ? 0 : amount - paid_amount). A wage can now be paid in parts, or
-- paid with a round-up where the extra is recorded separately as a team advance.
alter table public.expenses
  add column if not exists paid_amount numeric(12,2) not null default 0 check (paid_amount >= 0);

-- Backfill: anything already marked paid is fully paid.
update public.expenses set paid_amount = amount where paid = true and paid_amount = 0;
