"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { ArrowLeftRight, Boxes, CalendarClock, HandCoins, HardHat, LayoutDashboard, Leaf, LogOut, Package, Receipt, Recycle, Settings, ShoppingCart, Sprout, Store, Trees, Truck, UserCog, UsersRound, Wallet } from "lucide-react";
import { useWorkspace } from "../lib/workspace";
import { resumeHref, useDraftIndex } from "../lib/useDraft";
import { useLang } from "../../lib/i18n";
import { NotificationsBell } from "./NotificationsBell";

type NavItem = { href: string; label: string; short: string; icon: LucideIcon; description: string };

const navLabelKey: Record<string, string> = {
  "/dashboard": "nav.dashboard",
  "/dashboard/harvesting": "nav.harvesting",
  "/dashboard/purchases": "nav.purchases",
  "/dashboard/stock": "nav.stock",
  "/dashboard/sales": "nav.sales",
  "/dashboard/husk-purchases": "nav.huskPurchase",
  "/dashboard/husk-sales": "nav.huskSale",
  "/dashboard/farmers": "nav.farmers",
  "/dashboard/reminders": "nav.reminders",
  "/dashboard/buyers": "nav.buyers",
  "/dashboard/team": "nav.team",
  "/dashboard/expenses": "nav.expenses",
  "/dashboard/transactions": "nav.transactions",
  "/dashboard/pending": "nav.pending",
  "/dashboard/cash": "nav.cash",
  "/dashboard/wastage": "nav.wastage",
  "/dashboard/settings": "nav.settings"
};

// Page subtitle (top bar) translation keys, keyed by the nav href.
const navDescKey: Record<string, string> = {
  "/dashboard": "nav.dashboard.desc",
  "/dashboard/harvesting": "nav.harvesting.desc",
  "/dashboard/purchases": "nav.purchases.desc",
  "/dashboard/stock": "nav.stock.desc",
  "/dashboard/sales": "nav.sales.desc",
  "/dashboard/husk-purchases": "nav.huskPurchase.desc",
  "/dashboard/husk-sales": "nav.huskSale.desc",
  "/dashboard/farmers": "nav.farmers.desc",
  "/dashboard/reminders": "nav.reminders.desc",
  "/dashboard/buyers": "nav.buyers.desc",
  "/dashboard/team": "nav.team.desc",
  "/dashboard/expenses": "nav.expenses.desc",
  "/dashboard/transactions": "nav.transactions.desc",
  "/dashboard/pending": "nav.pending.desc",
  "/dashboard/cash": "nav.cash.desc",
  "/dashboard/wastage": "nav.wastage.desc",
  "/dashboard/settings": "nav.settings.desc"
};

// Sub-pages (new-entry screens, account) carry their own label + subtitle translation keys.
const subPageKey: Record<string, { label: string; desc: string }> = {
  "/dashboard/purchases/new": { label: "sub.purchaseNew", desc: "sub.purchaseNew.desc" },
  "/dashboard/sales/new": { label: "sub.saleNew", desc: "sub.saleNew.desc" },
  "/dashboard/husk-sales/new": { label: "sub.huskSaleNew", desc: "sub.huskSaleNew.desc" },
  "/dashboard/husk-purchases": { label: "nav.huskPurchase", desc: "nav.huskPurchase.desc" },
  "/dashboard/account": { label: "sub.account", desc: "sub.account.desc" }
};

