-- ============================================================
-- PRM: Physical Recovery Manager
-- Module: Proofs.idr — The "notary office."
--   Every formal proof that multiple modules depend on lives here.
--   If Types.idr is the blueprint and Revenue.idr is the engine,
--   Proofs.idr is the building inspector's stamp of approval.
--
-- Maintainer : m26steph@uwaterloo.ca
-- Idea Author: Anna Monastyrska
-- Verified   : Idris 2 — %default total — zero sorry/believe_me
-- ============================================================

module Proofs

import Types    -- domain types
import Revenue  -- computed aggregates
import DORSUS   -- score engine

%default total  -- every function terminates

-- ─────────────────────────────────────────────────────────────
-- 1. DecEq INSTANCES
--    "Decidable Equality" means: for any two values of a type,
--    we can definitively answer "are these equal or not?"
--    Like a fingerprint scanner that gives a yes/no with certainty,
--    never a "maybe."
-- ─────────────────────────────────────────────────────────────

-- DecEq for ClaimStatus.
-- We pattern-match every possible pair and return Refl (equal)
-- or absurd (impossible) with no gaps — exhaustive and provable.
export
DecEq ClaimStatus where
  decEq Submitted     Submitted     = Yes Refl
  decEq Processing    Processing    = Yes Refl
  decEq Paid          Paid          = Yes Refl
  decEq PartiallyPaid PartiallyPaid = Yes Refl
  decEq Denied        Denied        = Yes Refl
  decEq AppealPending AppealPending = Yes Refl
  decEq WrittenOff    WrittenOff    = Yes Refl
  -- All cross-combinations are inequal.
  -- "No f" provides the proof that if they were equal, f would produce False.
  decEq Submitted Processing    = No (\p => case p of Refl impossible)
  decEq Submitted Paid          = No (\p => case p of Refl impossible)
  decEq Submitted PartiallyPaid = No (\p => case p of Refl impossible)
  decEq Submitted Denied        = No (\p => case p of Refl impossible)
  decEq Submitted AppealPending = No (\p => case p of Refl impossible)
  decEq Submitted WrittenOff    = No (\p => case p of Refl impossible)
  decEq Processing Submitted    = No (\p => case p of Refl impossible)
  decEq Processing Paid         = No (\p => case p of Refl impossible)
  decEq Processing PartiallyPaid = No (\p => case p of Refl impossible)
  decEq Processing Denied       = No (\p => case p of Refl impossible)
  decEq Processing AppealPending = No (\p => case p of Refl impossible)
  decEq Processing WrittenOff   = No (\p => case p of Refl impossible)
  decEq Paid Submitted          = No (\p => case p of Refl impossible)
  decEq Paid Processing         = No (\p => case p of Refl impossible)
  decEq Paid PartiallyPaid      = No (\p => case p of Refl impossible)
  decEq Paid Denied             = No (\p => case p of Refl impossible)
  decEq Paid AppealPending      = No (\p => case p of Refl impossible)
  decEq Paid WrittenOff         = No (\p => case p of Refl impossible)
  decEq PartiallyPaid Submitted    = No (\p => case p of Refl impossible)
  decEq PartiallyPaid Processing   = No (\p => case p of Refl impossible)
  decEq PartiallyPaid Paid         = No (\p => case p of Refl impossible)
  decEq PartiallyPaid Denied       = No (\p => case p of Refl impossible)
  decEq PartiallyPaid AppealPending = No (\p => case p of Refl impossible)
  decEq PartiallyPaid WrittenOff   = No (\p => case p of Refl impossible)
  decEq Denied Submitted       = No (\p => case p of Refl impossible)
  decEq Denied Processing      = No (\p => case p of Refl impossible)
  decEq Denied Paid            = No (\p => case p of Refl impossible)
  decEq Denied PartiallyPaid   = No (\p => case p of Refl impossible)
  decEq Denied AppealPending   = No (\p => case p of Refl impossible)
  decEq Denied WrittenOff      = No (\p => case p of Refl impossible)
  decEq AppealPending Submitted    = No (\p => case p of Refl impossible)
  decEq AppealPending Processing   = No (\p => case p of Refl impossible)
  decEq AppealPending Paid         = No (\p => case p of Refl impossible)
  decEq AppealPending PartiallyPaid = No (\p => case p of Refl impossible)
  decEq AppealPending Denied       = No (\p => case p of Refl impossible)
  decEq AppealPending WrittenOff   = No (\p => case p of Refl impossible)
  decEq WrittenOff Submitted    = No (\p => case p of Refl impossible)
  decEq WrittenOff Processing   = No (\p => case p of Refl impossible)
  decEq WrittenOff Paid         = No (\p => case p of Refl impossible)
  decEq WrittenOff PartiallyPaid = No (\p => case p of Refl impossible)
  decEq WrittenOff Denied       = No (\p => case p of Refl impossible)
  decEq WrittenOff AppealPending = No (\p => case p of Refl impossible)

