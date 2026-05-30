// ============================================================
// PRM: Physical Recovery Manager
// File: src/screens/DashboardScreen.tsx
//
// The main screen. Contains the DORSUS widget at the top,
// followed by the financial snapshot summary.
//
// The DORSUS widget is the "ECG of the practice" — a single
// powerful readout that summarizes hundreds of data points
// into one score and health classification.
//
// Maintainer : m26steph@uwaterloo.ca
// Idea Author: Anna Monastyrska
// ============================================================

import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Animated,
  Dimensions, Platform,
} from 'react-native';

import { COLORS } from '../../App';
import {
  computeDorsus, generateAlerts, computePeriodDelta
} from '../engine/revenue';
import {
  currentSnapshot, prevSnapshot,
  currentClaims, prevClaims, currentDropOffs
} from '../engine/sampleData';
import { formatCents, DorsusAlert } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window'); // device screen width

// ─────────────────────────────────────────────────────────────
// DORMANT ANIMATION HOOK
// Animates a value from 0 to 1 on mount.
// Like a gauge needle sweeping from 0 to its true reading
// when you start your car.
// ─────────────────────────────────────────────────────────────

const useEntrance = (delay = 0) => {
  const anim = useRef(new Animated.Value(0)).current; // start at 0 (invisible/small)
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,              // animate to 1 (fully visible/normal size)
      duration: 800,           // 800ms — smooth but not sluggish
      delay,                   // stagger delay for sequential reveals
      useNativeDriver: true,   // run on native thread — silky smooth
    }).start();
  }, []);
  return anim;
};

// ─────────────────────────────────────────────────────────────
// DORSUS SCORE RING
// A circular arc visualisation of the 0–1000 score.
// Like a speedometer: the needle angle encodes the score value.
// We implement this as a layered View + absolute positioning
// (no SVG dependency needed).
// ─────────────────────────────────────────────────────────────

interface ScoreRingProps {
  score:  number;          // 0–1000
  health: string;          // health classification string
  anim:   Animated.Value;  // entrance animation value
}

const ScoreRing: React.FC<ScoreRingProps> = ({ score, health, anim }) => {
  // Map score 0–1000 to a colour.
  // Like a thermometer: cold = blue, warm = green, hot = red.
  const scoreColor = (): string => {
    if (score >= 800) return COLORS.accent;       // ≥800: teal = excellent
    if (score >= 600) return COLORS.accentInfo;   // ≥600: blue = good
    if (score >= 450) return COLORS.accentWarm;   // ≥450: amber = fair/at-risk
    return COLORS.accentDanger;                    // <450: red = critical
  };

  const RING_SIZE = 180; // diameter of the ring in pixels

  return (
    <Animated.View style={[
      styles.ringContainer,
      {
        opacity: anim, // fade in
        transform: [{ scale: anim }], // scale from 0 to 1 simultaneously
      }
    ]}>
      {/* Outer ring — static background arc */}
      <View style={[styles.ringOuter, { width: RING_SIZE, height: RING_SIZE, borderColor: COLORS.border }]}>
        {/* Inner ring — coloured based on health */}
        <View style={[styles.ringInner, { borderColor: scoreColor() }]}>
          {/* Score number in the centre — the "speedometer needle reading" */}
          <Text style={[styles.scoreNumber, { color: scoreColor() }]}>
            {score}
          </Text>
          <Text style={styles.scoreLabel}>/ 1000</Text>
          <Text style={[styles.healthBadge, { color: scoreColor() }]}>
            {health.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Label below the ring */}
      <Text style={styles.dorsusLabel}>DORSUS™ SCORE</Text>
      <Text style={styles.dorsusSubLabel}>
        Dynamic Outcome & Revenue Surveillance Utility System
      </Text>
    </Animated.View>
  );
};

// ─────────────────────────────────────────────────────────────
// METRIC CARD
// A single key metric displayed in a small card.
// Like one instrument on the dashboard panel.
// ─────────────────────────────────────────────────────────────

interface MetricCardProps {
  label:  string;   // e.g. "Collection Rate"
  value:  string;   // e.g. "78%"
  delta?: string;   // e.g. "+3%" (optional trend indicator)
  good?:  boolean;  // true = green delta, false = red delta
  anim:   Animated.Value;
  delay:  number;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, delta, good, anim, delay }) => {
  // Stagger animation: each card fades in slightly after the previous.
  // Like dominoes falling in sequence — pleasing to the eye.
  const cardAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(cardAnim, {
      toValue: 1, duration: 600, delay, useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View style={[
      styles.metricCard,
      { opacity: cardAnim, transform: [{ translateY: cardAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [20, 0], // slide up from 20px below
        }) }] }
    ]}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
      {delta && (
        <Text style={[styles.metricDelta, { color: good ? COLORS.good : COLORS.bad }]}>
          {delta}
        </Text>
      )}
    </Animated.View>
  );
};