export const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard, description: "Profit, stock, cash and outstanding balances at a glance." },
  { href: "/dashboard/harvesting", label: "Coconut Harvesting", short: "Harvest", icon: Trees, description: "Harvesting teams, the coconuts they harvest each day, and the labor you pay them." },
  { href: "/dashboard/purchases", label: "Farmer purchase", short: "Buy", icon: ShoppingCart, description: "Coconut bought from farmers and what is still in stock." },
  { href: "/dashboard/stock", label: "Stock", short: "Stock", icon: Boxes, description: "Weigh per-nut purchases into stock so they can go into a lorry load." },
  { href: "/dashboard/sales", label: "Coconut sales", short: "Sell", icon: Truck, description: "Coconut loads sold to buyers." },
  { href: "/dashboard/husk-purchases", label: "Husk purchase", short: "Husk buy", icon: Leaf, description: "Husk bought straight from a farmer, without any coconut." },
  { href: "/dashboard/husk-sales", label: "Husk sale", short: "Husk sell", icon: Package, description: "Husk sold to buyers, from your coconut purchases or husk purchases." },
  { href: "/dashboard/farmers", label: "Farmers", short: "Farmers", icon: UsersRound, description: "Farmer contacts and their farming locations." },
  { href: "/dashboard/reminders", label: "Harvest reminders", short: "Reminders", icon: CalendarClock, description: "Which farmers are due for the next harvest, and WhatsApp reminders to them." },
  { href: "/dashboard/buyers", label: "Buyers", short: "Buyers", icon: Store, description: "Coconut and husk buyers you sell to." },
  { href: "/dashboard/team", label: "Team & vehicles", short: "Team", icon: HardHat, description: "Workers you pay and vehicles you run." },
  { href: "/dashboard/expenses", label: "Expenses", short: "Spend", icon: Receipt, description: "Labor, transport, diesel, food and other costs." },
  { href: "/dashboard/transactions", label: "Transactions", short: "Money", icon: ArrowLeftRight, description: "Every rupee in and out, day by day, across purchases, sales, expenses and the cash book." },
  { href: "/dashboard/pending", label: "Pending payments", short: "Pending", icon: HandCoins, description: "Money to receive from buyers, and money to pay farmers, teams and for diesel and other costs." },
  { href: "/dashboard/cash", label: "Cash book", short: "Cash", icon: Wallet, description: "Capital, payments to farmers and receipts from buyers." },
  { href: "/dashboard/wastage", label: "Wastage coconuts", short: "Wastage", icon: Recycle, description: "Coconuts wasted at the weighing stage, and selling them off at a small rate." },
  { href: "/dashboard/settings", label: "Settings", short: "Settings", icon: Settings, description: "Default purchase method, deduction rates, husk price and Kudume wastage." }
];

const subPages: Record<string, { label: string; description: string }> = {
  "/dashboard/purchases/new": { label: "New purchase", description: "Record coconut bought from a farmer. Costs are calculated for you." },
  "/dashboard/sales/new": { label: "New sale", description: "Pick the purchases going in this load, then enter the buyer and weighbridge details." },
  "/dashboard/husk-sales/new": { label: "New husk sale", description: "Pick the husk you are selling, then enter the buyer, rate and any delivery costs." },
  "/dashboard/husk-purchases": { label: "Husk purchase", description: "Record husk bought straight from a farmer, without any coconut." },
  "/dashboard/account": { label: "Account", description: "Your profile, business details and subscription." }
};

