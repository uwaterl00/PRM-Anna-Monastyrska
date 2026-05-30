// ============================================================
// PRM: Physical Recovery Manager
// File: src/engine/revenue.ts
//
// TypeScript implementation of Revenue.idr.
// Every function here mirrors its Idris counterpart.
// The Idris version has mathematical proofs; this version
// runs fast in JavaScript on the phone.
//
// Analogy: Idris is the structural engineer's proof that
// the bridge can hold the load. This file is the steel.
//
// Maintainer : m26steph@uwaterloo.ca
// Idea Author: Anna Monastyrska
// ============================================================

import {
  Cents, InsuranceClaim, DropOffEvent, RevenueSnapshot,
  DorsusScore, DorsusAlert, PracticeHealth,
  mkCents, addCents, subCents, mulCents,
  claimNetCollected, collectionRatePct, retentionRatePct,
  PeriodDelta,
} from '../types';

// ─────────────────────────────────────────────────────────────
// 1. CLAIM AGGREGATION
//    Sum up financial totals across a list of claims.
//    Like a cashier tallying receipts at end of day.
// ─────────────────────────────────────────────────────────────

// Sum all billed amounts. Every dollar we asked insurers for.
export const totalBilledFromClaims = (claims: InsuranceClaim[]): Cents =>
  claims.reduce(                                    // walk every claim
    (acc, c) => addCents(acc, c.billedAmount),      // accumulate: add each billed amount
    mkCents(0)                                       // start at zero — empty wallet
  );

// Sum all collected amounts (insurer paid + copay per claim).
export const totalCollectedFromClaims = (claims: InsuranceClaim[]): Cents =>
  claims.reduce(
    (acc, c) => addCents(acc, claimNetCollected(c)), // collect each claim's net
    mkCents(0)
  );

// Count denied claims. Each denial is a hole in the revenue pipe.
export const countDenied = (claims: InsuranceClaim[]): number =>
  claims.filter(c => c.status === 'Denied').length; // filter then count

// Denial rate as integer percentage.
// 3 denials out of 10 claims = 30% denial rate.
export const denialRatePct = (claims: InsuranceClaim[]): number => {
  if (claims.length === 0) return 0;                          // empty list: no denials
  return Math.floor((countDenied(claims) * 100) / claims.length); // integer division
};

// Filter claims by status. Like sorting mail by color.
export const claimsByStatus = (
  status: InsuranceClaim['status'],
  claims: InsuranceClaim[]
): InsuranceClaim[] =>
  claims.filter(c => c.status === status);

// Written-off amount: billed minus collected, for written-off claims.
// This is money the practice decided to stop pursuing.
export const totalWrittenOffAmount = (claims: InsuranceClaim[]): Cents =>
  claimsByStatus('WrittenOff', claims).reduce((acc, c) => {
    const gap = subCents(c.billedAmount, claimNetCollected(c)); // billed - collected
    return addCents(acc, gap);                                   // accumulate the gaps
  }, mkCents(0));

// ─────────────────────────────────────────────────────────────
// 2. DROP-OFF REVENUE IMPACT
//    Calculate how much money evaporated because patients
//    stopped coming before completing their treatment plan.
//
//    Analogy: a 10-episode Netflix series where the viewer
//    stops after episode 4. Episodes 5–10 are "phantom content"
//    — they exist but weren't consumed. For PT: phantom revenue.
// ─────────────────────────────────────────────────────────────

// Revenue lost for one drop-off event.
// Formula: (scheduled - completed) × ratePerVisit
export const dropOffRevenueLost = (ev: DropOffEvent, ratePerVisit: Cents): Cents => {
  const missedVisits = Math.max(0, ev.scheduledVisits - ev.completedVisits); // can't be negative
  return mulCents(ratePerVisit, missedVisits, 1); // multiply: ×missedVisits ÷1
};

// Sum drop-off revenue loss across all events this period.
// This is the "phantom revenue" figure shown in DORSUS.
export const totalDropOffLoss = (
  events: DropOffEvent[],
  ratePerVisit: Cents
): Cents =>
  events.reduce(
    (acc, ev) => addCents(acc, dropOffRevenueLost(ev, ratePerVisit)),
    mkCents(0)
  );

