export type Role = "farmer" | "trader";
export type CoconutColor = "green" | "brown" | "black";
export type HuskColor = "green" | "brown";
export type SaleColor = CoconutColor | "mixed";
export type ProcessingType = "mottai" | "kudume";
export type SaleProcessing = ProcessingType | "mixed";
export type PurchaseMode = "weight" | "quantity";
export type PaymentStatus = "pending" | "partial" | "paid";
export type SaleKind = "coconut" | "husk";
export type SaleUnit = "kg" | "piece" | "load";
export type EmployeeRole = "harvester" | "dehusker" | "loader" | "husk_loader" | "driver" | "supervisor" | "other";
export type VehicleType = "lorry" | "tempo" | "tractor" | "pickup" | "other";
export type Ownership = "own" | "hired";
export type ExpenseCategory =
  | "harvesting_labor"
  | "dehusking_labor"
  | "loading_labor"
  | "transport"
  | "diesel"
  | "vehicle_maintenance"
  | "food"
  | "husk_handling"
  | "other";
export type ExpenseScope = "coconut" | "husk" | "general";
export type CashKind =
  | "opening_balance"
  | "capital_in"
  | "capital_out"
  | "farmer_payment"
  | "buyer_receipt"
  | "other_income"
  | "other_expense";
export type CashMethod = "cash" | "bank" | "upi";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string;
  phone: string | null;
  account_type: Role | null;
  business_name: string | null;
};

export type Farmer = {
  id: number;
  phone: string;
  name: string;
  notes: string | null;
  /** Override for this farmer's harvest cycle in days; null means use the trader default. */
  harvest_interval_days: number | null;
  created_at: string;
};

export type FarmerLocation = {
  id: number;
  farmer_id: number;
  location_name: string;
  city: string | null;
};

export type Purchase = {
  id: number;
  trader_id: string;
  farmer_id: number;
  location_id: number | null;
  trade_date: string;
  coconut_color: CoconutColor;
  purchase_mode: PurchaseMode;
  processing_type: ProcessingType;
  net_weight_kg: number;
  wastage_percent: number;
  rate_per_kg: number;
  rate_per_piece: number;
  coconut_quantity: number;
  /** Pieces the dehusking team handled; null means same as coconut_quantity. */
  dehusking_pieces: number | null;
  /** Pieces the harvesting team handled; null means same as coconut_quantity. */
  harvesting_pieces: number | null;
  husk_removal_rate_per_1000: number;
  tree_collection_rate_per_1000: number;
  husk_removal_cost: number;
  tree_collection_cost: number;
  labor_cost_total: number;
  husk_price_per_piece: number;
  husk_price_total: number;
  /** Whether the trader is buying the husk from the farmer on this purchase (weight-based only). */
  buys_husk: boolean;
  husk_color: HuskColor | null;
  /** Husk pieces being bought; null means the dehusked count (dehusking_pieces, else coconut_quantity). */
  husk_pieces: number | null;
  /** A husk-only purchase (husk bought from a farmer, no coconut); reuses this table with coconut_quantity 0. */
  husk_only: boolean;
  /** "Weight + husk": bought with husk by weight; farmer paid in full, trader dehusks and keeps the husk. */
  husk_included: boolean;
  /** Trader-paid dehusking rate per 1,000 pieces (booked as an expense to the dehusking team, not deducted). */
  trader_dehusking_rate_per_1000: number;
  /** Trader-paid harvesting rate per 1,000 pieces (booked as an expense to the harvesting team, not deducted). */
  trader_harvesting_rate_per_1000: number;
  /** Team paid for dehusking when the trader bears it. */
  dehusking_team_id: number | null;
  /** Team paid for harvesting when the trader bears it. */
  harvesting_team_id: number | null;
  /** Expected sale (planning): rate/buyer the trader expects to sell the coconut and husk for. */
  expected_sale_rate_per_kg: number;
  expected_buyer_id: number | null;
  expected_husk_price_per_piece: number;
  expected_husk_buyer_id: number | null;
  average_weight_kg: number;
  average_price_per_piece: number;
  additional_credit_amount: number;
  additional_credit_reason: string | null;
  additional_debit_amount: number;
  additional_debit_reason: string | null;
  advance_amount: number;
  payment_status: PaymentStatus;
  notes: string | null;
  wastage_weight_kg: number;
  payable_weight_kg: number;
  total_amount: number;
  balance_amount: number;
  created_at: string;
};

