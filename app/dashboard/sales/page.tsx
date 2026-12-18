"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CirclePlus } from "lucide-react";
import { supabase } from "../../supabaseClient";
import { useWorkspace } from "../lib/workspace";
import { allocationCost, laborCostByPurchase, laborPerPieceOf, receivedFromBuyer, saleOutstanding, saleStatusWithout, statusForBalance } from "../lib/calc";
import { formatCurrency, formatDate, formatNumber, formatPurchaseId, formatSaleId, today, toNumber } from "../lib/format";
import { cashMethods, type CashEntry, type CashMethod, type Sale, type SaleKind } from "../lib/types";
import { downloadSalePdf } from "../lib/pdf";
import { EmptyState, StatusBadge } from "../components/ui";
import { ResumeBanner } from "../components/ResumeBanner";
import { RowMenu } from "../components/RowMenu";

type ReceiptForm = { amount: string; date: string; method: CashMethod; description: string };

export function SalesHistory({ forcedKind, heading }: { forcedKind?: SaleKind; heading?: string }) {
  const ws = useWorkspace();
  const router = useRouter();
  const isHusk = forcedKind === "husk";
  const title = forcedKind === "husk" ? "Husk sale history" : forcedKind === "coconut" ? "Coconut sales history" : heading ?? "Sales history";
  const newSaleHref = isHusk ? "/dashboard/husk-sales/new" : "/dashboard/sales/new";
  const editHref = (sale: Sale) => `${sale.sale_kind === "husk" ? "/dashboard/husk-sales/new" : "/dashboard/sales/new"}?edit=${sale.id}`;
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | "coconut" | "husk">("all");
  const [buyerFilter, setBuyerFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "due" | "paid">("all");
  const [receiptFor, setReceiptFor] = useState<number | null>(null);
  const [receiptForm, setReceiptForm] = useState<ReceiptForm>({ amount: "", date: today(), method: "cash", description: "" });

  const itemsBySale = useMemo(() => {
    const map = new Map<number, typeof ws.saleItems>();
    ws.saleItems.forEach((item) => map.set(item.sale_id, [...(map.get(item.sale_id) ?? []), item]));
    return map;
  }, [ws.saleItems]);

  const huskItemsBySale = useMemo(() => {
    const map = new Map<number, typeof ws.huskSaleItems>();
    ws.huskSaleItems.forEach((item) => map.set(item.sale_id, [...(map.get(item.sale_id) ?? []), item]));
    return map;
  }, [ws.huskSaleItems]);

  // Dehusking + harvesting wages owed per purchase — the trader's own labour, which must be debited
  // from a coconut sale's margin (allocated to the pieces sold), same as the per-purchase P&L does.
  const laborTotalByPurchase = useMemo(() => laborCostByPurchase(ws.expenses, ws.harvestingEntries), [ws.expenses, ws.harvestingEntries]);

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return ws.sales.filter((sale) => {
      const activeKind = forcedKind ?? kindFilter;
      if (activeKind !== "all" && sale.sale_kind !== activeKind) return false;
      if (buyerFilter && String(sale.buyer_id) !== buyerFilter) return false;
      const due = saleOutstanding(sale, ws.cashEntries);
      if (statusFilter === "due" && due <= 0.005) return false;
      if (statusFilter === "paid" && due > 0.005) return false;
      if (!query) return true;
      const buyer = ws.buyerById.get(sale.buyer_id);
      const linked = (itemsBySale.get(sale.id) ?? []).map((item) => formatPurchaseId(item.purchase_id)).join(" ");
      return `${formatSaleId(sale.id)} ${buyer?.name ?? ""} ${buyer?.business_name ?? ""} ${buyer?.phone ?? ""} ${sale.vehicle_number ?? ""} ${sale.coconut_color} ${linked}`.toLowerCase().includes(query);
    });
  }, [ws.sales, ws.cashEntries, ws.buyerById, itemsBySale, search, kindFilter, buyerFilter, statusFilter, forcedKind]);

  function openReceipt(sale: Sale) {
    ws.clearFeedback();
    setReceiptFor(sale.id);
    setReceiptForm({ amount: String(Math.max(saleOutstanding(sale, ws.cashEntries), 0).toFixed(2)), date: today(), method: "cash", description: "" });
  }

  async function saveReceipt(sale: Sale) {
    if (!ws.session) return;
    const amount = toNumber(receiptForm.amount);
    const outstanding = saleOutstanding(sale, ws.cashEntries);
    if (amount <= 0) { ws.fail("Enter the amount received from the buyer."); return; }
    if (amount > outstanding + 0.005) { ws.fail(`Only ${formatCurrency(outstanding)} is receivable on this sale.`); return; }
    ws.setSaving(true);
    const { error } = await supabase.from("cash_entries").insert({ trader_id: ws.session.user.id, entry_date: receiptForm.date, kind: "buyer_receipt", amount, method: receiptForm.method, buyer_id: sale.buyer_id, sale_id: sale.id, description: receiptForm.description.trim() || null });
    if (!error) await supabase.from("sales").update({ payment_status: statusForBalance(outstanding - amount, true) }).eq("id", sale.id).eq("trader_id", ws.session.user.id);
    ws.setSaving(false);
    if (error) { ws.fail(error.message); return; }
    setReceiptFor(null);
    ws.notify("Buyer receipt recorded in the cash book.");
    await ws.refresh();
  }

  async function undoReceipt(sale: Sale, entry: CashEntry) {
    if (!ws.session) return;
    if (!window.confirm(`Reverse the receipt of ${formatCurrency(Number(entry.amount))} recorded on ${formatDate(entry.entry_date)}? It is removed from the cash book and the Transactions list, and the amount due goes back up.`)) return;
    ws.clearFeedback();
    ws.setSaving(true);
    const { error } = await supabase.from("cash_entries").delete().eq("id", entry.id).eq("trader_id", ws.session.user.id);
    if (!error) await supabase.from("sales").update({ payment_status: saleStatusWithout(sale, ws.cashEntries, entry.id) }).eq("id", sale.id).eq("trader_id", ws.session.user.id);
    ws.setSaving(false);
    if (error) { ws.fail(error.message); return; }
    ws.notify("Receipt reversed. The cash book, Transactions and balance due are restored.");
    await ws.refresh();
  }

  /** Reverse the most recent buyer receipt on this sale (undo a mistaken "Receive" click). */
  function reverseReceipt(sale: Sale, receipts: CashEntry[]) {
    const latest = [...receipts].sort((a, b) => (a.entry_date < b.entry_date ? 1 : a.entry_date > b.entry_date ? -1 : b.id - a.id))[0];
    if (latest) void undoReceipt(sale, latest);
  }

  async function deleteSale(sale: Sale) {
    if (!ws.session) return;
    if (!window.confirm(`Delete ${formatSaleId(sale.id)}? The included purchases return to stock. Receipts recorded against it stay in the cash book.`)) return;
    ws.clearFeedback();
    ws.setSaving(true);
    const { error } = await supabase.from("sales").delete().eq("id", sale.id).eq("trader_id", ws.session.user.id);
    ws.setSaving(false);
    if (error) { ws.fail(error.message); return; }
    ws.notify("Sale deleted and stock restored.");
    await ws.refresh();
  }

  return (
    <div className="stack">
    <ResumeBanner form={isHusk ? "husk-sale" : "sale"} newPath={newSaleHref} what="sale" />
    {ws.error ? <p className="error-message" role="alert">{ws.error}</p> : null}
    <section className="ledger-panel">
      <div className="panel-heading"><div><span className="eyebrow">Private ledger</span><h2>{title}</h2></div><div className="page-actions"><Link className="primary-button" href={newSaleHref}><CirclePlus size={18} strokeWidth={2.2} aria-hidden="true" />{isHusk ? "Record a husk sale" : "New coconut sale"}</Link>{isHusk ? null : <Link className="secondary-button" href="/dashboard/husk-sales">Husk sales</Link>}</div></div>
      <div className="filter-bar">
        <label className="search-field">Search sale ID, buyer, lorry or purchase ID<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="SAL-000001, buyer name, PUR-000003..." /></label>
        {forcedKind ? null : <label>Type<select value={kindFilter} onChange={(event) => setKindFilter(event.target.value as typeof kindFilter)}><option value="all">Coconut and husk</option><option value="coconut">Coconut loads</option><option value="husk">Husk sales</option></select></label>}
        <label>Buyer<select value={buyerFilter} onChange={(event) => setBuyerFilter(event.target.value)}><option value="">All buyers</option>{ws.buyers.map((buyer) => <option key={buyer.id} value={buyer.id}>{buyer.name}</option>)}</select></label>
        <label>Payment<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}><option value="all">All</option><option value="due">Balance due</option><option value="paid">Fully received</option></select></label>
      </div>
      <div className="table-wrap"><table><thead><tr><th>Sale</th><th>Date</th><th>Buyer</th><th>Details</th><th>Quantity</th><th>Rate</th><th>Total</th><th>Farmer side</th><th>Received / due</th><th>From purchases</th><th>Actions</th></tr></thead><tbody>
        {rows.map((sale) => {
          const buyer = ws.buyerById.get(sale.buyer_id);
          const items = itemsBySale.get(sale.id) ?? [];
          const huskItems = huskItemsBySale.get(sale.id) ?? [];
          // Costs the trader booked against this sale: husk delivery (loading/fuel/other) and any
          // "Your costs on this sale" lines (transport/driver/loading/custom). Both come off the margin.
          const saleExpenses = ws.expenses.filter((expense) => expense.sale_id === sale.id).reduce((sum, expense) => sum + Number(expense.amount), 0);
          const huskCost = huskItems.reduce((sum, item) => sum + Number(item.quantity_pieces) * (ws.husk.get(item.purchase_id)?.huskCostPerPiece ?? 0), 0);
          const huskMargin = Number(sale.total_amount) - huskCost - saleExpenses;
          const receipts = ws.cashEntries.filter((entry) => entry.kind === "buyer_receipt" && entry.sale_id === sale.id);
          const received = Number(sale.advance_amount) + receivedFromBuyer(sale.id, ws.cashEntries);
          const due = saleOutstanding(sale, ws.cashEntries);
          const status = statusForBalance(due, received > 0);
          const unit = sale.unit === "kg" ? "kg" : sale.unit === "piece" ? "pieces" : "loads";
          const costBasis = allocationCost(items, ws.stock);
          const stockDehusking = items.reduce((sum, item) => sum + Number(item.quantity_pieces) * (ws.stock.get(item.purchase_id)?.dehuskingCostPerPiece ?? 0), 0);
          // Dehusking/harvesting wages for the sold pieces — your labour, debited from the margin.
          const laborSpending = items.reduce((sum, item) => sum + Number(item.quantity_pieces) * laborPerPieceOf(item.purchase_id, laborTotalByPurchase, ws.purchaseById), 0);
          const totalSpending = costBasis + stockDehusking + laborSpending;
          const wasted = ws.stockWastage.filter((row) => row.sale_id === sale.id);
          const wastageLoss = wasted.reduce((sum, row) => sum + Number(row.quantity_pieces) * (ws.stock.get(row.purchase_id)?.coconutCostPerPiece ?? 0), 0);
          const margin = Number(sale.total_amount) - totalSpending - wastageLoss - saleExpenses;
          return <tr key={sale.id}>
            <td><strong>{formatSaleId(sale.id)}</strong><span className="muted-text">{sale.sale_kind === "husk" ? "Husk" : "Coconut load"}{sale.vehicle_number ? ` · ${sale.vehicle_number}` : ""}</span></td>
            <td>{formatDate(sale.sale_date)}</td>
            <td><strong>{buyer?.name ?? "Unknown buyer"}</strong><span className="muted-text">{buyer?.business_name || buyer?.phone || ""}</span></td>
            <td>{sale.sale_kind === "husk" ? "Husk" : <><span className={`coconut-dot ${sale.coconut_color}`}></span>{sale.coconut_color}<span className="muted-text">{sale.processing_type}{Number(sale.coconut_quantity) > 0 ? ` · ${formatNumber(Number(sale.coconut_quantity), 0)} pieces` : ""}</span></>}</td>
            <td>{formatNumber(Number(sale.quantity))} {unit}{sale.gross_weight_kg != null && Number(sale.gross_weight_kg) > 0 ? <span className="muted-text">Gross {formatNumber(Number(sale.gross_weight_kg))} kg</span> : null}</td>
            <td>{formatCurrency(Number(sale.rate))} / {sale.unit === "kg" ? "kg" : sale.unit === "piece" ? "nut" : "load"}</td>
            <td className="amount-cell">{formatCurrency(Number(sale.total_amount))}{Number(sale.transport_charge) > 0 ? <span className="muted-text">incl. transport {formatCurrency(Number(sale.transport_charge))}</span> : null}{Number(sale.deduction_amount) > 0 ? <span className="balance-cell">-{formatCurrency(Number(sale.deduction_amount))}</span> : null}</td>
            <td>{sale.sale_kind === "coconut" && items.length ? <div className="cell-stack"><span className="muted-text">Total spending</span><span className="balance-cell">{formatCurrency(totalSpending)}</span><span className="muted-text">Margin</span><span className={margin >= 0 ? "positive" : "balance-cell"}>{formatCurrency(margin)}</span></div> : sale.sale_kind === "husk" && huskItems.length ? <div className="cell-stack"><span className="muted-text">Husk cost</span><span className="balance-cell">{formatCurrency(huskCost)}</span><span className="muted-text">Margin</span><span className={huskMargin >= 0 ? "positive" : "balance-cell"}>{formatCurrency(huskMargin)}</span></div> : <span className="muted-text">-</span>}</td>
            <td><StatusBadge status={status} /><span className="muted-text">Received {formatCurrency(received)}</span>{due > 0.005 ? <span className="positive">Due {formatCurrency(due)}</span> : null}{receipts.length ? <div className="payment-list">{receipts.map((entry) => <span className="muted-text" key={entry.id}>{formatDate(entry.entry_date)} · {formatCurrency(Number(entry.amount))}</span>)}</div> : null}</td>
            <td>{items.length || wasted.length || huskItems.length ? <div className="chip-row">{items.map((item) => <Link className="chip" href={`/dashboard/purchases?focus=${item.purchase_id}`} key={item.id}>{formatPurchaseId(item.purchase_id)} · {formatNumber(Number(item.quantity_pieces), 0)}</Link>)}{huskItems.map((item) => <Link className="chip" href={`/dashboard/purchases?focus=${item.purchase_id}`} key={`husk-${item.id}`}>{formatPurchaseId(item.purchase_id)} · {formatNumber(Number(item.quantity_pieces), 0)} husk</Link>)}{wasted.map((row) => <span className="chip warn" key={`wasted-${row.id}`}>{formatPurchaseId(row.purchase_id)} · {formatNumber(Number(row.quantity_pieces), 0)} wasted</span>)}</div> : <span className="muted-text">-</span>}</td>
            <td><RowMenu>
              {(close) => <>
                <button role="menuitem" type="button" onClick={() => { close(); downloadSalePdf(sale, buyer, items, ws.purchaseById, ws.farmerById, ws.traderName); }}>Download PDF</button>
                <button role="menuitem" type="button" onClick={() => { close(); router.push(editHref(sale)); }}>Edit</button>
                {due > 0.005 ? <button role="menuitem" type="button" onClick={() => { close(); openReceipt(sale); }}>Receive payment</button> : null}
                {receipts.length ? <button role="menuitem" type="button" disabled={ws.saving} onClick={() => { close(); reverseReceipt(sale, receipts); }}>Reverse receipt</button> : null}
                <div className="menu-sep" />
                <button role="menuitem" type="button" className="danger" disabled={ws.saving} onClick={() => { close(); deleteSale(sale); }}>Delete</button>
              </>}
            </RowMenu>
            {receiptFor === sale.id ? <div className="inline-form"><strong>Receipt from {buyer?.name ?? "buyer"}</strong><div className="form-grid">
              <label>Amount (INR)<input type="number" min="0" step="0.01" value={receiptForm.amount} onChange={(event) => setReceiptForm((form) => ({ ...form, amount: event.target.value }))} /></label>
              <label>Date<input type="date" value={receiptForm.date} onChange={(event) => setReceiptForm((form) => ({ ...form, date: event.target.value }))} /></label>
              <label>Method<select value={receiptForm.method} onChange={(event) => setReceiptForm((form) => ({ ...form, method: event.target.value as CashMethod }))}>{cashMethods.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}</select></label>
              <label>Note <span className="optional">Optional</span><input value={receiptForm.description} onChange={(event) => setReceiptForm((form) => ({ ...form, description: event.target.value }))} placeholder="Part payment, final settlement..." /></label>
            </div><div className="row-actions"><button className="primary-button" disabled={ws.saving} onClick={() => saveReceipt(sale)} type="button">Save receipt</button><button className="link-button" onClick={() => setReceiptFor(null)} type="button">Cancel</button></div></div> : null}
            </td>
          </tr>;
        })}
      </tbody></table>{rows.length === 0 ? <EmptyState>No sales match this search. Create a load from purchases in stock.</EmptyState> : null}</div>
    </section>
    </div>
  );
}

export default function SalesPage() {
  return <SalesHistory forcedKind="coconut" />;
}
