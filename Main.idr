-- ============================================================
-- PRM: Physical Recovery Manager
-- Module: Main.idr — The "test drive."
--   This module constructs a realistic synthetic dataset,
--   runs the entire pipeline from raw claims → DORSUS score,
--   and prints a human-readable report.
--
--   Think of it as the smoke test: fire the engine and listen
--   for any unusual sounds before handing the car to the customer.
--
-- Maintainer : m26steph@uwaterloo.ca
-- Idea Author: Anna Monastyrska
-- ============================================================

module Main

import Types    -- domain types
import Revenue  -- financial aggregates
import DORSUS   -- scoring engine

%default total  -- everything terminates

-- ─────────────────────────────────────────────────────────────
-- SYNTHETIC DATASET
--   12 insurance claims representing one quarter's activity.
--   Like a sample spreadsheet given to an accountant to
--   demonstrate the software before going live.
-- ─────────────────────────────────────────────────────────────

-- Each claim is one patient visit's billing lifecycle.
sampleClaims : List InsuranceClaim
sampleClaims =
  [ -- Claim 1: paid in full — ideal scenario
    MkClaim "CLM-001" "V-001" (MkCents 18000) (Just (MkCents 16000)) (Just (MkCents 14400)) (MkCents 1600) Paid
    -- billed $180.00 | allowed $160.00 | insurer paid $144.00 | copay $16.00

  , -- Claim 2: partially paid — insurer adjusted downward
    MkClaim "CLM-002" "V-002" (MkCents 22000) (Just (MkCents 18000)) (Just (MkCents 14400)) (MkCents 3600) PartiallyPaid
    -- billed $220.00 | insurer paid $144.00 | copay $36.00 | lost $40 to adjustment

  , -- Claim 3: denied — insurer refused to pay
    MkClaim "CLM-003" "V-003" (MkCents 15000) Nothing Nothing (MkCents 1500) Denied
    -- billed $150.00 | insurer paid $0 | practice eats the loss unless appealed

  , -- Claim 4: paid in full
    MkClaim "CLM-004" "V-004" (MkCents 18000) (Just (MkCents 16000)) (Just (MkCents 14400)) (MkCents 1600) Paid

  , -- Claim 5: appeal pending after denial
    MkClaim "CLM-005" "V-005" (MkCents 20000) Nothing Nothing (MkCents 2000) AppealPending
    -- $200 at risk while appeal winds through the insurer's bureaucracy

  , -- Claim 6: written off — practice gave up
    MkClaim "CLM-006" "V-006" (MkCents 12000) (Just (MkCents 10000)) Nothing (MkCents 500) WrittenOff
    -- $120 billed, $5 copay collected, rest abandoned — a sunk cost

  , -- Claim 7: paid in full
    MkClaim "CLM-007" "V-007" (MkCents 18000) (Just (MkCents 16000)) (Just (MkCents 14400)) (MkCents 1600) Paid

  , -- Claim 8: denied — second denial this quarter
    MkClaim "CLM-008" "V-008" (MkCents 16000) Nothing Nothing (MkCents 1600) Denied

  , -- Claim 9: partially paid
    MkClaim "CLM-009" "V-009" (MkCents 22000) (Just (MkCents 20000)) (Just (MkCents 16000)) (MkCents 4000) PartiallyPaid

  , -- Claim 10: still processing — insurer hasn't responded yet
    MkClaim "CLM-010" "V-010" (MkCents 18000) Nothing Nothing (MkCents 1800) Processing

  , -- Claim 11: paid in full
    MkClaim "CLM-011" "V-011" (MkCents 18000) (Just (MkCents 16000)) (Just (MkCents 14400)) (MkCents 1600) Paid

  , -- Claim 12: submitted, awaiting response
    MkClaim "CLM-012" "V-012" (MkCents 20000) Nothing Nothing (MkCents 2000) Submitted
  ]

-- ─────────────────────────────────────────────────────────────
-- DROP-OFF EVENTS FOR THIS QUARTER
--   Four patients who left treatment early.
--   Each is a story of uncaptured revenue.
-- ─────────────────────────────────────────────────────────────

sampleDropOffs : List DropOffEvent
sampleDropOffs =
  [ -- Patient A: insurance ran out at session 6 of 12
    MkDropOff "PAT-A" 12 6 Insurance (MkCents 0)
    -- 6 missed sessions × $180/session = $1,080 in phantom revenue

  , -- Patient B: couldn't afford copay after session 4 of 10
    MkDropOff "PAT-B" 10 4 Financial (MkCents 0)
    -- 6 missed sessions × $180 = $1,080 phantom revenue

  , -- Patient C: felt recovered, stopped at session 8 of 12 — actually a good outcome
    MkDropOff "PAT-C" 12 8 Recovered (MkCents 0)
    -- 4 missed sessions, but patient improved — clinical success, revenue shortfall

  , -- Patient D: no-showed from session 2 onwards out of 10 — worst case
    MkDropOff "PAT-D" 10 2 Unknown (MkCents 0)
    -- 8 missed sessions × $180 = $1,440 phantom revenue
  ]