export type TraderSettings = {
  trader_id: string;
  purchase_mode: PurchaseMode;
  husk_removal_rate_per_1000: number;
  tree_collection_rate_per_1000: number;
  husk_price_per_piece: number;
  husk_price_green_per_piece: number;
  husk_price_brown_per_piece: number;
  husk_loading_rate_per_1000: number;
  kudume_wastage_percent: number;
  /** Default harvest cycle in days, used for a farmer with no per-farmer override. */
  harvest_reminder_days: number;
};

export type Buyer = {
  id: number;
  trader_id: string;
  name: string;
  phone: string | null;
  business_name: string | null;
  city: string | null;
  buys_coconut: boolean;
  buys_husk: boolean;
  notes: string | null;
  active: boolean;
  created_at: string;
};

export type Employee = {
  id: number;
  trader_id: string;
  name: string;
  phone: string | null;
  role: EmployeeRole;
  daily_wage: number;
  active: boolean;
  notes: string | null;
};

/** An individual person inside a team (employees row). Wages stay recorded against the team. */
export type EmployeeMember = {
  id: number;
  trader_id: string;
  employee_id: number;
  name: string;
  phone: string | null;
  created_at: string;
};

export type Vehicle = {
  id: number;
  trader_id: string;
  vehicle_number: string;
  vehicle_type: VehicleType;
  ownership: Ownership;
  active: boolean;
  notes: string | null;
};

export type Sale = {
  id: number;
  trader_id: string;
  buyer_id: number;
  sale_kind: SaleKind;
  product: string;
  sale_date: string;
  coconut_color: SaleColor;
  processing_type: SaleProcessing;
  unit: SaleUnit;
  quantity: number;
  rate: number;
  coconut_quantity: number;
  gross_weight_kg: number | null;
  empty_weight_kg: number | null;
  transport_charge: number;
  deduction_amount: number;
  deduction_reason: string | null;
  other_charge_amount: number;
  other_charge_reason: string | null;
  advance_amount: number;
  vehicle_id: number | null;
  vehicle_number: string | null;
  /** Husk sale delivery: when true the trader delivers and loading/fuel/other are booked as husk expenses. */
  delivery_by_trader: boolean;
  husk_loading_rate_per_1000: number;
  husk_loading_employee_id: number | null;
  husk_fuel_cost: number;
  husk_other_expense: number;
  payment_status: PaymentStatus;
  notes: string | null;
  sale_amount: number;
  total_amount: number;
  balance_amount: number;
  created_at: string;
};

export type SaleItem = {
  id: number;
  trader_id: string;
  sale_id: number;
  purchase_id: number;
  quantity_pieces: number;
};

export type StockEntry = {
  id: number;
  trader_id: string;
  entry_date: string;
  processing_type: ProcessingType;
  net_weight_kg: number;
  wastage_percent: number;
  coconut_quantity: number;
  dehusking_rate_per_1000: number;
  /** Pieces the dehusking team actually dehusked; null means the loaded count (coconut_quantity). */
  dehusking_pieces: number | null;
  /** Dehusking team (employee) paid for this entry; null = not attributed to a team. */
  dehusking_team_id: number | null;
  dehusking_cost: number;
  sale_rate_per_kg: number;
  husk_rate_per_piece: number;
  /** Colour of the husk kept from this stock entry's per-nut coconut. */
  husk_color: HuskColor | null;
  /** Husk pieces kept; null means the loaded count (coconut_quantity). Not paid to the farmer. */
  husk_pieces: number | null;
  notes: string | null;
  wastage_weight_kg: number;
  payable_weight_kg: number;
  created_at: string;
};