// ─────────────────────────────────────────────────────────────
// 3. BUILD REVENUE SNAPSHOT
//    Synthesize a full snapshot from raw claim + drop-off data.
//    Like a compiler turning source code into a binary report.
// ─────────────────────────────────────────────────────────────

export const buildSnapshot = (
  label:          string,
  claims:         InsuranceClaim[],
  dropOffs:       DropOffEvent[],
  active:         number,
  dropped:        number,
  ratePerVisit:   Cents
): RevenueSnapshot => ({
  periodLabel:        label,
  totalBilled:        totalBilledFromClaims(claims),         // step 1: sum all billed
  totalCollected:     totalCollectedFromClaims(claims),       // step 2: sum all collected
  totalWrittenOff:    totalWrittenOffAmount(claims),          // step 3: sum write-offs
  dropOffRevenueLost: totalDropOffLoss(dropOffs, ratePerVisit), // step 4: phantom revenue
  activePatients:     active,
  droppedPatients:    dropped,
});

// ─────────────────────────────────────────────────────────────
// 4. DORSUS SCORE ENGINE
//    The central computation of the DORSUS widget.
//    Mirrors DORSUS.idr computeDorsus exactly.
// ─────────────────────────────────────────────────────────────

// Clamp a number to [0, 100]. The volume knob that can't break.
const clampPct = (n: number): number => Math.min(100, Math.max(0, Math.floor(n)));

// Classify health from the three key rates.
// This is a triage decision tree.
const classifyHealth = (col: number, ret: number, den: number): PracticeHealth => {
  if (col < 45 || den > 30) return 'Critical';  // emergency: stop and act now
  if (col < 60 || ret < 55 || den > 20) return 'AtRisk'; // warning: several bad signals
  if (col < 75 || ret < 70 || den > 10) return 'Fair';   // manageable, needs work
  if (col < 90 || ret < 85 || den > 5)  return 'Good';   // solid, minor gaps
  return 'Excellent';                                      // firing on all cylinders
};

// Compute the full DORSUS score from a snapshot + claim list.
// This is THE function the DORSUS widget calls.
export const computeDorsus = (
  snap:   RevenueSnapshot,
  claims: InsuranceClaim[]
): DorsusScore => {
  // Step 1: extract the three vital signs (all clamped to 0–100).
  const col = clampPct(collectionRatePct(snap));  // collection rate: are we getting paid?
  const ret = clampPct(retentionRatePct(snap));   // retention rate: are patients staying?
  const den = clampPct(denialRatePct(claims));    // denial rate: are claims accepted?

  // Step 2: compute weighted score components.
  // Collection is weighted most (×5) — it is the "blood pressure" of the practice.
  const colScore = col * 5;               // max 500 pts: "getting paid" signal
  const retScore = ret * 3;               // max 300 pts: "patients staying" signal
  const denScore = (100 - den) * 2;       // max 200 pts: inverted — less denial = more pts

  // Step 3: total (0–1000). Mathematically bounded by Idris proof.
  const rawScore = colScore + retScore + denScore;

  // Step 4: classify health.
  const health = classifyHealth(col, ret, den);

  // Step 5: attach drop-off loss from snapshot.
  return {
    rawScore,
    collectionRate: col,
    retentionRate:  ret,
    denialRate:     den,
    dropOffLoss:    snap.dropOffRevenueLost,
    health,
  };
};

// ─────────────────────────────────────────────────────────────
// 5. ALERT GENERATION
//    Generate actionable alerts from a DORSUS score.
//    Like a car's warning light system: each light is specific,
//    tells you what's wrong, and tells you what to do about it.
// ─────────────────────────────────────────────────────────────