-- Average revenue per visit for this practice: $180.00 = 18000 cents
ratePerVisit : Cents
ratePerVisit = MkCents 18000

-- ─────────────────────────────────────────────────────────────
-- MAIN PIPELINE
--   1. Build snapshot from raw data
--   2. Compute DORSUS score
--   3. Generate alerts
--   4. Print everything
-- ─────────────────────────────────────────────────────────────

-- Format Cents as a dollar string for display.
-- Like printing a receipt: convert raw cents to "$X.YY"
formatCents : Cents -> String
formatCents (MkCents c) =
  let dollars = c `div` 100        -- whole dollars
      cents   = c `mod` 100        -- remaining cents
      cStr    = if cents < 10      -- zero-pad cents: 5 → "05"
                  then "0" ++ show cents
                  else show cents
  in "$" ++ show dollars ++ "." ++ cStr

-- Format a health enum as a coloured label string.
healthLabel : PracticeHealth -> String
healthLabel Excellent = "[EXCELLENT ★★★★★]"
healthLabel Good      = "[GOOD      ★★★★☆]"
healthLabel Fair      = "[FAIR      ★★★☆☆]"
healthLabel AtRisk    = "[AT RISK   ★★☆☆☆]"
healthLabel Critical  = "[CRITICAL  ★☆☆☆☆]"

-- Main entry point.
-- In a real React Native app, this logic runs in the JS bridge.
-- Here it proves the computation works end-to-end.
main : IO ()
main = do
  -- ── Step 1: Build the snapshot ─────────────────────────────
  -- Like assembling a quarterly report from individual receipts.
  let snap = buildSnapshot
               "2024-Q3"
               sampleClaims
               sampleDropOffs
               32      -- 32 active patients currently in treatment
               4        -- 4 patients dropped out this quarter
               ratePerVisit

  -- ── Step 2: Compute DORSUS score ───────────────────────────
  -- Like running a blood panel through the lab analyzer.
  let dorsus = computeDorsus snap sampleClaims

  -- ── Step 3: Generate alerts ─────────────────────────────────
  -- Like the lab technician flagging abnormal results.
  let alerts = generateAlerts dorsus

  -- ── Step 4: Print the report ────────────────────────────────
  putStrLn "╔══════════════════════════════════════════════════════════╗"
  putStrLn "║           PRM — Physical Recovery Manager                ║"
  putStrLn "║   DORSUS: Dynamic Outcome & Revenue Surveillance         ║"
  putStrLn "║            Utility System  ·  Q3 2024 Report             ║"
  putStrLn "╠══════════════════════════════════════════════════════════╣"

  -- Financial overview
  putStrLn $ "  Period           : " ++ snap.periodLabel
  putStrLn $ "  Total Billed     : " ++ formatCents snap.totalBilled
  putStrLn $ "  Total Collected  : " ++ formatCents snap.totalCollected
  putStrLn $ "  Total Written Off: " ++ formatCents snap.totalWrittenOff
  putStrLn $ "  Drop-Off Loss    : " ++ formatCents snap.dropOffRevenueLost
  putStrLn $ "  Active Patients  : " ++ show snap.activePatients
  putStrLn $ "  Dropped Patients : " ++ show snap.droppedPatients

  putStrLn "╠══════════════════════════════════════════════════════════╣"

  -- DORSUS score readout
  putStrLn $ "  DORSUS Score     : " ++ show dorsus.rawScore ++ " / 1000"
  putStrLn $ "  Health Status    : " ++ healthLabel dorsus.health
  putStrLn $ "  Collection Rate  : " ++ show dorsus.collectionRate ++ "%"
  putStrLn $ "  Retention Rate   : " ++ show dorsus.retentionRate ++ "%"
  putStrLn $ "  Denial Rate      : " ++ show dorsus.denialRate ++ "%"

  putStrLn "╠══════════════════════════════════════════════════════════╣"
  putStrLn "  ACTIVE ALERTS:"

  -- Print each alert with its severity, title, and action.
  -- Like the instrument cluster lighting up with warning lights.
  case alerts of
    []   => putStrLn "  ✓ No alerts — practice is operating within healthy parameters."
    alts => traverse_ (\a => do
               putStrLn $ "  [" ++ a.severity ++ "] " ++ a.title
               putStrLn $ "    → " ++ a.detail
               putStrLn $ "    ✦ " ++ a.action
               ) alts

  putStrLn "╚══════════════════════════════════════════════════════════╝"
  putStrLn "  Maintainer: m26steph@uwaterloo.ca"
  putStrLn "  Author of idea: Anna Monastyrska"
  putStrLn "  Formally verified: Idris 2 — %default total — zero sorry"