export type StockEntryItem = {
  id: number;
  trader_id: string;
  stock_entry_id: number;
  purchase_id: number;
  quantity_pieces: number;
};

export type HuskSaleItem = {
  id: number;
  trader_id: string;
  sale_id: number;
  purchase_id: number;
  quantity_pieces: number;
  created_at: string;
};

export type StockWastage = {
  id: number;
  trader_id: string;
  purchase_id: number;
  sale_id: number | null;
  /** Set when the wastage happened at the Stock stage (nuts taken but not loaded); null for sale-stage. */
  stock_entry_id: number | null;
  wastage_date: string;
  quantity_pieces: number;
  reason: string | null;
};

export type WastageSale = {
  id: number;
  trader_id: string;
  sale_date: string;
  buyer_id: number | null;
  buyer_name: string | null;
  quantity_pieces: number;
  rate_per_piece: number;
  amount: number;
  notes: string | null;
  created_at: string;
};

export type WastageSaleItem = {
  id: number;
  trader_id: string;
  wastage_sale_id: number;
  purchase_id: number;
  quantity_pieces: number;
  created_at: string;
};

export type Expense = {
  id: number;
  trader_id: string;
  expense_date: string;
  category: ExpenseCategory;
  scope: ExpenseScope;
  amount: number;
  employee_id: number | null;
  vehicle_id: number | null;
  purchase_id: number | null;
  sale_id: number | null;
  stock_entry_id: number | null;
  harvesting_entry_id: number | null;
  description: string | null;
  /** Whether this wage/cost has actually been paid out to the team or vendor. */
  paid: boolean;
  /** How much of this cost has been handed over so far (for part-payments). Outstanding = paid ? 0 : amount - paid_amount. */
  paid_amount: number;
  paid_at: string | null;
  created_at: string;
};

/** Advance paid to a labor team (employee), recoverable by tallying against future wages. Not a profit expense. */
export type LaborAdvance = {
  id: number;
  trader_id: string;
  employee_id: number;
  amount: number;
  note: string | null;
  advance_date: string;
  /** How much of this advance has been tallied/recovered so far. Outstanding = amount - settled_amount. */
  settled_amount: number;
  created_at: string;
};

export type HarvestingTeam = {
  id: number;
  trader_id: string;
  name: string;
  active: boolean;
  notes: string | null;
  created_at: string;
};

export type HarvestingTeamMember = {
  id: number;
  trader_id: string;
  team_id: number;
  employee_id: number;
};

export type HarvestingEntry = {
  id: number;
  trader_id: string;
  harvest_date: string;
  team_id: number | null;
  head_employee_id: number | null;
  farmer_id: number | null;
  location_id: number | null;
  coconut_quantity: number;
  rate_per_1000: number;
  purchase_id: number | null;
  notes: string | null;
  total_cost: number;
  created_at: string;
};

export type CashEntry = {
  id: number;
  trader_id: string;
  entry_date: string;
  kind: CashKind;
  amount: number;
  method: CashMethod;
  farmer_id: number | null;
  buyer_id: number | null;
  purchase_id: number | null;
  sale_id: number | null;
  description: string | null;
  created_at: string;
};

export const coconutColors: Array<{ value: CoconutColor; label: string }> = [
  { value: "green", label: "Green coconut" },
  { value: "brown", label: "Brown coconut" },
  { value: "black", label: "Black coconut" }
];

export const saleColors: Array<{ value: SaleColor; label: string }> = [...coconutColors, { value: "mixed", label: "Mixed colours" }];

export const huskColors: Array<{ value: HuskColor; label: string }> = [
  { value: "green", label: "Green husk" },
  { value: "brown", label: "Brown husk" }
];

