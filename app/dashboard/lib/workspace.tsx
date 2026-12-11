"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../../supabaseClient";
import type { Buyer, CashEntry, Employee, Expense, Farmer, FarmerLocation, HarvestingEntry, HarvestingTeam, HarvestingTeamMember, HuskSaleItem, LaborAdvance, Profile, Purchase, Sale, SaleItem, StockEntry, StockEntryItem, StockWastage, TraderSettings, Vehicle, WastageSale, WastageSaleItem } from "./types";
import { buildHuskMap, buildStockMap, type HuskInfo, type StockInfo } from "./calc";
import { friendlyError } from "./errors";

export type WorkspaceStatus = "loading" | "signed-out" | "no-profile" | "not-trader" | "ready";

type WorkspaceData = {
  farmers: Farmer[];
  locations: FarmerLocation[];
  purchases: Purchase[];
  settings: TraderSettings | null;
  buyers: Buyer[];
  employees: Employee[];
  vehicles: Vehicle[];
  sales: Sale[];
  saleItems: SaleItem[];
  huskSaleItems: HuskSaleItem[];
  stockEntries: StockEntry[];
  stockEntryItems: StockEntryItem[];
  stockWastage: StockWastage[];
  harvestingTeams: HarvestingTeam[];
  harvestingTeamMembers: HarvestingTeamMember[];
  harvestingEntries: HarvestingEntry[];
  expenses: Expense[];
  cashEntries: CashEntry[];
  wastageSales: WastageSale[];
  wastageSaleItems: WastageSaleItem[];
  laborAdvances: LaborAdvance[];
};

const emptyData: WorkspaceData = {
  farmers: [],
  locations: [],
  purchases: [],
  settings: null,
  buyers: [],
  employees: [],
  vehicles: [],
  sales: [],
  saleItems: [],
  huskSaleItems: [],
  stockEntries: [],
  stockEntryItems: [],
  stockWastage: [],
  harvestingTeams: [],
  harvestingTeamMembers: [],
  harvestingEntries: [],
  expenses: [],
  cashEntries: [],
  wastageSales: [],
  wastageSaleItems: [],
  laborAdvances: []
};

export type Workspace = WorkspaceData & {
  session: Session | null;
  profile: Profile | null;
  status: WorkspaceStatus;
  message: string;
  error: string;
  saving: boolean;
  setSaving: (value: boolean) => void;
  notify: (message: string) => void;
  fail: (error: string) => void;
  clearFeedback: () => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  farmerById: Map<number, Farmer>;
  locationById: Map<number, FarmerLocation>;
  purchaseById: Map<number, Purchase>;
  buyerById: Map<number, Buyer>;
  saleById: Map<number, Sale>;
  employeeById: Map<number, Employee>;
  vehicleById: Map<number, Vehicle>;
  harvestingTeamById: Map<number, HarvestingTeam>;
  stock: Map<number, StockInfo>;
  husk: Map<number, HuskInfo>;
  traderName: string;
};

