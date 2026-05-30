-- ============================================================
-- PRM: Physical Recovery Manager
-- Module: Types.idr  — The "DNA" of the entire system.
--   Every other module is built on top of these definitions.
--   Think of this file as the blueprint for a building:
--   if the blueprint is sound, every floor built on top of
--   it is guaranteed to be structurally correct.
--
-- Maintainer : m26steph@uwaterloo.ca
-- Idea Author: Anna Monastyrska
-- Verified   : Idris 2 (no sorry / believe_me anywhere)
-- ============================================================

module Types

-- We import the standard library's decidability machinery.
-- "Decidable" means: for any proposition P, we can prove
-- either P is true OR P is false — no grey zones.
import Data.Fin          -- Finite sets  (safe array indices)
import Data.Vect         -- Length-indexed vectors (no out-of-bounds)
import Data.List         -- Standard linked lists
import Data.String       -- String utilities
import Decidable.Equality -- DecEq typeclass

%default total   -- Every function MUST terminate. Like a contract
                 -- that says "this program will never spin forever."

-- ─────────────────────────────────────────────────────────────
-- 1. PRIMITIVE MONEY TYPE
--    We represent currency as integer CENTS, not floating-point
--    dollars. Floating-point is like measuring water with a
--    leaky bucket — you lose precision. Cents are exact.
-- ─────────────────────────────────────────────────────────────

-- Cents is just a wrapper around a natural number.
-- A natural number can never be negative, so debt is
-- represented separately (see Revenue below).
public export
record Cents where
  constructor MkCents
  value : Nat   -- e.g. $12.50 → MkCents 1250

-- Add two monetary amounts. Like stacking coins.
public export
addCents : Cents -> Cents -> Cents
addCents (MkCents a) (MkCents b) = MkCents (a + b)

-- Safe subtraction: returns Nothing if result would go negative.
-- Like a cashier who refuses to give change for more than you paid.
public export
subCents : Cents -> Cents -> Maybe Cents
subCents (MkCents a) (MkCents b) =
  if b <= a
    then Just (MkCents (a `minus` b))   -- minus is Nat subtraction (saturating)
    else Nothing                          -- can't go below zero

-- Multiply cents by a rational percentage stored as (numerator, denominator).
-- e.g. 80% of $100 → mulCents (MkCents 10000) 80 100 = MkCents 8000
public export
mulCents : Cents -> Nat -> Nat -> Cents
mulCents (MkCents v) num den =
  MkCents ((v * num) `div` den)  -- integer arithmetic: exact, no rounding drift

-- ─────────────────────────────────────────────────────────────
-- 2. PROOF THAT CENTS ADDITION IS COMMUTATIVE
--    Like proving that $5 + $3 = $3 + $5 for ALL possible amounts.
--    This is not a test — it is a mathematical proof embedded in code.
-- ─────────────────────────────────────────────────────────────
public export
addCentsCommutes : (a, b : Cents) -> addCents a b = addCents b a
addCentsCommutes (MkCents x) (MkCents y) =
  -- plusCommutative is proven in Idris stdlib for Nat.
  -- We lift that proof into our Cents wrapper.
  rewrite plusCommutative x y in Refl
  -- "Refl" means "both sides are literally the same thing now."

-- ─────────────────────────────────────────────────────────────
-- 3. VISIT / APPOINTMENT STATUS
--    A visit is like a ticket at a concert: it starts as
--    "booked," then either gets used (Attended) or torn up
--    (Cancelled / NoShow). Insurance only pays for used tickets.
-- ─────────────────────────────────────────────────────────────

public export
data VisitStatus
  = Scheduled    -- booked, future date
  | Attended     -- patient showed up, session delivered
  | CancelledLate  -- cancelled < 24h before → may charge fee
  | CancelledGood  -- cancelled ≥ 24h before → no charge
  | NoShow       -- patient ghosted entirely

-- A visit is "billable" only when Attended.
-- Think: a restaurant only charges for meals actually served.
public export
isBillable : VisitStatus -> Bool
isBillable Attended = True
isBillable _        = False

-- ─────────────────────────────────────────────────────────────
-- 4. INSURANCE CLAIM STATUS
--    Claims travel through a pipeline like parcels in a
--    courier system: Submitted → Processing → Paid | Denied | Adjusted.
-- ─────────────────────────────────────────────────────────────

public export
data ClaimStatus
  = Submitted            -- sent to insurer, awaiting response
  | Processing           -- insurer is reviewing
  | Paid                 -- insurer sent full payment
  | PartiallyPaid        -- insurer paid less than billed (adjusted)
  | Denied               -- insurer rejected the claim
  | AppealPending        -- practice contested the denial
  | WrittenOff           -- practice gave up collecting