/** Husk colour that follows a coconut colour (black coconut keeps brown husk). */
export function huskColorForCoconut(color: CoconutColor): HuskColor {
  return color === "green" ? "green" : "brown";
}

export const processingTypes: Array<{ value: ProcessingType; label: string; description: string }> = [
  { value: "mottai", label: "Mottai coconut", description: "Fully shaved coconut" },
  { value: "kudume", label: "Kudume coconut", description: "A small layer of husk remains" }
];

export const saleProcessingTypes: Array<{ value: SaleProcessing; label: string }> = [
  { value: "mottai", label: "Mottai" },
  { value: "kudume", label: "Kudume" },
  { value: "mixed", label: "Mixed" }
];

export const employeeRoles: Array<{ value: EmployeeRole; label: string }> = [
  { value: "harvester", label: "Coconut harvester" },
  { value: "dehusker", label: "Dehusking worker" },
  { value: "loader", label: "Coconut loading worker" },
  { value: "husk_loader", label: "Husk loading worker" },
  { value: "driver", label: "Driver" },
  { value: "supervisor", label: "Supervisor" },
  { value: "other", label: "Other" }
];

export const vehicleTypes: Array<{ value: VehicleType; label: string }> = [
  { value: "lorry", label: "Lorry" },
  { value: "tempo", label: "Tempo" },
  { value: "tractor", label: "Tractor" },
  { value: "pickup", label: "Pickup" },
  { value: "other", label: "Other" }
];

export const expenseCategories: Array<{ value: ExpenseCategory; label: string; defaultScope: ExpenseScope; hint: string }> = [
  { value: "harvesting_labor", label: "Harvesting labor", defaultScope: "coconut", hint: "Wages for climbing and harvesting." },
  { value: "dehusking_labor", label: "Dehusking labor", defaultScope: "coconut", hint: "Wages for removing husk." },
  { value: "loading_labor", label: "Loading labor", defaultScope: "coconut", hint: "Wages for loading coconut or husk into vehicles." },
  { value: "transport", label: "Transport / freight", defaultScope: "coconut", hint: "Hired vehicle or freight charges." },
  { value: "diesel", label: "Fuel cost", defaultScope: "general", hint: "Fuel / diesel for vehicles." },
  { value: "vehicle_maintenance", label: "Vehicle maintenance", defaultScope: "general", hint: "Repairs, tyres, service." },
  { value: "food", label: "Food, tea and snacks", defaultScope: "general", hint: "Breakfast, tea and snacks for workers." },
  { value: "husk_handling", label: "Husk handling", defaultScope: "husk", hint: "Any cost spent only on husk." },
  { value: "other", label: "Other expense", defaultScope: "general", hint: "Anything else." }
];

export const expenseScopes: Array<{ value: ExpenseScope; label: string }> = [
  { value: "coconut", label: "Coconut business" },
  { value: "husk", label: "Husk business" },
  { value: "general", label: "General / shared" }
];

export const cashKinds: Array<{ value: CashKind; label: string; direction: "in" | "out"; hint: string }> = [
  { value: "opening_balance", label: "Opening cash", direction: "in", hint: "Cash you had in hand when you started tracking." },
  { value: "capital_in", label: "Capital added", direction: "in", hint: "Money you put into the business." },
  { value: "capital_out", label: "Capital withdrawn", direction: "out", hint: "Money you took out for personal use." },
  { value: "farmer_payment", label: "Payment to farmer", direction: "out", hint: "Settlement paid against a purchase." },
  { value: "buyer_receipt", label: "Receipt from buyer", direction: "in", hint: "Money received against a sale." },
  { value: "other_income", label: "Other income", direction: "in", hint: "Any other money received." },
  { value: "other_expense", label: "Other payment", direction: "out", hint: "Any other money paid that is not an expense record." }
];

export const cashMethods: Array<{ value: CashMethod; label: string }> = [
  { value: "cash", label: "Cash" },
  { value: "bank", label: "Bank transfer" },
  { value: "upi", label: "UPI" }
];
