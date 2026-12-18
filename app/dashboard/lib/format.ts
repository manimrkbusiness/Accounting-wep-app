export const today = () => new Date().toISOString().slice(0, 10);

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value || 0);
}

export function formatNumber(value: number, digits = 3) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: digits }).format(value || 0);
}

export function formatDate(value: string) {
  if (!value) return "-";
  // Accept both a date-only string ("2026-11-23") and a full ISO timestamp ("2026-11-23T18:30:00Z").
  const date = value.includes("T") ? new Date(value) : new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatPurchaseId(id: number) {
  return `PUR-${String(id).padStart(6, "0")}`;
}

export function formatSaleId(id: number) {
  return `SAL-${String(id).padStart(6, "0")}`;
}

export function formatStockId(id: number) {
  return `STK-${String(id).padStart(6, "0")}`;
}

export function pdfMoney(value: number) {
  return formatCurrency(value).replace("₹", "INR ");
}

export function getIndianPhoneValue(value: string) {
  const digits = value.replace(/\D/g, "");
  return (digits.length > 10 && digits.startsWith("91") ? digits.slice(2) : digits).slice(0, 10);
}

export function getStoredIndianPhone(value: string) {
  const digits = getIndianPhoneValue(value);
  return digits ? `+91${digits}` : null;
}

export function isValidIndianPhone(value: string) {
  return /^[6-9]\d{9}$/.test(getIndianPhoneValue(value));
}

export function daysBetween(from: string, to: string) {
  const start = new Date(`${from}T00:00:00`).getTime();
  const end = new Date(`${to}T00:00:00`).getTime();
  return Math.max(0, Math.round((end - start) / 86400000));
}

export function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function startOfMonth(value: string) {
  return `${value.slice(0, 7)}-01`;
}

export function toNumber(value: string | number | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Clean what a user types into a money field down to a plain numeric string: digits, one decimal
 * point and at most two decimals. Keeps a trailing "." so they can keep typing. Store this value in
 * state and pass it to toNumber() / the database — it has no commas.
 */
export function parseAmountInput(raw: string) {
  let s = (raw ?? "").replace(/[^\d.]/g, "");
  const dot = s.indexOf(".");
  if (dot !== -1) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "").slice(0, 2);
  return s;
}

/**
 * Turn the clean numeric string from parseAmountInput() into an Indian-grouped display value
 * (e.g. "90000" -> "90,000", "121147.5" -> "1,21,147.5") for showing inside the input.
 */
export function formatAmountInput(clean: string) {
  if (!clean) return "";
  const [intPart, decPart] = clean.split(".");
  const intNum = (intPart || "").replace(/^0+(?=\d)/, "") || "0";
  const groupedInt = new Intl.NumberFormat("en-IN").format(Number(intNum));
  return clean.includes(".") ? `${groupedInt}.${decPart ?? ""}` : groupedInt;
}
