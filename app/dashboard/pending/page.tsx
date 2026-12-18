"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, HandCoins } from "lucide-react";
import { supabase } from "../../supabaseClient";
import { useWorkspace } from "../lib/workspace";
import { expenseOutstanding, purchaseOutstanding, saleOutstanding, statusForBalance } from "../lib/calc";
import { setExpensePaid } from "../lib/expenses";
import { formatAmountInput, formatCurrency, formatDate, formatPurchaseId, formatSaleId, parseAmountInput, today, toNumber } from "../lib/format";
import { cashMethods, expenseCategories, type CashMethod, type Expense, type LaborAdvance, type Purchase, type Sale } from "../lib/types";
import { EmptyState, Panel } from "../components/ui";

type PayTarget = { type: "buyer"; sale: Sale } | { type: "farmer"; purchase: Purchase } | { type: "wage"; expense: Expense };

// Labor wage categories (shown together under "Laborers & teams"); the rest are listed on their own.
const LABOR_CATEGORIES = new Set(["harvesting_labor", "dehusking_labor", "loading_labor"]);

export default function PendingPaymentsPage() {
  const ws = useWorkspace();
  const [tab, setTab] = useState<"receivables" | "payables">(() => (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tab") === "payables" ? "payables" : "receivables"));
  const [open, setOpen] = useState<string | null>(null);
  const [pay, setPay] = useState<PayTarget | null>(null);
  const [payForm, setPayForm] = useState<{ amount: string; method: CashMethod; date: string }>({ amount: "", method: "cash", date: today() });
  // Advances: `advanceRow` = expense id whose inline "give advance" form is open; `giveOpen` = the panel's standalone form.
  const [advanceRow, setAdvanceRow] = useState<number | null>(null);
  const [giveOpen, setGiveOpen] = useState(false);
  const [giveEmp, setGiveEmp] = useState<number | "">("");
  const [advanceForm, setAdvanceForm] = useState<{ amount: string; note: string; date: string }>({ amount: "", note: "", date: today() });
  const [settleEmp, setSettleEmp] = useState<number | null>(null);
  const [settleAmount, setSettleAmount] = useState("");

  const closeAdvanceForms = () => { setAdvanceRow(null); setGiveOpen(false); setSettleEmp(null); };
  const toggle = (key: string) => { setOpen((current) => (current === key ? null : key)); setPay(null); closeAdvanceForms(); };

  // Receivables: unpaid sale balances (coconut + husk), grouped by buyer.
  const receivables = useMemo(() => {
    const byBuyer = new Map<number, { total: number; sales: Array<{ sale: Sale; due: number }> }>();
    ws.sales.forEach((sale) => {
      const due = saleOutstanding(sale, ws.cashEntries);
      if (due <= 0.005) return;
      const group = byBuyer.get(sale.buyer_id) ?? { total: 0, sales: [] };
      group.total += due;
      group.sales.push({ sale, due });
      byBuyer.set(sale.buyer_id, group);
    });
    return Array.from(byBuyer.entries()).map(([buyerId, group]) => ({ buyerId, total: group.total, sales: group.sales.sort((a, b) => b.due - a.due) })).sort((a, b) => b.total - a.total);
  }, [ws.sales, ws.cashEntries]);
  const receivableTotal = receivables.reduce((sum, group) => sum + group.total, 0);

  // Payables to farmers: unpaid purchase balances, grouped by farmer.
  const farmerPayables = useMemo(() => {
    const byFarmer = new Map<number, { total: number; purchases: Array<{ purchase: Purchase; due: number }> }>();
    ws.purchases.forEach((purchase) => {
      const due = purchaseOutstanding(purchase, ws.cashEntries);
      if (due <= 0.005) return;
      const group = byFarmer.get(purchase.farmer_id) ?? { total: 0, purchases: [] };
      group.total += due;
      group.purchases.push({ purchase, due });
      byFarmer.set(purchase.farmer_id, group);
    });
    return Array.from(byFarmer.entries()).map(([farmerId, group]) => ({ farmerId, total: group.total, purchases: group.purchases.sort((a, b) => b.due - a.due) })).sort((a, b) => b.total - a.total);
  }, [ws.purchases, ws.cashEntries]);
  const farmerTotal = farmerPayables.reduce((sum, group) => sum + group.total, 0);

  // Payables for costs (laborers, diesel, transport, vehicles…): expenses with money still owed,
  // grouped by category. Totals use the outstanding (amount minus anything already part-paid).
  const expensePayables = useMemo(() => {
    const byCat = new Map<string, Expense[]>();
    ws.expenses.forEach((expense) => {
      if (expenseOutstanding(expense) <= 0.005) return;
      const list = byCat.get(expense.category) ?? [];
      list.push(expense);
      byCat.set(expense.category, list);
    });
    return Array.from(byCat.entries())
      .map(([category, items]) => ({
        category,
        label: expenseCategories.find((entry) => entry.value === category)?.label ?? category,
        isLabor: LABOR_CATEGORIES.has(category),
        total: items.reduce((sum, item) => sum + expenseOutstanding(item), 0),
        items: items.sort((a, b) => expenseOutstanding(b) - expenseOutstanding(a))
      }))
      .sort((a, b) => b.total - a.total);
  }, [ws.expenses]);
  const laborGroups = expensePayables.filter((group) => group.isLabor);
  const otherGroups = expensePayables.filter((group) => !group.isLabor);
  const expenseTotal = expensePayables.reduce((sum, group) => sum + group.total, 0);
  const payableTotal = farmerTotal + expenseTotal;

  const harvestingEntryById = useMemo(() => new Map(ws.harvestingEntries.map((entry) => [entry.id, entry])), [ws.harvestingEntries]);

  // The farmer and location the work/load was done for, so a wage line reads "whose job was this".
  const laborContext = (expense: Expense): string | null => {
    let farmerId: number | null = null;
    let locationId: number | null = null;
    if (expense.purchase_id) {
      const purchase = ws.purchaseById.get(expense.purchase_id);
      if (purchase) { farmerId = purchase.farmer_id; locationId = purchase.location_id; }
    } else if (expense.harvesting_entry_id) {
      const entry = harvestingEntryById.get(expense.harvesting_entry_id);
      if (entry) { farmerId = entry.farmer_id; locationId = entry.location_id; }
    }
    const parts: string[] = [];
    const farmer = farmerId ? ws.farmerById.get(farmerId) : null;
    if (farmer) parts.push(farmer.name);
    const location = locationId ? ws.locationById.get(locationId) : null;
    if (location) parts.push(location.city ? `${location.location_name}, ${location.city}` : location.location_name);
    return parts.length ? parts.join(" · ") : null;
  };

  // Advances given to teams, grouped per employee. Outstanding = given - settled (what is still to be tallied back).
  const advanceByEmployee = useMemo(() => {
    const map = new Map<number, { given: number; settled: number; outstanding: number; rows: LaborAdvance[] }>();
    ws.laborAdvances.forEach((advance) => {
      const group = map.get(advance.employee_id) ?? { given: 0, settled: 0, outstanding: 0, rows: [] };
      group.given += Number(advance.amount);
      group.settled += Number(advance.settled_amount);
      group.outstanding += Number(advance.amount) - Number(advance.settled_amount);
      group.rows.push(advance);
      map.set(advance.employee_id, group);
    });
    return map;
  }, [ws.laborAdvances]);
  const outstandingAdvances = Array.from(advanceByEmployee.entries())
    .filter(([, group]) => group.outstanding > 0.005)
    .map(([employeeId, group]) => ({ employeeId, ...group }))
    .sort((a, b) => b.outstanding - a.outstanding);
  const advanceOutstandingTotal = outstandingAdvances.reduce((sum, group) => sum + group.outstanding, 0);
  const laborEmployees = ws.employees.filter((employee) => employee.active).sort((a, b) => a.name.localeCompare(b.name));

  function startPay(target: PayTarget, due: number) {
    closeAdvanceForms();
    setPay(target);
    setPayForm({ amount: String(Math.round(due * 100) / 100), method: "cash", date: today() });
  }

  // The amount still owed on whatever is being paid, used to show the "remaining / extra" hint.
  function targetDue(target: PayTarget) {
    if (target.type === "buyer") return saleOutstanding(target.sale, ws.cashEntries);
    if (target.type === "farmer") return purchaseOutstanding(target.purchase, ws.cashEntries);
    return expenseOutstanding(target.expense);
  }

  // Pay a labour wage / cost by the amount actually handed over. Part-payments reduce what is still
  // owed; paying the whole wage marks it paid; paying extra over a team's wage is saved as an advance.
  async function payWage(expense: Expense) {
    if (!ws.session) return;
    const amount = toNumber(payForm.amount);
    const due = expenseOutstanding(expense);
    if (amount <= 0) { ws.fail("Enter the amount you paid."); return; }
    const wageTotal = Number(expense.amount);
    const alreadyPaid = Number(expense.paid_amount ?? 0);
    const applyToWage = Math.min(amount, due);
    const newPaidAmount = Math.round((alreadyPaid + applyToWage) * 100) / 100;
    const nowPaid = newPaidAmount >= wageTotal - 0.005;
    const excess = Math.round((amount - due) * 100) / 100; // > 0 when the team was handed extra
    ws.clearFeedback();
    ws.setSaving(true);
    const traderId = ws.session.user.id;
    const { error, degraded } = await setExpensePaid(traderId, expense.id, { paid_amount: nowPaid ? wageTotal : newPaidAmount, paid: nowPaid, paid_at: nowPaid ? new Date().toISOString() : null });
    if (!error && degraded && !nowPaid) {
      // The paid_amount column isn't there yet, so a part-payment can't be recorded — leave the wage unchanged.
      ws.setSaving(false);
      ws.fail("Part-payments need the latest database update applied first. The wage is unchanged — pay the full amount, or run the paid_amount update.");
      return;
    }
    if (!error && excess > 0.005 && expense.employee_id) {
      // Money over the wage is an advance to this team — recoverable, not a business cost.
      await supabase.from("labor_advances").insert({ trader_id: traderId, employee_id: expense.employee_id, amount: excess, note: `Extra over wage${expenseLink(expense) ? ` (${expenseLink(expense)})` : ""}`, advance_date: payForm.date });
    }
    ws.setSaving(false);
    if (error) { ws.fail(error.message); return; }
    setPay(null);
    if (nowPaid && excess > 0.005 && expense.employee_id) ws.notify(`Wage paid. ${formatCurrency(excess)} saved as an advance to ${ws.employeeById.get(expense.employee_id)?.name ?? "the team"}.`);
    else if (nowPaid) ws.notify("Wage marked paid.");
    else ws.notify(`Paid ${formatCurrency(applyToWage)}. ${formatCurrency(wageTotal - newPaidAmount)} still pending on this wage.`);
    await ws.refresh();
  }

  async function payFarmer(purchase: Purchase) {
    if (!ws.session) return;
    const amount = toNumber(payForm.amount);
    const due = purchaseOutstanding(purchase, ws.cashEntries);
    if (amount <= 0) { ws.fail("Enter the amount paid to the farmer."); return; }
    if (amount > due + 0.005) { ws.fail(`Only ${formatCurrency(due)} is outstanding on ${formatPurchaseId(purchase.id)}.`); return; }
    ws.clearFeedback();
    ws.setSaving(true);
    const traderId = ws.session.user.id;
    const { error } = await supabase.from("cash_entries").insert({ trader_id: traderId, entry_date: payForm.date, kind: "farmer_payment", amount, method: payForm.method, farmer_id: purchase.farmer_id, buyer_id: null, purchase_id: purchase.id, sale_id: null, description: `Paid from Pending payments (${formatPurchaseId(purchase.id)})` });
    if (!error) await supabase.from("coconut_trades").update({ payment_status: statusForBalance(due - amount, true) }).eq("id", purchase.id).eq("trader_id", traderId);
    ws.setSaving(false);
    if (error) { ws.fail(error.message); return; }
    setPay(null);
    ws.notify(`Paid ${formatCurrency(amount)} to ${ws.farmerById.get(purchase.farmer_id)?.name ?? "the farmer"}.`);
    await ws.refresh();
  }

  async function receiveBuyer(sale: Sale) {
    if (!ws.session) return;
    const amount = toNumber(payForm.amount);
    const due = saleOutstanding(sale, ws.cashEntries);
    if (amount <= 0) { ws.fail("Enter the amount received from the buyer."); return; }
    if (amount > due + 0.005) { ws.fail(`Only ${formatCurrency(due)} is receivable on ${formatSaleId(sale.id)}.`); return; }
    ws.clearFeedback();
    ws.setSaving(true);
    const traderId = ws.session.user.id;
    const { error } = await supabase.from("cash_entries").insert({ trader_id: traderId, entry_date: payForm.date, kind: "buyer_receipt", amount, method: payForm.method, farmer_id: null, buyer_id: sale.buyer_id, purchase_id: null, sale_id: sale.id, description: `Received from Pending payments (${formatSaleId(sale.id)})` });
    if (!error) await supabase.from("sales").update({ payment_status: statusForBalance(due - amount, true) }).eq("id", sale.id).eq("trader_id", traderId);
    ws.setSaving(false);
    if (error) { ws.fail(error.message); return; }
    setPay(null);
    ws.notify(`Received ${formatCurrency(amount)} from ${ws.buyerById.get(sale.buyer_id)?.name ?? "the buyer"}.`);
    await ws.refresh();
  }

  async function markAllPaid(items: Expense[], label: string) {
    if (!ws.session || items.length === 0) return;
    ws.clearFeedback();
    ws.setSaving(true);
    const nowIso = new Date().toISOString();
    for (const expense of items) {
      // Fully settle each: paid flag on, paid_amount = full amount (clears any part-payment too).
      const { error } = await setExpensePaid(ws.session.user.id, expense.id, { paid: true, paid_amount: Number(expense.amount), paid_at: nowIso });
      if (error) { ws.setSaving(false); ws.fail(error.message); return; }
    }
    ws.setSaving(false);
    ws.notify(items.length > 1 ? `Marked ${items.length} ${label} wages paid.` : "Marked paid.");
    await ws.refresh();
  }

  function startGive(employeeId: number, fromRow: number | null) {
    setPay(null);
    setSettleEmp(null);
    setAdvanceRow(fromRow);
    setGiveOpen(fromRow === null);
    setGiveEmp(employeeId);
    setAdvanceForm({ amount: "", note: "", date: today() });
  }

  async function giveAdvance(employeeId: number) {
    if (!ws.session) return;
    const amount = toNumber(advanceForm.amount);
    if (!employeeId) { ws.fail("Choose the team the advance is for."); return; }
    if (amount <= 0) { ws.fail("Enter the advance amount."); return; }
    ws.clearFeedback();
    ws.setSaving(true);
    const { error } = await supabase.from("labor_advances").insert({ trader_id: ws.session.user.id, employee_id: employeeId, amount, note: advanceForm.note.trim() || null, advance_date: advanceForm.date });
    ws.setSaving(false);
    if (error) { ws.fail(error.message); return; }
    closeAdvanceForms();
    ws.notify(`Recorded ${formatCurrency(amount)} advance to ${ws.employeeById.get(employeeId)?.name ?? "the team"}.`);
    await ws.refresh();
  }

  function startSettle(employeeId: number, outstanding: number) {
    setPay(null);
    setAdvanceRow(null);
    setGiveOpen(false);
    setSettleEmp(employeeId);
    setSettleAmount(String(Math.round(outstanding * 100) / 100));
  }

  // Tally an advance against a later payment: reduce the outstanding, oldest advance first.
  async function settleAdvance(employeeId: number) {
    if (!ws.session) return;
    const group = advanceByEmployee.get(employeeId);
    if (!group) return;
    const amount = toNumber(settleAmount);
    if (amount <= 0) { ws.fail("Enter the amount to tally."); return; }
    if (amount > group.outstanding + 0.005) { ws.fail(`Only ${formatCurrency(group.outstanding)} advance is outstanding for this team.`); return; }
    const updates: Array<{ id: number; settled_amount: number }> = [];
    let remaining = amount;
    [...group.rows]
      .sort((a, b) => a.advance_date.localeCompare(b.advance_date) || a.id - b.id)
      .forEach((row) => {
        if (remaining <= 0.005) return;
        const openOnRow = Number(row.amount) - Number(row.settled_amount);
        if (openOnRow <= 0.005) return;
        const apply = Math.min(openOnRow, remaining);
        updates.push({ id: row.id, settled_amount: Math.round((Number(row.settled_amount) + apply) * 100) / 100 });
        remaining -= apply;
      });
    ws.clearFeedback();
    ws.setSaving(true);
    for (const update of updates) {
      const { error } = await supabase.from("labor_advances").update({ settled_amount: update.settled_amount }).eq("id", update.id).eq("trader_id", ws.session.user.id);
      if (error) { ws.setSaving(false); ws.fail(error.message); return; }
    }
    ws.setSaving(false);
    closeAdvanceForms();
    ws.notify(`Tallied ${formatCurrency(amount)} from ${ws.employeeById.get(employeeId)?.name ?? "the team"}'s advance.`);
    await ws.refresh();
  }

  const expenseWho = (expense: Expense) => {
    if (expense.employee_id) return ws.employeeById.get(expense.employee_id)?.name ?? "Team";
    if (expense.vehicle_id) return ws.vehicleById.get(expense.vehicle_id)?.vehicle_number ?? "Vehicle";
    return expense.description ?? "—";
  };
  const expenseLink = (expense: Expense) => expense.purchase_id ? formatPurchaseId(expense.purchase_id) : expense.sale_id ? formatSaleId(expense.sale_id) : "";
  // Where to see this wage/cost's history and undo or edit a payment: the team's page for a wage, else the expenses list.
  const expenseHistoryHref = (expense: Expense) => expense.employee_id ? `/dashboard/team/${expense.employee_id}` : "/dashboard/expenses";

  // A compact inline "record a payment" form, shared by buyer receipts, farmer payments and wages.
  // Shows the amount with commas as you type, and a small hint of what will still be owed (or, for a
  // team wage, the extra that becomes an advance).
  const payFormRow = (target: PayTarget, onSave: () => void) => {
    const isWage = target.type === "wage";
    const wageHasTeam = target.type === "wage" && !!target.expense.employee_id;
    const due = targetDue(target);
    const amt = toNumber(payForm.amount);
    const remaining = Math.round((due - amt) * 100) / 100;
    let hint: ReactNode = null;
    if (amt > 0) {
      if (Math.abs(remaining) < 0.005) hint = <span className="pay-hint ok">{isWage ? "Clears this wage" : "Clears the balance"}</span>;
      else if (remaining > 0) hint = <span className="pay-hint">{formatCurrency(remaining)}{isWage ? " will stay pending" : " will still be due"}</span>;
      else if (wageHasTeam) hint = <span className="pay-hint ok">{formatCurrency(-remaining)} extra → saved as advance</span>;
      else hint = <span className="pay-hint over">{formatCurrency(-remaining)} over the amount owed</span>;
    }
    return (
    <div className="inline-form pending-pay">
      <div className="form-grid">
        <label>Amount (INR){hint}<input type="text" inputMode="decimal" value={formatAmountInput(payForm.amount)} onChange={(event) => setPayForm((current) => ({ ...current, amount: parseAmountInput(event.target.value) }))} autoFocus /></label>
        <label>Date<input type="date" value={payForm.date} onChange={(event) => setPayForm((current) => ({ ...current, date: event.target.value }))} /></label>
        {isWage ? null : <label>Method<select value={payForm.method} onChange={(event) => setPayForm((current) => ({ ...current, method: event.target.value as CashMethod }))}>{cashMethods.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}</select></label>}
      </div>
      <div className="row-actions"><button className="primary-button" disabled={ws.saving} onClick={onSave} type="button">Save</button><button className="link-button" onClick={() => setPay(null)} type="button">Cancel</button></div>
    </div>
    );
  };

  return (
    <div className="stack">
      <section className="welcome-band">
        <div><span className="eyebrow">Pending payments</span><h2>Everything you still need to collect, and everything you still owe.</h2><p>Receivables are money coming in from buyers. Payables are money going out to farmers, teams and for fuel and other costs.</p></div>
      </section>

      {ws.error ? <p className="error-message" role="alert">{ws.error}</p> : null}

      <div className="segmented sale-kind">
        <button className={tab === "receivables" ? "active" : ""} onClick={() => { setTab("receivables"); setOpen(null); setPay(null); }} type="button"><strong><ArrowDownLeft size={16} strokeWidth={2.2} aria-hidden="true" /> Receivables — {formatCurrency(receivableTotal)}</strong><span>Money to receive from coconut and husk buyers</span></button>
        <button className={tab === "payables" ? "active" : ""} onClick={() => { setTab("payables"); setOpen(null); setPay(null); }} type="button"><strong><ArrowUpRight size={16} strokeWidth={2.2} aria-hidden="true" /> Payables — {formatCurrency(payableTotal)}</strong><span>Money to pay farmers, teams and for fuel &amp; costs</span></button>
      </div>

      {tab === "receivables" ? (
        <Panel eyebrow="Pending receivables" title={`From buyers${receivableTotal > 0 ? ` — ${formatCurrency(receivableTotal)}` : ""}`}>
          {receivables.length ? <div className="pending-groups">{receivables.map((group) => {
            const key = `buyer:${group.buyerId}`;
            return <div className="pending-group" key={key}>
              <button className="pending-group-head" onClick={() => toggle(key)} type="button"><span className="pending-caret" aria-hidden="true">{open === key ? "▾" : "▸"}</span><span className="pending-name"><strong>{ws.buyerById.get(group.buyerId)?.name ?? "Buyer"}</strong><span className="muted-text">{group.sales.length} sale{group.sales.length > 1 ? "s" : ""}</span></span><strong className="positive">{formatCurrency(group.total)}</strong></button>
              {open === key ? <div className="pending-rows">{group.sales.map(({ sale, due }) => <div className="pending-row" key={sale.id}>
                <div className="pending-row-main"><Link href="/dashboard/sales" className="chip">{formatSaleId(sale.id)}</Link><span className="muted-text">{sale.sale_kind === "husk" ? "Husk" : "Coconut"} · {formatDate(sale.sale_date)}</span><Link href="/dashboard/sales" className="link-button">See history</Link></div>
                <span className="positive">{formatCurrency(due)}</span>
                {pay?.type === "buyer" && pay.sale.id === sale.id ? null : <button className="primary-button" onClick={() => startPay({ type: "buyer", sale }, due)} type="button">Receive</button>}
                {pay?.type === "buyer" && pay.sale.id === sale.id ? payFormRow({ type: "buyer", sale }, () => receiveBuyer(sale)) : null}
              </div>)}</div> : null}
            </div>;
          })}</div> : <EmptyState>No money pending from buyers. Every sale is fully received.</EmptyState>}
          <p className="field-hint">Receiving a payment here records it in the Cash book and clears the sale, exactly like &ldquo;Receive payment&rdquo; on the sales page.</p>
        </Panel>
      ) : (
        <div className="stack">
          <Panel eyebrow="Pending payables" title={`To farmers${farmerTotal > 0 ? ` — ${formatCurrency(farmerTotal)}` : ""}`} action={<Link className="metric-icon" href="/dashboard/purchases" aria-label="Farmer purchases"><HandCoins size={18} strokeWidth={2.2} aria-hidden="true" /></Link>}>
            {farmerPayables.length ? <div className="pending-groups">{farmerPayables.map((group) => {
              const key = `farmer:${group.farmerId}`;
              return <div className="pending-group" key={key}>
                <button className="pending-group-head" onClick={() => toggle(key)} type="button"><span className="pending-caret" aria-hidden="true">{open === key ? "▾" : "▸"}</span><span className="pending-name"><strong>{ws.farmerById.get(group.farmerId)?.name ?? "Farmer"}</strong><span className="muted-text">{group.purchases.length} purchase{group.purchases.length > 1 ? "s" : ""}</span></span><strong className="balance-cell">{formatCurrency(group.total)}</strong></button>
                {open === key ? <div className="pending-rows">{group.purchases.map(({ purchase, due }) => <div className="pending-row" key={purchase.id}>
                  <div className="pending-row-main"><Link href="/dashboard/purchases" className="chip">{formatPurchaseId(purchase.id)}</Link><span className="muted-text">{formatDate(purchase.trade_date)}</span><Link href="/dashboard/purchases" className="link-button">See history</Link></div>
                  <span className="balance-cell">{formatCurrency(due)}</span>
                  {pay?.type === "farmer" && pay.purchase.id === purchase.id ? null : <button className="primary-button" onClick={() => startPay({ type: "farmer", purchase }, due)} type="button">Pay</button>}
                  {pay?.type === "farmer" && pay.purchase.id === purchase.id ? payFormRow({ type: "farmer", purchase }, () => payFarmer(purchase)) : null}
                </div>)}</div> : null}
              </div>;
            })}</div> : <EmptyState>No money pending to farmers.</EmptyState>}
          </Panel>

          <Panel eyebrow="Pending payables" title={`Laborers & teams${laborGroups.reduce((sum, group) => sum + group.total, 0) > 0 ? ` — ${formatCurrency(laborGroups.reduce((sum, group) => sum + group.total, 0))}` : ""}`}>
            {laborGroups.length ? <div className="pending-groups">{laborGroups.map((group) => renderExpenseGroup(group, true))}</div> : <EmptyState>No labor wages pending. Harvesting, dehusking and loading wages appear here until paid.</EmptyState>}
            <p className="field-hint">Each wage shows the team and the farmer &amp; location the work was done for. Marking one paid is the same as &ldquo;Mark paid&rdquo; on the team and harvesting pages. Use &ldquo;+ Advance&rdquo; to give a team extra money on top of a wage.</p>
          </Panel>

          <Panel eyebrow="Advances" title={`Advances given to teams${advanceOutstandingTotal > 0 ? ` — ${formatCurrency(advanceOutstandingTotal)} to recover` : ""}`} action={<button className="secondary-button" disabled={ws.saving} onClick={() => (giveOpen ? closeAdvanceForms() : startGive(laborEmployees[0]?.id ?? 0, null))} type="button">{giveOpen ? "Close" : "Give advance"}</button>}>
            {giveOpen ? <div className="inline-form">
              <div className="form-grid">
                <label>Team / worker<select value={giveEmp} onChange={(event) => setGiveEmp(event.target.value ? Number(event.target.value) : "")}>{laborEmployees.length ? laborEmployees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>) : <option value="">No teams yet</option>}</select></label>
                <label>Advance amount (INR)<input type="number" min="0" step="0.01" value={advanceForm.amount} onChange={(event) => setAdvanceForm((current) => ({ ...current, amount: event.target.value }))} /></label>
                <label>Date<input type="date" value={advanceForm.date} onChange={(event) => setAdvanceForm((current) => ({ ...current, date: event.target.value }))} /></label>
                <label style={{ gridColumn: "1 / -1" }}>Note — what is this advance for<input value={advanceForm.note} onChange={(event) => setAdvanceForm((current) => ({ ...current, note: event.target.value }))} placeholder="e.g. family help, adjust from next wage" /></label>
              </div>
              <div className="row-actions"><button className="primary-button" disabled={ws.saving} onClick={() => giveAdvance(typeof giveEmp === "number" ? giveEmp : 0)} type="button">Save advance</button><button className="link-button" onClick={closeAdvanceForms} type="button">Cancel</button></div>
            </div> : null}
            {outstandingAdvances.length ? <div className="pending-groups">{outstandingAdvances.map((group) => {
              const name = ws.employeeById.get(group.employeeId)?.name ?? "Team";
              return <div className="pending-group" key={`adv:${group.employeeId}`}>
                <div className="pending-group-head" style={{ cursor: "default" }}><span className="pending-name"><strong>{name}</strong><span className="muted-text">Given {formatCurrency(group.given)} · tallied {formatCurrency(group.settled)}</span></span><strong className="balance-cell">{formatCurrency(group.outstanding)}</strong></div>
                <div className="pending-rows">
                  {group.rows.filter((row) => Number(row.amount) - Number(row.settled_amount) > 0.005).map((row) => <div className="pending-row" key={row.id}>
                    <div className="pending-row-main"><span className="muted-text">{formatDate(row.advance_date)}{row.note ? ` · ${row.note}` : ""}</span></div>
                    <span className="balance-cell">{formatCurrency(Number(row.amount) - Number(row.settled_amount))}</span>
                  </div>)}
                  {settleEmp === group.employeeId ? <div className="inline-form pending-pay">
                    <div className="form-grid"><label>Amount to tally (INR)<input type="number" min="0" step="0.01" value={settleAmount} onChange={(event) => setSettleAmount(event.target.value)} autoFocus /></label></div>
                    <div className="row-actions"><button className="primary-button" disabled={ws.saving} onClick={() => settleAdvance(group.employeeId)} type="button">Tally advance</button><button className="link-button" onClick={closeAdvanceForms} type="button">Cancel</button></div>
                  </div> : <div className="pending-row pending-row-actions"><button className="secondary-button" disabled={ws.saving} onClick={() => startSettle(group.employeeId, group.outstanding)} type="button">Tally against a payment</button></div>}
                </div>
              </div>;
            })}</div> : <EmptyState>No advances to recover. Use &ldquo;Give advance&rdquo; here, or &ldquo;+ Advance&rdquo; on a wage, when you pay a team extra to adjust later.</EmptyState>}
            <p className="field-hint">An advance is money you give a team on top of their wage — it is not counted as a business cost. When you deduct it from a later payment, tally it here and the outstanding drops.</p>
          </Panel>

          <Panel eyebrow="Pending payables" title={`Fuel & other costs${otherGroups.reduce((sum, group) => sum + group.total, 0) > 0 ? ` — ${formatCurrency(otherGroups.reduce((sum, group) => sum + group.total, 0))}` : ""}`}>
            {otherGroups.length ? <div className="pending-groups">{otherGroups.map((group) => renderExpenseGroup(group, false))}</div> : <EmptyState>No fuel, transport or other costs pending. Add a fuel line on a sale and it appears here until paid.</EmptyState>}
          </Panel>
        </div>
      )}
    </div>
  );

  function renderAdvanceForm(employeeId: number) {
    return <div className="inline-form pending-pay">
      <div className="form-grid">
        <label>Advance amount (INR)<input type="number" min="0" step="0.01" value={advanceForm.amount} onChange={(event) => setAdvanceForm((current) => ({ ...current, amount: event.target.value }))} autoFocus /></label>
        <label>Date<input type="date" value={advanceForm.date} onChange={(event) => setAdvanceForm((current) => ({ ...current, date: event.target.value }))} /></label>
        <label style={{ gridColumn: "1 / -1" }}>Note — what is this advance for<input value={advanceForm.note} onChange={(event) => setAdvanceForm((current) => ({ ...current, note: event.target.value }))} placeholder="e.g. family help, adjust from next wage" /></label>
      </div>
      <div className="row-actions"><button className="primary-button" disabled={ws.saving} onClick={() => giveAdvance(employeeId)} type="button">Save advance</button><button className="link-button" onClick={closeAdvanceForms} type="button">Cancel</button></div>
    </div>;
  }

  function renderExpenseGroup(group: { category: string; label: string; total: number; items: Expense[] }, isLabor: boolean) {
    const key = `cat:${group.category}`;
    return <div className="pending-group" key={key}>
      <button className="pending-group-head" onClick={() => toggle(key)} type="button"><span className="pending-caret" aria-hidden="true">{open === key ? "▾" : "▸"}</span><span className="pending-name"><strong>{group.label}</strong><span className="muted-text">{group.items.length} unpaid</span></span><strong className="balance-cell">{formatCurrency(group.total)}</strong></button>
      {open === key ? <div className="pending-rows">
        <div className="pending-row pending-row-actions"><button className="secondary-button" disabled={ws.saving} onClick={() => markAllPaid(group.items, group.label)} type="button">Mark all paid ({formatCurrency(group.total)})</button></div>
        {group.items.map((expense) => {
          const detail = [isLabor ? laborContext(expense) : null, formatDate(expense.expense_date), expenseLink(expense) || null].filter(Boolean).join(" · ");
          const canAdvance = isLabor && !!expense.employee_id;
          const outstanding = expenseOutstanding(expense);
          const partlyPaid = !expense.paid && Number(expense.paid_amount ?? 0) > 0.005;
          const payingThis = pay?.type === "wage" && pay.expense.id === expense.id;
          return <div className="pending-row" key={expense.id}>
            <div className="pending-row-main"><strong>{expenseWho(expense)}</strong><span className="muted-text">{detail}{partlyPaid ? ` · paid ${formatCurrency(Number(expense.paid_amount))} of ${formatCurrency(Number(expense.amount))}` : ""}</span><Link href={expenseHistoryHref(expense)} className="link-button">See history</Link></div>
            <span className="balance-cell">{formatCurrency(outstanding)}</span>
            {payingThis || advanceRow === expense.id ? null : <button className="primary-button" disabled={ws.saving} onClick={() => startPay({ type: "wage", expense }, outstanding)} type="button">Pay</button>}
            {canAdvance && !payingThis && advanceRow !== expense.id ? <button className="secondary-button" disabled={ws.saving} onClick={() => startGive(expense.employee_id as number, expense.id)} type="button">+ Advance</button> : null}
            {payingThis ? payFormRow({ type: "wage", expense }, () => payWage(expense)) : null}
            {advanceRow === expense.id ? renderAdvanceForm(expense.employee_id as number) : null}
          </div>;
        })}
      </div> : null}
    </div>;
  }
}