function pageMeta(pathname: string) {
  if (subPages[pathname]) return subPages[pathname];
  const match = navItems.find((item) => item.href !== "/dashboard" && pathname.startsWith(item.href)) ?? navItems[0];
  return { label: match.label, description: match.description, href: match.href };
}

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const workspace = useWorkspace();
  const { status, profile, message, signOut } = workspace;
  const drafts = useDraftIndex(workspace.session?.user.id);
  const { t } = useLang();
  // Clear a stale success/error message when moving to another page, so an error from one page
  // (e.g. a failed delete) does not linger across the whole app.
  const clearRef = useRef(workspace.clearFeedback);
  clearRef.current = workspace.clearFeedback;
  const firstNav = useRef(true);
  useEffect(() => {
    if (firstNav.current) { firstNav.current = false; return; }
    clearRef.current();
  }, [pathname]);
  const navLabel = (item: NavItem) => (navLabelKey[item.href] ? t(navLabelKey[item.href]) : item.label);

  // While an entry is unsaved, its sidebar item reopens that entry instead of the list.
  const resumeTargets: Record<string, string | null> = {
    "/dashboard/purchases": resumeHref(drafts, "purchase", "/dashboard/purchases/new"),
    "/dashboard/husk-purchases": drafts.some((draft) => draft.form === "husk-purchase") ? "/dashboard/husk-purchases" : null,
    "/dashboard/stock": drafts.some((draft) => draft.form === "stock") ? "/dashboard/stock" : null
  };
  // Sales and husk sales always land on their history list; the list's banner offers "Continue".
  const draftFormByHref: Record<string, string> = { "/dashboard/sales": "sale", "/dashboard/husk-sales": "husk-sale" };
  const hrefFor = (item: NavItem) => resumeTargets[item.href] ?? item.href;
  const hasDraft = (item: NavItem) => Boolean(resumeTargets[item.href]) || (draftFormByHref[item.href] ? drafts.some((draft) => draft.form === draftFormByHref[item.href]) : false);

  if (status === "loading") {
    return <main className="page-shell"><section className="auth-panel loading-panel"><span className="eyebrow">BizzTrack</span><h1>{t("chrome.loadingWorkspace")}</h1><p>{t("chrome.loadingBody")}</p></section></main>;
  }
  if (status === "signed-out") {
    return <main className="page-shell"><section className="auth-panel"><span className="eyebrow">BizzTrack</span><h1>{t("chrome.signInRequired")}</h1><p>{t("chrome.signInBody")}</p><a className="primary-button" href="/login">{t("chrome.goToSignIn")}</a></section></main>;
  }
  if (status === "no-profile") {
    return <main className="page-shell"><section className="auth-panel"><span className="eyebrow">BizzTrack</span><h1>Finish your profile first</h1><p>Choose your workspace type to continue.</p><a className="primary-button" href="/login">Continue</a></section></main>;
  }
  if (status === "not-trader") {
    return <main className="page-shell"><section className="auth-panel"><span className="eyebrow">BizzTrack</span><h1>Trader workspace only</h1><p>This workspace is for trader accounts.</p><button className="primary-button" onClick={() => void signOut()} type="button">Sign out</button></section></main>;
  }

  const meta = pageMeta(pathname);
  const sub = subPageKey[pathname];
  const titleText = sub ? t(sub.label) : ("href" in meta && meta.href && navLabelKey[meta.href] ? t(navLabelKey[meta.href]) : meta.label);
  const descText = sub ? t(sub.desc) : ("href" in meta && meta.href && navDescKey[meta.href] ? t(navDescKey[meta.href]) : meta.description);

  return (
    <main className="authenticated-shell v2-shell">
      <aside className="desktop-sidebar">
        <div className="sidebar-brand"><div className="brand-lockup"><span className="brand-mark"><Sprout size={21} strokeWidth={2.4} aria-hidden="true" /></span><div><strong>BIZZTRACK</strong><span>{t("chrome.traderWorkspace")}</span></div></div></div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map((item) => { const Icon = item.icon; const active = isActive(pathname, item.href); return <Link className={active ? "active" : ""} href={hrefFor(item)} key={item.href} aria-current={active ? "page" : undefined} title={hasDraft(item) ? t("chrome.opensUnsaved") : undefined}><Icon size={18} strokeWidth={2.2} aria-hidden="true" /><span>{navLabel(item)}</span>{hasDraft(item) ? <em className="nav-draft">{t("chrome.unsaved")}</em> : null}</Link>; })}
        </nav>
        <div className="sidebar-account" style={{ display: "grid", gap: 8 }}><div style={{ display: "grid", gap: 2, minWidth: 0 }}><span className="eyebrow">{t("chrome.signedInAs")}</span><strong style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{profile?.business_name || profile?.full_name}</strong><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{profile?.email}</span></div><Link href="/dashboard/account" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 12px", borderRadius: 9, border: "1px solid var(--line-strong)", color: "inherit", fontWeight: 600, fontSize: "0.85rem", textDecoration: "none" }}><UserCog size={16} strokeWidth={2.2} aria-hidden="true" />{t("chrome.accountSettings")}</Link></div>
        <button className="secondary-button sidebar-signout" onClick={() => void signOut()} type="button"><LogOut size={17} strokeWidth={2.2} aria-hidden="true" />{t("chrome.signOut")}</button>
      </aside>

      <section className="app-main">
        <header className="topbar">
          <div><span className="eyebrow">BizzTrack</span><h1>{titleText}</h1><p>{descText}</p></div>
          <div className="topbar-actions" style={{ display: "flex", alignItems: "center", gap: 10 }}><NotificationsBell /><button className="secondary-button topbar-signout" onClick={() => void signOut()} type="button">{t("chrome.signOut")}</button></div>
        </header>
        <nav className="mobile-section-nav" aria-label="Mobile navigation">
          {navItems.map((item) => { const Icon = item.icon; const active = isActive(pathname, item.href); return <Link className={active ? "active" : ""} href={hrefFor(item)} key={item.href} aria-current={active ? "page" : undefined}><Icon size={16} strokeWidth={2.2} aria-hidden="true" /><span>{navLabel(item)}</span>{hasDraft(item) ? <em className="nav-draft">•</em> : null}</Link>; })}
        </nav>
        {message ? <p className="status-message">{message}</p> : null}
        {children}
      </section>
    </main>
  );
}
