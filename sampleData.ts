// ============================================================
// PRM: Physical Recovery Manager
// File: src/engine/sampleData.ts
//
// Realistic synthetic data for a mid-sized PT practice.
// This mirrors the sampleClaims / sampleDropOffs from Main.idr.
// Used for the app's initial demo state.
//
// Think of this as the "showroom model" — realistic enough to
// demonstrate every feature of the app.
//
// Maintainer : m26steph@uwaterloo.ca
// Idea Author: Anna Monastyrska
// ============================================================

import { InsuranceClaim, DropOffEvent, mkCents } from '../types';
import { buildSnapshot } from './revenue';

// ─────────────────────────────────────────────────────────────
// CURRENT QUARTER CLAIMS (Q2 2024)
// 18 claims across 18 visits — a realistic mid-quarter load.
// ─────────────────────────────────────────────────────────────

export const currentClaims: InsuranceClaim[] = [
  // ── Paid in full ─────────────────────────────────────────
  { claimId: 'CLM-2024-001', visitId: 'V-001', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-04-02' },

  { claimId: 'CLM-2024-002', visitId: 'V-002', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-04-05' },

  { claimId: 'CLM-2024-003', visitId: 'V-003', billedAmount: mkCents(22000),
    allowedAmount: mkCents(20000), paidAmount: mkCents(16000),
    patientCopay: mkCents(4000), status: 'Paid', dateSubmitted: '2024-04-07' },

  { claimId: 'CLM-2024-004', visitId: 'V-004', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-04-10' },

  { claimId: 'CLM-2024-005', visitId: 'V-005', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-04-12' },

  // ── Partially paid — insurer adjusted downward ────────────
  { claimId: 'CLM-2024-006', visitId: 'V-006', billedAmount: mkCents(22000),
    allowedAmount: mkCents(18000), paidAmount: mkCents(14400),
    patientCopay: mkCents(3600), status: 'PartiallyPaid',
    dateSubmitted: '2024-04-15', denialCode: 'CO-45' },
    // CO-45 = "Charge exceeds fee schedule/maximum allowable"

  { claimId: 'CLM-2024-007', visitId: 'V-007', billedAmount: mkCents(25000),
    allowedAmount: mkCents(20000), paidAmount: mkCents(16000),
    patientCopay: mkCents(4000), status: 'PartiallyPaid',
    dateSubmitted: '2024-04-18', denialCode: 'CO-45' },

  // ── Denied ───────────────────────────────────────────────
  { claimId: 'CLM-2024-008', visitId: 'V-008', billedAmount: mkCents(15000),
    allowedAmount: null, paidAmount: null,
    patientCopay: mkCents(1500), status: 'Denied',
    dateSubmitted: '2024-04-20', denialCode: 'CO-97' },
    // CO-97 = "Benefit for this service is included in the payment for another"

  { claimId: 'CLM-2024-009', visitId: 'V-009', billedAmount: mkCents(18000),
    allowedAmount: null, paidAmount: null,
    patientCopay: mkCents(1800), status: 'Denied',
    dateSubmitted: '2024-04-22', denialCode: 'PR-1' },
    // PR-1 = "Deductible amount"

  { claimId: 'CLM-2024-010', visitId: 'V-010', billedAmount: mkCents(18000),
    allowedAmount: null, paidAmount: null,
    patientCopay: mkCents(1800), status: 'Denied',
    dateSubmitted: '2024-05-01', denialCode: 'CO-167' },
    // CO-167 = "This (these) diagnosis(es) is (are) not covered, not medically necessary"

  // ── Appeal pending ────────────────────────────────────────
  { claimId: 'CLM-2024-011', visitId: 'V-011', billedAmount: mkCents(20000),
    allowedAmount: null, paidAmount: null,
    patientCopay: mkCents(2000), status: 'AppealPending',
    dateSubmitted: '2024-04-25', denialCode: 'CO-97' },

  // ── Written off ───────────────────────────────────────────
  { claimId: 'CLM-2024-012', visitId: 'V-012', billedAmount: mkCents(12000),
    allowedAmount: mkCents(10000), paidAmount: null,
    patientCopay: mkCents(500), status: 'WrittenOff',
    dateSubmitted: '2024-03-10' },

  // ── Still processing / submitted ─────────────────────────
  { claimId: 'CLM-2024-013', visitId: 'V-013', billedAmount: mkCents(18000),
    allowedAmount: null, paidAmount: null,
    patientCopay: mkCents(1800), status: 'Processing',
    dateSubmitted: '2024-05-20' },

  { claimId: 'CLM-2024-014', visitId: 'V-014', billedAmount: mkCents(18000),
    allowedAmount: null, paidAmount: null,
    patientCopay: mkCents(1800), status: 'Processing',
    dateSubmitted: '2024-05-22' },

  { claimId: 'CLM-2024-015', visitId: 'V-015', billedAmount: mkCents(22000),
    allowedAmount: null, paidAmount: null,
    patientCopay: mkCents(2200), status: 'Submitted',
    dateSubmitted: '2024-05-28' },

  // ── More paid (padding to realistic volume) ───────────────
  { claimId: 'CLM-2024-016', visitId: 'V-016', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-05-05' },

  { claimId: 'CLM-2024-017', visitId: 'V-017', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-05-08' },

  { claimId: 'CLM-2024-018', visitId: 'V-018', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-05-10' },
];

// ─────────────────────────────────────────────────────────────
// DROP-OFF EVENTS (Q2 2024)
// Six patients who left before completing treatment.
// Each has a name, reason, and visit counts.
// ─────────────────────────────────────────────────────────────

export const currentDropOffs: DropOffEvent[] = [
  { patientId: 'PAT-001', patientName: 'Marcus Webb',
    scheduledVisits: 12, completedVisits: 5,
    reason: 'Insurance', dropOffDate: '2024-04-20' },
    // Insurance ran out at session 5 — 7 sessions of phantom revenue

  { patientId: 'PAT-002', patientName: 'Sandra Okonkwo',
    scheduledVisits: 10, completedVisits: 3,
    reason: 'Financial', dropOffDate: '2024-04-28' },
    // Copay too high after session 3 — 7 sessions lost

  { patientId: 'PAT-003', patientName: 'James Carrington',
    scheduledVisits: 12, completedVisits: 9,
    reason: 'Recovered', dropOffDate: '2024-05-10' },
    // Clinical success — 3 sessions unneeded, good outcome

  { patientId: 'PAT-004', patientName: 'Priya Nair',
    scheduledVisits: 10, completedVisits: 2,
    reason: 'Unknown', dropOffDate: '2024-04-15' },
    // Worst case: 8 sessions abandoned, no reason given

  { patientId: 'PAT-005', patientName: 'Derek Fontaine',
    scheduledVisits: 8, completedVisits: 4,
    reason: 'Transportation', dropOffDate: '2024-05-01' },
    // Can't get to the clinic — 4 sessions lost

  { patientId: 'PAT-006', patientName: 'Yvonne Tremblay',
    scheduledVisits: 10, completedVisits: 6,
    reason: 'Dissatisfied', dropOffDate: '2024-05-18' },
    // Unhappy with care — 4 sessions lost AND a patient satisfaction problem
];

// ─────────────────────────────────────────────────────────────
// PREVIOUS QUARTER CLAIMS (Q1 2024) — for trend comparison
// Slightly worse metrics to show improvement over time.
// ─────────────────────────────────────────────────────────────

export const prevClaims: InsuranceClaim[] = [
  { claimId: 'CLM-2024-Q1-001', visitId: 'V-Q1-001', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-01-05' },

  { claimId: 'CLM-2024-Q1-002', visitId: 'V-Q1-002', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-01-08' },

  { claimId: 'CLM-2024-Q1-003', visitId: 'V-Q1-003', billedAmount: mkCents(15000),
    allowedAmount: null, paidAmount: null,
    patientCopay: mkCents(1500), status: 'Denied', dateSubmitted: '2024-01-12' },

  { claimId: 'CLM-2024-Q1-004', visitId: 'V-Q1-004', billedAmount: mkCents(18000),
    allowedAmount: null, paidAmount: null,
    patientCopay: mkCents(1800), status: 'Denied', dateSubmitted: '2024-01-15' },

  { claimId: 'CLM-2024-Q1-005', visitId: 'V-Q1-005', billedAmount: mkCents(18000),
    allowedAmount: null, paidAmount: null,
    patientCopay: mkCents(1800), status: 'Denied', dateSubmitted: '2024-01-18' },

  { claimId: 'CLM-2024-Q1-006', visitId: 'V-Q1-006', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-01-20' },

  { claimId: 'CLM-2024-Q1-007', visitId: 'V-Q1-007', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(12800),
    patientCopay: mkCents(3200), status: 'PartiallyPaid', dateSubmitted: '2024-02-01' },

  { claimId: 'CLM-2024-Q1-008', visitId: 'V-Q1-008', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-02-05' },

  { claimId: 'CLM-2024-Q1-009', visitId: 'V-Q1-009', billedAmount: mkCents(12000),
    allowedAmount: mkCents(10000), paidAmount: null,
    patientCopay: mkCents(500), status: 'WrittenOff', dateSubmitted: '2024-01-25' },

  { claimId: 'CLM-2024-Q1-010', visitId: 'V-Q1-010', billedAmount: mkCents(18000),
    allowedAmount: mkCents(16000), paidAmount: mkCents(14400),
    patientCopay: mkCents(1600), status: 'Paid', dateSubmitted: '2024-02-10' },
];

export const prevDropOffs: DropOffEvent[] = [
  { patientId: 'PAT-Q1-001', patientName: 'Brian Hollis',
    scheduledVisits: 12, completedVisits: 4, reason: 'Insurance', dropOffDate: '2024-01-28' },
  { patientId: 'PAT-Q1-002', patientName: 'Cynthia Marsh',
    scheduledVisits: 10, completedVisits: 3, reason: 'Financial', dropOffDate: '2024-02-14' },
  { patientId: 'PAT-Q1-003', patientName: 'Theodore Kim',
    scheduledVisits: 8, completedVisits: 2, reason: 'Unknown', dropOffDate: '2024-02-20' },
  { patientId: 'PAT-Q1-004', patientName: 'Fatima Al-Hassan',
    scheduledVisits: 10, completedVisits: 7, reason: 'Recovered', dropOffDate: '2024-03-05' },
  { patientId: 'PAT-Q1-005', patientName: 'George Petrov',
    scheduledVisits: 12, completedVisits: 3, reason: 'Dissatisfied', dropOffDate: '2024-03-12' },
];

// Average revenue per visit for this practice.
export const RATE_PER_VISIT = mkCents(18000); // $180.00 per session

// Pre-built snapshots for the current and previous periods.
export const currentSnapshot = buildSnapshot(
  'Q2 2024',
  currentClaims,
  currentDropOffs,
  32,             // 32 patients currently in active treatment
  6,              // 6 patients dropped out this quarter
  RATE_PER_VISIT
);

export const prevSnapshot = buildSnapshot(
  'Q1 2024',
  prevClaims,
  prevDropOffs,
  28,             // Q1 had fewer active patients (practice was growing)
  5,              // 5 drop-offs in Q1
  RATE_PER_VISIT
);