-- DecEq for VisitStatus.
export
DecEq VisitStatus where
  decEq Scheduled      Scheduled      = Yes Refl
  decEq Attended       Attended       = Yes Refl
  decEq CancelledLate  CancelledLate  = Yes Refl
  decEq CancelledGood  CancelledGood  = Yes Refl
  decEq NoShow         NoShow         = Yes Refl
  decEq Scheduled      Attended       = No (\p => case p of Refl impossible)
  decEq Scheduled      CancelledLate  = No (\p => case p of Refl impossible)
  decEq Scheduled      CancelledGood  = No (\p => case p of Refl impossible)
  decEq Scheduled      NoShow         = No (\p => case p of Refl impossible)
  decEq Attended       Scheduled      = No (\p => case p of Refl impossible)
  decEq Attended       CancelledLate  = No (\p => case p of Refl impossible)
  decEq Attended       CancelledGood  = No (\p => case p of Refl impossible)
  decEq Attended       NoShow         = No (\p => case p of Refl impossible)
  decEq CancelledLate  Scheduled      = No (\p => case p of Refl impossible)
  decEq CancelledLate  Attended       = No (\p => case p of Refl impossible)
  decEq CancelledLate  CancelledGood  = No (\p => case p of Refl impossible)
  decEq CancelledLate  NoShow         = No (\p => case p of Refl impossible)
  decEq CancelledGood  Scheduled      = No (\p => case p of Refl impossible)
  decEq CancelledGood  Attended       = No (\p => case p of Refl impossible)
  decEq CancelledGood  CancelledLate  = No (\p => case p of Refl impossible)
  decEq CancelledGood  NoShow         = No (\p => case p of Refl impossible)
  decEq NoShow         Scheduled      = No (\p => case p of Refl impossible)
  decEq NoShow         Attended       = No (\p => case p of Refl impossible)
  decEq NoShow         CancelledLate  = No (\p => case p of Refl impossible)
  decEq NoShow         CancelledGood  = No (\p => case p of Refl impossible)

-- ─────────────────────────────────────────────────────────────
-- 2. CENTS ALGEBRAIC LAWS
--    We prove the key algebraic properties of Cents arithmetic.
--    Like proving the rules of arithmetic apply to money,
--    not just abstract numbers.
-- ─────────────────────────────────────────────────────────────

-- Commutativity: a + b = b + a (already proven in Types.idr, re-exported)
export
centsAddComm : (a, b : Cents) -> addCents a b = addCents b a
centsAddComm = addCentsCommutes

-- Associativity: (a + b) + c = a + (b + c)
-- Like proving it doesn't matter whether you count the $5 bills
-- or $1 bills first — the total is the same.
export
centsAddAssoc : (a, b, c : Cents) -> addCents (addCents a b) c = addCents a (addCents b c)
centsAddAssoc (MkCents x) (MkCents y) (MkCents z) =
  -- Lift Nat's plusAssociative into our Cents wrapper.
  rewrite plusAssociative x y z in Refl

