"use client";

import { LedgerView } from "../transactions/page";

// The "Net profit" card and the dashboard's ledger button open this: the complete money ledger —
// every rupee in and out behind the profit number, not just sales. Opens on All time to match the card.
export default function LedgerPage() {
  return (
    <LedgerView
      initialPreset="all"
      heading="Complete transaction ledger"
      intro="Every rupee in and out — farmer purchases & advances, coconut and husk sales, buyer receipts, labour wages, team advances and cash entries — that together make up your net profit."
    />
  );
}