// ─────────────────────────────────────────────────────────────
// ALERT ROW
// Displays one DORSUS alert with its severity colour and icon.
// Like one warning light in the instrument cluster.
// ─────────────────────────────────────────────────────────────

const AlertRow: React.FC<{ alert: DorsusAlert; index: number }> = ({ alert, index }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1, duration: 500, delay: 600 + index * 120, useNativeDriver: true,
    }).start();
  }, []);

  // Map severity to colour.
  const severityColor =
    alert.severity === 'CRITICAL' ? COLORS.accentDanger :
    alert.severity === 'WARNING'  ? COLORS.accentWarm :
    COLORS.accentInfo;

  return (
    <Animated.View style={[
      styles.alertRow,
      { borderLeftColor: severityColor, opacity: anim }
    ]}>
      <View style={styles.alertHeader}>
        <Text style={styles.alertIcon}>{alert.icon}</Text>
        <Text style={[styles.alertSeverity, { color: severityColor }]}>
          {alert.severity}
        </Text>
        <Text style={styles.alertTitle}>{alert.title}</Text>
      </View>
      <Text style={styles.alertDetail}>{alert.detail}</Text>
      <Text style={[styles.alertAction, { color: COLORS.accentInfo }]}>
        ✦ {alert.action}
      </Text>
    </Animated.View>
  );
};

// ─────────────────────────────────────────────────────────────
// MAIN DASHBOARD SCREEN
// Composes all widgets into a scrollable view.
// ─────────────────────────────────────────────────────────────

export default function DashboardScreen(): JSX.Element {
  // Compute the DORSUS score from the current period's data.
  // This is the central computation — the heartbeat of the app.
  const dorsus  = computeDorsus(currentSnapshot, currentClaims);
  const alerts  = generateAlerts(dorsus);
  const delta   = computePeriodDelta(prevSnapshot, currentSnapshot, prevClaims, currentClaims);

  // Main entrance animation value — drives the ring fade-in.
  const entranceAnim = useEntrance(100);

  // Format delta values with sign for display (e.g. +3, -2).
  const fmtDelta = (n: number) => (n >= 0 ? `+${n}%` : `${n}%`);
  const fmtScoreDelta = (n: number) => (n >= 0 ? `+${n} pts` : `${n} pts`);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false} // clean look — no scrollbar
    >
      {/* ── Period label ──────────────────────────────────────
          Shows which quarter's data is displayed.
      ──────────────────────────────────────────────────────── */}
      <Text style={styles.periodLabel}>
        {currentSnapshot.periodLabel}  ·  LIVE DASHBOARD
      </Text>

      {/* ── DORSUS Score Ring ─────────────────────────────────
          The centrepiece widget. The "ECG of the practice."
      ──────────────────────────────────────────────────────── */}
      <ScoreRing
        score={dorsus.rawScore}
        health={dorsus.health}
        anim={entranceAnim}
      />

      {/* ── Key Metric Cards ──────────────────────────────────
          Four cards showing the four vital signs of the practice.
          Like a pilot's instrument cluster — at-a-glance.
      ──────────────────────────────────────────────────────── */}
      <View style={styles.metricsGrid}>
        <MetricCard
          label="Collection Rate"
          value={`${dorsus.collectionRate}%`}
          delta={fmtDelta(delta.collectionDelta)}
          good={delta.collectionDelta >= 0}
          anim={entranceAnim}
          delay={200}
        />
        <MetricCard
          label="Retention Rate"
          value={`${dorsus.retentionRate}%`}
          delta={fmtDelta(delta.retentionDelta)}
          good={delta.retentionDelta >= 0}
          anim={entranceAnim}
          delay={300}
        />
        <MetricCard
          label="Denial Rate"
          value={`${dorsus.denialRate}%`}
          delta={fmtDelta(delta.denialDelta)}
          good={delta.denialDelta <= 0} // lower denial = better
          anim={entranceAnim}
          delay={400}
        />
        <MetricCard
          label="DORSUS Delta"
          value={fmtScoreDelta(delta.scoreDelta)}
          good={delta.scoreDelta >= 0}
          anim={entranceAnim}
          delay={500}
        />
      </View>

      {/* ── Financial Snapshot ────────────────────────────────
          Dollar figures: billed, collected, written-off, phantom.
          Like a summary P&L for the period.
      ──────────────────────────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>FINANCIAL SNAPSHOT</Text>
        <View style={styles.financialRow}>
          <Text style={styles.finLabel}>Total Billed</Text>
          <Text style={styles.finValue}>{formatCents(currentSnapshot.totalBilled)}</Text>
        </View>
        <View style={[styles.financialRow, styles.financialRowHighlight]}>
          <Text style={styles.finLabel}>Total Collected</Text>
          <Text style={[styles.finValue, { color: COLORS.accent }]}>
            {formatCents(currentSnapshot.totalCollected)}
          </Text>
        </View>
        <View style={styles.financialRow}>
          <Text style={styles.finLabel}>Written Off</Text>
          <Text style={[styles.finValue, { color: COLORS.accentWarm }]}>
            {formatCents(currentSnapshot.totalWrittenOff)}
          </Text>
        </View>
        <View style={styles.financialRow}>
          <Text style={styles.finLabel}>Drop-Off Loss</Text>
          <Text style={[styles.finValue, { color: COLORS.accentDanger }]}>
            {formatCents(currentSnapshot.dropOffRevenueLost)}
          </Text>
        </View>
        <View style={styles.financialRow}>
          <Text style={styles.finLabel}>Active Patients</Text>
          <Text style={styles.finValue}>{currentSnapshot.activePatients}</Text>
        </View>
        <View style={styles.financialRow}>
          <Text style={styles.finLabel}>Dropped Patients</Text>
          <Text style={[styles.finValue, { color: COLORS.accentDanger }]}>
            {currentSnapshot.droppedPatients}
          </Text>
        </View>
      </View>

      {/* ── DORSUS Alerts ────────────────────────────────────
          Actionable alerts generated from the score.
          Like warning lights on a car dashboard.
      ──────────────────────────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>DORSUS ALERTS</Text>
        {alerts.map((alert, i) => (
          <AlertRow key={i} alert={alert} index={i} />
        ))}
      </View>

      {/* ── Proof footnote ────────────────────────────────────
          Surfacing the formal verification guarantee in the UI.
      ──────────────────────────────────────────────────────── */}
      <Text style={styles.proofNote}>
        ⚿ Score engine formally verified in Idris 2 · %default total · zero sorry
      </Text>
      <Text style={styles.authorNote}>
        Concept: Anna Monastyrska  ·  m26steph@uwaterloo.ca
      </Text>
    </ScrollView>
  );
}