export const generateAlerts = (score: DorsusScore): DorsusAlert[] => {
  const alerts: DorsusAlert[] = [];

  // ── Collection rate alerts ──────────────────────────────────
  if (score.collectionRate < 45) {
    alerts.push({
      severity: 'CRITICAL',
      icon: '🚨',
      title: 'Revenue Collapse Detected',
      detail: `Collection rate is ${score.collectionRate}%. You are collecting less than half of what you bill. This practice is hemorrhaging revenue.`,
      action: 'Audit top 20 unpaid claims immediately. Engage a billing specialist within 48 hours.',
    });
  } else if (score.collectionRate < 70) {
    alerts.push({
      severity: 'WARNING',
      icon: '⚠️',
      title: 'Low Collection Rate',
      detail: `Collection rate is ${score.collectionRate}%. Industry benchmark is 80–90%.`,
      action: 'Review payer contract rates. Check for systematic denial patterns by payer.',
    });
  }

  // ── Retention / drop-off alerts ─────────────────────────────
  if (score.retentionRate < 55) {
    alerts.push({
      severity: 'CRITICAL',
      icon: '🚨',
      title: 'Severe Patient Drop-Off',
      detail: `Only ${score.retentionRate}% of patients are completing their treatment plans. Phantom revenue loss is significant.`,
      action: 'Conduct exit interviews this week. Identify top 3 drop-off reasons. Review financial hardship options.',
    });
  } else if (score.retentionRate < 70) {
    alerts.push({
      severity: 'WARNING',
      icon: '⚠️',
      title: 'Patient Retention Below Target',
      detail: `Retention rate is ${score.retentionRate}%. Target is ≥ 85%.`,
      action: 'Implement automated appointment reminders. Survey patients after session 3.',
    });
  }

  // ── Denial rate alerts ──────────────────────────────────────
  if (score.denialRate > 20) {
    alerts.push({
      severity: 'CRITICAL',
      icon: '🚨',
      title: 'Claim Denial Crisis',
      detail: `Denial rate is ${score.denialRate}%. One in five claims is being rejected. This is a billing system failure.`,
      action: 'Identify top denial reason codes immediately. Retrain front desk on eligibility verification.',
    });
  } else if (score.denialRate > 8) {
    alerts.push({
      severity: 'WARNING',
      icon: '⚠️',
      title: 'Elevated Claim Denials',
      detail: `Denial rate is ${score.denialRate}%. Industry best-practice target is < 5%.`,
      action: 'Review top 5 denial codes. Schedule a payer audit for next quarter.',
    });
  }

  // ── Drop-off revenue loss alert ─────────────────────────────
  if (score.dropOffLoss.value > 500000) { // > $5,000 in drop-off losses this period
    alerts.push({
      severity: 'WARNING',
      icon: '💸',
      title: 'Significant Drop-Off Revenue Loss',
      detail: `$${(score.dropOffLoss.value / 100).toFixed(2)} in phantom revenue lost to early patient departures.`,
      action: 'Analyse which insurance types correlate with drop-offs. Consider a financial counsellor role.',
    });
  }

  // ── Positive signal ─────────────────────────────────────────
  if (alerts.length === 0) {
    alerts.push({
      severity: 'INFO',
      icon: '✅',
      title: 'Practice Operating Within Healthy Parameters',
      detail: `DORSUS score is ${score.rawScore}/1000. All key metrics are within target ranges.`,
      action: 'Continue monitoring monthly. Schedule a quarterly billing audit to maintain performance.',
    });
  }

  return alerts; // return all alerts, ordered by severity of detection
};

// ─────────────────────────────────────────────────────────────
// 6. PERIOD-OVER-PERIOD DELTA
//    Compare two periods and produce signed deltas.
//    Positive = improving; negative = regressing.
//    Like comparing two quarterly reports side by side.
// ─────────────────────────────────────────────────────────────

export const computePeriodDelta = (
  prev:       RevenueSnapshot,
  curr:       RevenueSnapshot,
  prevClaims: InsuranceClaim[],
  currClaims: InsuranceClaim[],
): PeriodDelta => {
  const prevScore = computeDorsus(prev, prevClaims); // compute score for previous period
  const currScore = computeDorsus(curr, currClaims); // compute score for current period

  return {
    collectionDelta: currScore.collectionRate - prevScore.collectionRate, // +/- % points
    retentionDelta:  currScore.retentionRate  - prevScore.retentionRate,  // +/- % points
    denialDelta:     currScore.denialRate     - prevScore.denialRate,     // negative = better
    scoreDelta:      currScore.rawScore       - prevScore.rawScore,       // overall trend
  };
};