const WorkspaceContext = createContext<Workspace | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<WorkspaceStatus>("loading");
  const [data, setData] = useState<WorkspaceData>(emptyData);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadWorkspace = useCallback(async (activeSession: Session | null) => {
    if (!activeSession) {
      setProfile(null);
      setData(emptyData);
      setStatus("signed-out");
      return;
    }
    const profileResult = await supabase.from("profiles").select("*").eq("id", activeSession.user.id).maybeSingle();
    if (profileResult.error) {
      setError(friendlyError(profileResult.error.message));
      setStatus("ready");
      return;
    }
    const loadedProfile = profileResult.data as Profile | null;
    setProfile(loadedProfile);
    if (!loadedProfile?.account_type) {
      setStatus("no-profile");
      return;
    }
    if (loadedProfile.account_type !== "trader") {
      setStatus("not-trader");
      return;
    }
    const [farmers, locations, purchases, settings, buyers, employees, vehicles, sales, saleItems, huskSaleItems, stockEntries, stockEntryItems, stockWastage, harvestingTeams, harvestingTeamMembers, harvestingEntries, expenses, cashEntries, wastageSales, wastageSaleItems] = await Promise.all([
      supabase.from("trader_farmers").select("*").order("name"),
      supabase.from("farmer_locations").select("*").order("location_name"),
      supabase.from("coconut_trades").select("*").order("trade_date", { ascending: false }).order("id", { ascending: false }),
      supabase.from("trader_settings").select("*").maybeSingle(),
      supabase.from("buyers").select("*").order("name"),
      supabase.from("employees").select("*").order("name"),
      supabase.from("vehicles").select("*").order("vehicle_number"),
      supabase.from("sales").select("*").order("sale_date", { ascending: false }).order("id", { ascending: false }),
      supabase.from("sale_items").select("*"),
      supabase.from("husk_sale_items").select("*"),
      supabase.from("stock_entries").select("*").order("entry_date", { ascending: false }).order("id", { ascending: false }),
      supabase.from("stock_entry_items").select("*"),
      supabase.from("stock_wastage").select("*").order("wastage_date", { ascending: false }).order("id", { ascending: false }),
      supabase.from("harvesting_teams").select("*").order("name"),
      supabase.from("harvesting_team_members").select("*"),
      supabase.from("harvesting_entries").select("*").order("harvest_date", { ascending: false }).order("id", { ascending: false }),
      supabase.from("expenses").select("*").order("expense_date", { ascending: false }).order("id", { ascending: false }),
      supabase.from("cash_entries").select("*").order("entry_date", { ascending: false }).order("id", { ascending: false }),
      supabase.from("wastage_sales").select("*").order("sale_date", { ascending: false }).order("id", { ascending: false }),
      supabase.from("wastage_sale_items").select("*")
    ]);
    const failed = [farmers, locations, purchases, settings, buyers, employees, vehicles, sales, saleItems, huskSaleItems, stockEntries, stockEntryItems, stockWastage, harvestingTeams, harvestingTeamMembers, harvestingEntries, expenses, cashEntries, wastageSales, wastageSaleItems].find((result) => result.error);
    if (failed?.error) {
      setError(friendlyError(failed.error.message));
    } else {
      // Loaded separately and guarded: a trader whose database predates the labor_advances table
      // still gets a working dashboard (advances simply show as empty until the migration is applied).
      let laborAdvances: LaborAdvance[] = [];
      const advancesResult = await supabase.from("labor_advances").select("*").order("advance_date", { ascending: false }).order("id", { ascending: false });
      if (!advancesResult.error) laborAdvances = (advancesResult.data ?? []) as LaborAdvance[];
      setData({
        farmers: (farmers.data ?? []) as Farmer[],
        locations: (locations.data ?? []) as FarmerLocation[],
        purchases: (purchases.data ?? []) as Purchase[],
        settings: (settings.data ?? null) as TraderSettings | null,
        buyers: (buyers.data ?? []) as Buyer[],
        employees: (employees.data ?? []) as Employee[],
        vehicles: (vehicles.data ?? []) as Vehicle[],
        sales: (sales.data ?? []) as Sale[],
        saleItems: (saleItems.data ?? []) as SaleItem[],
        huskSaleItems: (huskSaleItems.data ?? []) as HuskSaleItem[],
        stockEntries: (stockEntries.data ?? []) as StockEntry[],
        stockEntryItems: (stockEntryItems.data ?? []) as StockEntryItem[],
        stockWastage: (stockWastage.data ?? []) as StockWastage[],
        harvestingTeams: (harvestingTeams.data ?? []) as HarvestingTeam[],
        harvestingTeamMembers: (harvestingTeamMembers.data ?? []) as HarvestingTeamMember[],
        harvestingEntries: (harvestingEntries.data ?? []) as HarvestingEntry[],
        expenses: (expenses.data ?? []) as Expense[],
        cashEntries: (cashEntries.data ?? []) as CashEntry[],
        wastageSales: (wastageSales.data ?? []) as WastageSale[],
        wastageSaleItems: (wastageSaleItems.data ?? []) as WastageSaleItem[],
        laborAdvances
      });
    }
    setStatus("ready");
  }, []);

  useEffect(() => {
    let active = true;
    let loadedUserId: string | null | undefined;
    supabase.auth.getSession().then(({ data: sessionData }) => {
      if (!active) return;
      loadedUserId = sessionData.session?.user.id ?? null;
      setSession(sessionData.session);
      void loadWorkspace(sessionData.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      const nextUserId = nextSession?.user.id ?? null;
      setSession(nextSession);
      if (loadedUserId !== undefined && nextUserId === loadedUserId) return;
      loadedUserId = nextUserId;
      void loadWorkspace(nextSession);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadWorkspace]);

  const refresh = useCallback(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    await loadWorkspace(sessionData.session);
  }, [loadWorkspace]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setData(emptyData);
    setStatus("signed-out");
  }, []);

  const value = useMemo<Workspace>(() => {
    const farmerById = new Map(data.farmers.map((farmer) => [farmer.id, farmer]));
    const locationById = new Map(data.locations.map((location) => [location.id, location]));
    const purchaseById = new Map(data.purchases.map((purchase) => [purchase.id, purchase]));
    const buyerById = new Map(data.buyers.map((buyer) => [buyer.id, buyer]));
    const saleById = new Map(data.sales.map((sale) => [sale.id, sale]));
    const employeeById = new Map(data.employees.map((employee) => [employee.id, employee]));
    const vehicleById = new Map(data.vehicles.map((vehicle) => [vehicle.id, vehicle]));
    const harvestingTeamById = new Map(data.harvestingTeams.map((team) => [team.id, team]));
    return {
      ...data,
      session,
      profile,
      status,
      message,
      error,
      saving,
      setSaving,
      notify: (text: string) => { setMessage(text); setError(""); },
      fail: (text: string) => { setError(friendlyError(text)); setMessage(""); },
      clearFeedback: () => { setMessage(""); setError(""); },
      refresh,
      signOut,
      farmerById,
      locationById,
      purchaseById,
      buyerById,
      saleById,
      employeeById,
      vehicleById,
      harvestingTeamById,
      stock: buildStockMap(data.purchases, data.saleItems, data.stockEntries, data.stockEntryItems, data.stockWastage),
      husk: buildHuskMap(data.purchases, data.stockEntries, data.stockEntryItems, data.huskSaleItems),
      traderName: profile?.business_name || profile?.full_name || "Trader"
    };
  }, [data, session, profile, status, message, error, saving, refresh, signOut]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside the Version 2 workspace.");
  return context;
}