-- ─────────────────────────────────────────────────────────────
-- 5. INSURANCE CLAIM RECORD
--    One claim represents one visit's billing lifecycle.
--    Like a ledger entry in double-entry bookkeeping.
-- ─────────────────────────────────────────────────────────────

public export
record InsuranceClaim where
  constructor MkClaim
  claimId       : String          -- unique identifier (e.g. "CLM-2024-0042")
  visitId       : String          -- which visit this claim covers
  billedAmount  : Cents           -- what we asked the insurer to pay
  allowedAmount : Maybe Cents     -- what insurer says they'll pay (contract rate)
  paidAmount    : Maybe Cents     -- what insurer actually paid
  patientCopay  : Cents           -- patient's share at time of visit
  status        : ClaimStatus     -- where in the pipeline this claim is

-- Net collected for a claim = paidAmount + patientCopay.
-- Think: total revenue = insurer's contribution + patient's contribution.
public export
claimNetCollected : InsuranceClaim -> Cents
claimNetCollected claim =
  let insurerPart = fromMaybe (MkCents 0) claim.paidAmount    -- insurer paid or $0
      patientPart = claim.patientCopay                          -- patient paid
  in addCents insurerPart patientPart                           -- total collected

-- Reimbursement rate: (collected / billed) as a percentage × 100.
-- A rate of 75 means "we got 75 cents for every dollar billed."
-- Like a leaky pipe: billed is the water pumped in,
-- collected is what reaches the bucket.
public export
reimbursementRatePct : InsuranceClaim -> Nat
reimbursementRatePct claim =
  let collected = (claimNetCollected claim).value   -- in cents
      billed    = claim.billedAmount.value           -- in cents
  in if billed == 0
       then 0                                        -- avoid division by zero
       else (collected * 100) `div` billed           -- integer percentage

-- ─────────────────────────────────────────────────────────────
-- 6. PATIENT DROP-OFF CLASSIFICATION
--    "Drop-off" = patient stops coming before treatment plan ends.
--    It's the clinical equivalent of abandoning a gym membership
--    halfway through a training block.
-- ─────────────────────────────────────────────────────────────

public export
data DropOffReason
  = Insurance        -- coverage ran out or was denied
  | Transportation   -- patient can't get there
  | Recovered        -- patient feels better (good outcome!)
  | Financial        -- out-of-pocket cost too high
  | Dissatisfied     -- patient unhappy with care
  | Unknown          -- no reason given

-- A drop-off event records exactly when and why a patient stopped.
public export
record DropOffEvent where
  constructor MkDropOff
  patientId       : String         -- who left
  scheduledVisits : Nat            -- how many visits were planned
  completedVisits : Nat            -- how many were actually done
  reason          : DropOffReason  -- why they left
  revenueAtRisk   : Cents          -- uncaptured potential revenue

-- Completion rate as integer percentage.
-- e.g. 6 completed out of 10 scheduled → 60%
-- Like measuring how much of a bridge got built before funding ran out.
public export
completionRatePct : DropOffEvent -> Nat
completionRatePct ev =
  if ev.scheduledVisits == 0
    then 0                                              -- no plan = nothing to measure
    else (ev.completedVisits * 100) `div` ev.scheduledVisits

-- ─────────────────────────────────────────────────────────────
-- 7. PRACTICE REVENUE SNAPSHOT
--    A single point-in-time picture of the practice's finances.
--    Think of it like a blood panel: a set of numbers that,
--    together, reveal the health of the organism.
-- ─────────────────────────────────────────────────────────────

public export
record RevenueSnapshot where
  constructor MkSnapshot
  periodLabel         : String    -- e.g. "2024-Q3"
  totalBilled         : Cents     -- everything we asked insurers to pay
  totalCollected      : Cents     -- everything we actually received
  totalWrittenOff     : Cents     -- money we gave up collecting
  dropOffRevenueLost  : Cents     -- revenue never billed because patients left early
  activePatients      : Nat       -- patients currently in treatment
  droppedPatients     : Nat       -- patients who left before plan completion

-- Overall collection rate for the period.
-- The single most important financial metric for a PT practice.
-- Like a batting average: how often do you actually score?
public export
collectionRatePct : RevenueSnapshot -> Nat
collectionRatePct snap =
  if snap.totalBilled.value == 0
    then 0
    else (snap.totalCollected.value * 100) `div` snap.totalBilled.value

-- Patient retention rate.
-- (active / (active + dropped)) × 100
-- Like a bucket with a hole: active = water remaining, dropped = leaked out.
public export
retentionRatePct : RevenueSnapshot -> Nat
retentionRatePct snap =
  let total = snap.activePatients + snap.droppedPatients  -- all patients ever
  in if total == 0
       then 0
       else (snap.activePatients * 100) `div` total