-- Identity: a + 0 = a
-- Like proving that adding an empty wallet to your wallet
-- doesn't change how much money you have.
export
centsAddZeroRight : (a : Cents) -> addCents a (MkCents 0) = a
centsAddZeroRight (MkCents x) =
  rewrite plusZeroRightNeutral x in Refl

export
centsAddZeroLeft : (a : Cents) -> addCents (MkCents 0) a = a
centsAddZeroLeft (MkCents x) = Refl  -- 0 + x = x definitionally

-- ─────────────────────────────────────────────────────────────
-- 3. MONOTONICITY OF SCORE UNDER IMPROVING CONDITIONS
--    If collection rate increases and denial rate decreases,
--    the DORSUS raw score weakly increases.
--    This is the "no surprises" guarantee:
--    doing better ALWAYS shows up as a better score.
-- ─────────────────────────────────────────────────────────────

-- Helper: a ≤ b → a * k ≤ b * k (monotone multiplication)
multMonotone : (k : Nat) -> a `LTE` b -> (a * k) `LTE` (b * k)
multMonotone k prf = multLteMonotoneLeft k prf

-- If collection rate (col) increases by Δ (delta ≥ 0),
-- the collection component of the score increases by 5×Δ.
-- Like: if you collect 5% more, your score goes up by 5×5 = 25.
export
collectionComponentMonotone
  : (col1, col2 : Nat)
  -> col1 `LTE` col2
  -> (col1 * 5) `LTE` (col2 * 5)
collectionComponentMonotone col1 col2 prf = multMonotone 5 prf

-- Full monotonicity theorem:
-- Better collection, same/better retention, same/lower denial
-- → score(new) ≥ score(old).
-- Proof by component-wise inequality + addition monotonicity.
export
scoreMonotone
  : (col1, col2, ret1, ret2, den1, den2 : Nat)
  -> col1 `LTE` col2     -- collection improved (or same)
  -> ret1 `LTE` ret2     -- retention improved (or same)
  -> den2 `LTE` den1     -- denial DECREASED (den2 ≤ den1, less is better)
  -> (col1 * 5 + ret1 * 3 + (100 `minus` den1) * 2)
     `LTE`
     (col2 * 5 + ret2 * 3 + (100 `minus` den2) * 2)
scoreMonotone col1 col2 ret1 ret2 den1 den2 colPrf retPrf denPrf =
  let colComp : (col1 * 5) `LTE` (col2 * 5)
      colComp = multMonotone 5 colPrf           -- better collection → better col score

      retComp : (ret1 * 3) `LTE` (ret2 * 3)
      retComp = multMonotone 3 retPrf           -- better retention → better ret score

      -- Denial score = (100 - den) * 2.
      -- den2 ≤ den1 → (100 - den1) ≤ (100 - den2)
      -- Like: a smaller debt means a larger remaining balance.
      diffMono : (100 `minus` den1) `LTE` (100 `minus` den2)
      diffMono = minusLteMonotoneLeft 100 denPrf

      denComp : ((100 `minus` den1) * 2) `LTE` ((100 `minus` den2) * 2)
      denComp = multMonotone 2 diffMono          -- lower denial → better denial score

      -- Combine all three component improvements via additivity of LTE.
      combined : (col1 * 5 + ret1 * 3) `LTE` (col2 * 5 + ret2 * 3)
      combined = plusLteMonotone colComp retComp

  in plusLteMonotone combined denComp             -- add the denial component

-- ─────────────────────────────────────────────────────────────
-- 4. ZERO-CLAIMS BASELINE PROOF
--    With no claims: billed = 0, collected = 0.
--    This is the "empty practice" invariant —
--    a practice that never billed anything has collected nothing.
-- ─────────────────────────────────────────────────────────────

export
totalBilledEmpty : totalBilledFromClaims [] = MkCents 0
totalBilledEmpty = Refl    -- foldl over [] returns the initial accumulator

export
totalCollectedEmpty : totalCollectedFromClaims [] = MkCents 0
totalCollectedEmpty = Refl -- same reasoning
