import { supabase } from "../../supabaseClient";

type PaidUpdate = { paid: boolean; paid_at: string | null; paid_amount: number };

/**
 * Set an expense's paid status, writing paid_amount when the column exists. If the database does not
 * yet have the paid_amount column (schema-cache error, before the migration is applied), it retries
 * without that field so the basic Paid / Pending / Mark-all-paid flows keep working. Returns the
 * Supabase result plus `degraded` = true when paid_amount could not be written (so callers can warn
 * that a part-payment amount was not recorded).
 */
export async function setExpensePaid(traderId: string, id: number, fields: PaidUpdate) {
  let res = await supabase.from("expenses").update(fields).eq("id", id).eq("trader_id", traderId);
  if (res.error && /paid_amount/i.test(res.error.message)) {
    const rest = { paid: fields.paid, paid_at: fields.paid_at };
    res = await supabase.from("expenses").update(rest).eq("id", id).eq("trader_id", traderId);
    return { error: res.error, degraded: true };
  }
  return { error: res.error, degraded: false };
}