// ─────────────────────────────────────────────────────────────
// STYLES
// All visual styling for the Dashboard screen.
// ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },

  // Period label
  periodLabel: {
    color: COLORS.textMid,
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 24,
    textAlign: 'center',
  },

  // ── DORSUS Ring ──────────────────────────────────────────
  ringContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  ringOuter: {
    borderRadius: 90,                // half of 180px diameter = perfect circle
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface, // fill inside the outer ring
  },
  ringInner: {
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 6,                  // thicker inner ring — the "score arc"
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontSize: 42,
    fontWeight: '900',
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
    lineHeight: 46,
  },
  scoreLabel: {
    color: COLORS.textDim,
    fontSize: 12,
    marginTop: -4,
  },
  healthBadge: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: 4,
  },
  dorsusLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 3,
    marginTop: 12,
  },
  dorsusSubLabel: {
    color: COLORS.textDim,
    fontSize: 9,
    letterSpacing: 1,
    marginTop: 2,
    textAlign: 'center',
    maxWidth: 280,
  },

  // ── Metric Cards Grid ────────────────────────────────────
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  metricCard: {
    width: (SCREEN_WIDTH - 50) / 2,   // two columns, accounting for padding + gap
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metricLabel: {
    color: COLORS.textDim,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  metricValue: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
  },
  metricDelta: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },

  // ── Financial Snapshot Section ───────────────────────────
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
    overflow: 'hidden',
  },
  sectionTitle: {
    color: COLORS.textMid,
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase',
    padding: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  financialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  financialRowHighlight: {
    backgroundColor: COLORS.surfaceAlt, // slightly highlighted for the most important row
  },
  finLabel: {
    color: COLORS.textMid,
    fontSize: 14,
  },
  finValue: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
  },

  // ── Alert Rows ───────────────────────────────────────────
  alertRow: {
    borderLeftWidth: 3,
    marginHorizontal: 14,
    marginVertical: 8,
    paddingLeft: 12,
    paddingRight: 4,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  alertIcon: {
    fontSize: 14,
  },
  alertSeverity: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  alertTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  alertDetail: {
    color: COLORS.textMid,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 4,
  },
  alertAction: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },

  // ── Footer notes ─────────────────────────────────────────
  proofNote: {
    color: COLORS.textDim,
    fontSize: 9,
    textAlign: 'center',
    marginTop: 8,
    letterSpacing: 0.5,
  },
  authorNote: {
    color: COLORS.textDim,
    fontSize: 9,
    textAlign: 'center',
    marginTop: 2,
    fontStyle: 'italic',
  },
});
