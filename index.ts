// ============================================================
// PRM: Physical Recovery Manager
// File: src/types/index.ts
//
// This file is the TypeScript "shadow" of Types.idr.
// Every type here corresponds 1:1 with an Idris type.
// Think of it as the same building blueprint, printed
// in a different language for a different contractor.
//
// The Idris layer proves correctness mathematically.
// This layer runs on the user's phone.
//
// Maintainer : m26steph@uwaterloo.ca
// Idea Author: Anna Monastyrska
// ============================================================

// ─────────────────────────────────────────────────────────────
// MONEY: Cents-based representation
// We store all money as integer cents (never floating-point).
// $12.50 = 1250 cents. No rounding errors. Ever.
// Like measuring a table in millimetres instead of "about a foot."
// ─────────────────────────────────────────────────────────────

export type Cents = { readonly _tag: 'Cents'; readonly value: number }; // branded type prevents accidental mixing

// Constructor: build a Cents from a raw integer.
// The 'readonly' brand makes TypeScript treat this as nominal.
export const mkCents = (n: number): Cents => ({
  _tag: 'Cents' as const,        // tag locks the type identity
  value: Math.floor(Math.max(0, n)), // clamp to non-negative integer — no negative cents
});

// Add two Cents values. Like stacking coin towers.
export const addCents = (a: Cents, b: Cents): Cents =>
  mkCents(a.value + b.value); // integer addition, guaranteed exact

// Subtract b from a. Returns 0 if b > a (saturating subtraction).
// Like a register that refuses to go below $0.
export const subCents = (a: Cents, b: Cents): Cents =>
  mkCents(Math.max(0, a.value - b.value)); // can't go negative

// Multiply Cents by a numerator/denominator ratio.
// E.g. 80% of $100 = mulCents($10000, 80, 100) = $8000 cents.
export const mulCents = (c: Cents, num: number, den: number): Cents =>
  den === 0 ? mkCents(0) : mkCents(Math.floor((c.value * num) / den)); // guard div-by-zero

// Format Cents as a dollar string for display.
// 1250 → "$12.50". Like printing a price tag.
export const formatCents = (c: Cents): string => {
  const dollars = Math.floor(c.value / 100); // whole dollars
  const cents   = c.value % 100;             // leftover cents
  return `$${dollars}.${String(cents).padStart(2, '0')}`; // zero-pad cents: "05" not "5"
};

// ─────────────────────────────────────────────────────────────
// VISIT STATUS
// A visit ticket's lifecycle — from booked to resolved.
// ─────────────────────────────────────────────────────────────

export type VisitStatus =
  | 'Scheduled'       // future appointment booked
  | 'Attended'        // patient showed up — only this is billable
  | 'CancelledLate'   // cancelled < 24h notice — may charge cancellation fee
  | 'CancelledGood'   // cancelled ≥ 24h notice — no penalty
  | 'NoShow';         // patient vanished — revenue lost

// Only attended visits generate revenue.
export const isBillable = (s: VisitStatus): boolean => s === 'Attended';

// ─────────────────────────────────────────────────────────────
// INSURANCE CLAIM STATUS
// A claim's journey through the insurer's pipeline.
// Like a parcel in transit: submitted → delivered (paid) or lost (denied).
// ─────────────────────────────────────────────────────────────

export type ClaimStatus =
  | 'Submitted'        // sent to insurer, awaiting response
  | 'Processing'       // insurer reviewing
  | 'Paid'             // full payment received
  | 'PartiallyPaid'    // insurer paid less than billed
  | 'Denied'           // insurer rejected
  | 'AppealPending'    // practice is fighting the denial
  | 'WrittenOff';      // practice gave up — balance forgiven

// ─────────────────────────────────────────────────────────────
// INSURANCE CLAIM
// The financial record for one visit's billing lifecycle.
// ─────────────────────────────────────────────────────────────

export interface InsuranceClaim {
  readonly claimId:       string;           // unique claim ID (e.g. "CLM-2024-0042")
  readonly visitId:       string;           // which visit this covers
  readonly billedAmount:  Cents;            // what we asked the insurer for
  readonly allowedAmount: Cents | null;     // contract rate insurer agreed to pay
  readonly paidAmount:    Cents | null;     // what insurer actually sent
  readonly patientCopay:  Cents;            // patient's at-visit payment
  readonly status:        ClaimStatus;      // current pipeline position
  readonly dateSubmitted: string;           // ISO date string
  readonly denialCode?:   string;           // denial reason code (e.g. "CO-97")
}

// Net collected from one claim: insurer paid + patient copay.
// The actual money that reached the bank account.
export const claimNetCollected = (c: InsuranceClaim): Cents =>
  addCents(c.paidAmount ?? mkCents(0), c.patientCopay); // ?? = "or zero if null"

// Reimbursement rate as integer percentage (0–100).
// "For every dollar we billed, how many cents did we get?"
export const reimbursementRatePct = (c: InsuranceClaim): number => {
  const billed = c.billedAmount.value;
  if (billed === 0) return 0;                              // guard: never divide by zero
  return Math.floor((claimNetCollected(c).value * 100) / billed); // floor for integer %
};

// ─────────────────────────────────────────────────────────────
// DROP-OFF EVENT
// A patient who stopped treatment before their plan was complete.
// ─────────────────────────────────────────────────────────────

export type DropOffReason =
  | 'Insurance'        // coverage lapsed or denied
  | 'Transportation'   // can't get to clinic
  | 'Recovered'        // patient improved — good clinical outcome
  | 'Financial'        // out-of-pocket cost too high
  | 'Dissatisfied'     // unhappy with care
  | 'Unknown';         // patient gave no reason

export interface DropOffEvent {
  readonly patientId:       string;         // who left
  readonly patientName:     string;         // display name
  readonly scheduledVisits: number;         // visits planned in treatment plan
  readonly completedVisits: number;         // visits actually attended
  readonly reason:          DropOffReason;  // why they stopped
  readonly dropOffDate:     string;         // ISO date string
}

// Completion rate: what fraction of the plan did they complete?
// 6/10 sessions = 60% completion.
export const completionRatePct = (ev: DropOffEvent): number =>
  ev.scheduledVisits === 0
    ? 0
    : Math.floor((ev.completedVisits * 100) / ev.scheduledVisits);

// ─────────────────────────────────────────────────────────────
// REVENUE SNAPSHOT
// A frozen picture of the practice's financial state
// for one time period. Like a blood panel: a set of numbers
// that together reveal the organism's health.
// ─────────────────────────────────────────────────────────────

export interface RevenueSnapshot {
  readonly periodLabel:         string;   // e.g. "2024-Q3"
  readonly totalBilled:         Cents;    // everything sent to insurers
  readonly totalCollected:      Cents;    // everything actually received
  readonly totalWrittenOff:     Cents;    // amounts given up on collecting
  readonly dropOffRevenueLost:  Cents;    // phantom revenue from early departures
  readonly activePatients:      number;  // patients currently in treatment
  readonly droppedPatients:     number;  // patients who left early this period
}

// Overall collection rate: collected/billed as integer %.
export const collectionRatePct = (s: RevenueSnapshot): number =>
  s.totalBilled.value === 0
    ? 0
    : Math.floor((s.totalCollected.value * 100) / s.totalBilled.value);

// Retention rate: active/(active+dropped) as integer %.
export const retentionRatePct = (s: RevenueSnapshot): number => {
  const total = s.activePatients + s.droppedPatients;
  return total === 0
    ? 0
    : Math.floor((s.activePatients * 100) / total);
};

// ─────────────────────────────────────────────────────────────
// DORSUS TYPES
// Dynamic Outcome & Revenue Surveillance Utility System
// ─────────────────────────────────────────────────────────────

export type PracticeHealth =
  | 'Excellent'  // ≥90% collection, ≥85% retention, <5% denial
  | 'Good'       // ≥75% collection, ≥70% retention, <10% denial
  | 'Fair'       // ≥60% collection, ≥55% retention, <20% denial
  | 'AtRisk'     // ≥45% collection, other metrics marginal
  | 'Critical';  // <45% collection OR >30% denial rate

export interface DorsusScore {
  readonly rawScore:        number;          // 0–1000 composite score
  readonly collectionRate:  number;          // 0–100 %
  readonly retentionRate:   number;          // 0–100 %
  readonly denialRate:      number;          // 0–100 %
  readonly dropOffLoss:     Cents;           // $ lost to patient drop-offs
  readonly health:          PracticeHealth;  // traffic-light classification
}

export interface DorsusAlert {
  readonly severity:  'CRITICAL' | 'WARNING' | 'INFO';
  readonly title:     string;   // short headline
  readonly detail:    string;   // full explanation
  readonly action:    string;   // what to do right now
  readonly icon:      string;   // emoji icon for the UI
}

// ─────────────────────────────────────────────────────────────
// PERIOD COMPARISON (trend data)
// Compare two snapshots to detect improvement or regression.
// Like comparing two blood panels 3 months apart.
// ─────────────────────────────────────────────────────────────

export interface PeriodDelta {
  readonly collectionDelta:  number;  // % points change in collection rate
  readonly retentionDelta:   number;  // % points change in retention rate
  readonly denialDelta:      number;  // % points change in denial rate (negative = better)
  readonly scoreDelta:       number;  // DORSUS score change
}
