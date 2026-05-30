// ============================================================
// PRM: Physical Recovery Manager
// File: src/screens/DropOffScreen.tsx
//
// Shows every drop-off event this period with:
//   - Patient name and reason
//   - Completion rate as a progress bar
//   - Revenue lost from that specific patient
//   - Aggregate drop-off statistics at the top
//
// Analogy: a restaurant manager's report on tables that left
// before ordering dessert — and how much revenue each table
// represented if they'd stayed.
//
// Maintainer : m26steph@uwaterloo.ca
// Idea Author: Anna Monastyrska
// ============================================================

import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Animated, Platform,
} from 'react-native';

import { COLORS } from '../../App';
import { currentDropOffs, currentClaims, currentSnapshot, RATE_PER_VISIT } from '../engine/sampleData';
import { dropOffRevenueLost, totalDropOffLoss, denialRatePct } from '../engine/revenue';
import {
  DropOffEvent, formatCents, completionRatePct,
} from '../types';

// ─────────────────────────────────────────────────────────────
// DROP-OFF REASON DISPLAY HELPERS
// Maps an enum reason to a human-readable label + icon.
// ─────────────────────────────────────────────────────────────

const reasonLabel = (r: DropOffEvent['reason']): string => {
  switch (r) {
    case 'Insurance':      return 'Insurance Exhausted';
    case 'Transportation': return 'Transportation Barrier';
    case 'Recovered':      return 'Patient Recovered ✓';     // the good one
    case 'Financial':      return 'Financial Hardship';
    case 'Dissatisfied':   return 'Dissatisfied with Care';
    case 'Unknown':        return 'No Reason Given';
  }
};

const reasonIcon = (r: DropOffEvent['reason']): string => {
  switch (r) {
    case 'Insurance':      return '🏥';
    case 'Transportation': return '🚗';
    case 'Recovered':      return '💪';
    case 'Financial':      return '💰';
    case 'Dissatisfied':   return '😞';
    case 'Unknown':        return '❓';
  }
};

// Whether this drop-off reason is "good" (patient recovered — expected outcome).
const isGoodOutcome = (r: DropOffEvent['reason']): boolean => r === 'Recovered';

// ─────────────────────────────────────────────────────────────
// COMPLETION PROGRESS BAR
// Visualises how far through their treatment plan the patient got.
// Like a progress bar on a download — how much completed before it stopped.
// ─────────────────────────────────────────────────────────────

const CompletionBar: React.FC<{
  completed:  number;  // sessions completed
  scheduled:  number;  // sessions in plan
  goodOutcome: boolean; // green if patient recovered, red/amber otherwise
}> = ({ completed, scheduled, goodOutcome }) => {
  const pct = scheduled === 0 ? 0 : (completed / scheduled); // fraction 0–1
  const barAnim = useRef(new Animated.Value(0)).current;      // animates from 0 to pct

  useEffect(() => {
    Animated.timing(barAnim, {
      toValue: pct,              // animate to the actual completion fraction
      duration: 1000,
      delay: 200,
      useNativeDriver: false,    // must be false: we're animating width (layout property)
    }).start();
  }, []);

  // Interpolate the animated value to a width percentage string.
  const barWidth = barAnim.interpolate({
    inputRange:  [0, 1],
    outputRange: ['0%', '100%'],
  });

  const barColor = goodOutcome
    ? COLORS.accent        // teal = recovered — positive
    : pct >= 0.7
      ? COLORS.accentInfo  // blue = ≥70% — reasonable
      : pct >= 0.4
        ? COLORS.accentWarm  // amber = 40–70% — concerning
        : COLORS.accentDanger; // red = <40% — severe drop-off

  return (
    <View style={styles.progressTrack}>
      {/* Animated fill bar */}
      <Animated.View style={[styles.progressFill, { width: barWidth, backgroundColor: barColor }]} />
    </View>
  );
};

// ─────────────────────────────────────────────────────────────
// DROP-OFF PATIENT CARD
// One card per patient who dropped out.
// Contains completion bar, revenue lost, and reason.
// ─────────────────────────────────────────────────────────────

const DropOffCard: React.FC<{ ev: DropOffEvent; index: number }> = ({ ev, index }) => {
  const cardAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(cardAnim, {
      toValue: 1,
      duration: 500,
      delay: index * 100,       // stagger: each card appears 100ms after the previous
      useNativeDriver: true,
    }).start();
  }, []);

  const completion  = completionRatePct(ev);
  const lost        = dropOffRevenueLost(ev, RATE_PER_VISIT);
  const good        = isGoodOutcome(ev.reason);
  const missed      = Math.max(0, ev.scheduledVisits - ev.completedVisits);

  return (
    <Animated.View style={[
      styles.card,
      good && styles.cardGood,     // green border for recovered patients
      !good && missed > 6 && styles.cardCritical, // red border for severe drop-offs
      { opacity: cardAnim, transform: [{ translateX: cardAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [-30, 0], // slide in from the left
        }) }] }
    ]}>
      {/* Patient name and reason */}
      <View style={styles.cardHeader}>
        <Text style={styles.patientName}>{ev.patientName}</Text>
        <View style={styles.reasonBadge}>
          <Text style={styles.reasonIcon}>{reasonIcon(ev.reason)}</Text>
          <Text style={[styles.reasonText, good && { color: COLORS.accent }]}>
            {reasonLabel(ev.reason)}
          </Text>
        </View>
      </View>

      {/* Completion progress bar */}
      <View style={styles.completionRow}>
        <Text style={styles.completionLabel}>
          {ev.completedVisits} / {ev.scheduledVisits} sessions
        </Text>
        <Text style={[
          styles.completionPct,
          { color: good ? COLORS.accent : completion >= 60 ? COLORS.accentInfo : COLORS.accentDanger }
        ]}>
          {completion}%
        </Text>
      </View>
      <CompletionBar
        completed={ev.completedVisits}
        scheduled={ev.scheduledVisits}
        goodOutcome={good}
      />

      {/* Revenue impact */}
      <View style={styles.revenueRow}>
        <Text style={styles.revLabel}>
          {good ? 'Uncaptured Revenue' : 'Revenue Lost'}
        </Text>
        <Text style={[
          styles.revValue,
          { color: good ? COLORS.textMid : missed > 6 ? COLORS.accentDanger : COLORS.accentWarm }
        ]}>
          {formatCents(lost)}
        </Text>
      </View>
      <Text style={styles.missedSessions}>
        {missed} session{missed !== 1 ? 's' : ''} not completed
      </Text>
    </Animated.View>
  );
};

// ─────────────────────────────────────────────────────────────
// AGGREGATE SUMMARY ROW
// One row in the aggregate stats panel at the top of the screen.
// ─────────────────────────────────────────────────────────────

const SummaryRow: React.FC<{ label: string; value: string; accent?: boolean }> = ({
  label, value, accent
}) => (
  <View style={styles.summaryRow}>
    <Text style={styles.summaryLabel}>{label}</Text>
    <Text style={[styles.summaryValue, accent && { color: COLORS.accentDanger }]}>
      {value}
    </Text>
  </View>
);

// ─────────────────────────────────────────────────────────────
// REASON BREAKDOWN
// A simple horizontal bar chart of drop-off reasons.
// Like a pie chart but more readable.
// ─────────────────────────────────────────────────────────────

const ReasonBreakdown: React.FC = () => {
  // Count occurrences of each reason in the data.
  const counts: Record<string, number> = {};
  currentDropOffs.forEach(ev => {
    counts[ev.reason] = (counts[ev.reason] ?? 0) + 1;
  });

  const total = currentDropOffs.length;

  return (
    <View style={styles.reasonBreakdown}>
      <Text style={styles.sectionTitle}>DROP-OFF REASONS</Text>
      {Object.entries(counts).map(([reason, count]) => {
        const pct = Math.round((count / total) * 100);
        return (
          <View key={reason} style={styles.reasonBarRow}>
            <Text style={styles.reasonBarLabel}>
              {reasonIcon(reason as DropOffEvent['reason'])} {reasonLabel(reason as DropOffEvent['reason'])}
            </Text>
            <View style={styles.reasonBarTrack}>
              <View style={[
                styles.reasonBarFill,
                { width: `${pct}%` as any,
                  backgroundColor: reason === 'Recovered' ? COLORS.accent : COLORS.accentWarm }
              ]} />
            </View>
            <Text style={styles.reasonBarPct}>{pct}%</Text>
          </View>
        );
      })}
    </View>
  );
};

// ─────────────────────────────────────────────────────────────
// MAIN DROP-OFF SCREEN
// ─────────────────────────────────────────────────────────────

export default function DropOffScreen(): JSX.Element {
  const totalLoss = totalDropOffLoss(currentDropOffs, RATE_PER_VISIT);
  const severeDrop = currentDropOffs.filter(ev => completionRatePct(ev) < 40 && !isGoodOutcome(ev.reason));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>

      <Text style={styles.screenTitle}>PATIENT DROP-OFF ANALYSIS</Text>
      <Text style={styles.screenSubtitle}>Revenue impact of early treatment termination</Text>

      {/* ── Aggregate Summary ────────────────────────────────── */}
      <View style={styles.summaryPanel}>
        <Text style={styles.sectionTitle}>PERIOD SUMMARY</Text>
        <SummaryRow label="Total Patients Dropped" value={`${currentDropOffs.length}`} />
        <SummaryRow label="Severe Drop-Offs (< 40%)" value={`${severeDrop.length}`} accent />
        <SummaryRow label="Total Revenue Lost" value={formatCents(totalLoss)} accent />
        <SummaryRow
          label="Avg. Revenue per Drop-Off"
          value={currentDropOffs.length > 0
            ? formatCents({ _tag: 'Cents', value: Math.floor(totalLoss.value / currentDropOffs.length) })
            : '$0.00'}
        />
        <SummaryRow
          label="Most Common Reason"
          value="Insurance Exhausted"
        />
      </View>

      {/* ── Reason breakdown ─────────────────────────────────── */}
      <ReasonBreakdown />

      {/* ── Individual patient cards ──────────────────────────── */}
      <Text style={styles.sectionTitle}>INDIVIDUAL PATIENTS</Text>
      {currentDropOffs.map((ev, i) => (
        <DropOffCard key={ev.patientId} ev={ev} index={i} />
      ))}

      <Text style={styles.footnote}>
        ⚿ Computation verified in Idris 2 · dropOffRevenueLost = missedSessions × ratePerVisit
      </Text>
    </ScrollView>
  );
}

// ─────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content:   { padding: 20, paddingBottom: 40 },

  screenTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 4,
  },
  screenSubtitle: {
    color: COLORS.textMid,
    fontSize: 12,
    marginBottom: 20,
  },

  // Summary panel
  summaryPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
    overflow: 'hidden',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  summaryLabel: { color: COLORS.textMid, fontSize: 14 },
  summaryValue: { color: COLORS.text, fontSize: 14, fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace' },

  // Reason breakdown
  reasonBreakdown: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
    padding: 16,
  },
  reasonBarRow: {
    marginBottom: 12,
  },
  reasonBarLabel: {
    color: COLORS.textMid,
    fontSize: 12,
    marginBottom: 4,
  },
  reasonBarTrack: {
    height: 6,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 3,
    overflow: 'hidden',
  },
  reasonBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  reasonBarPct: {
    color: COLORS.textDim,
    fontSize: 10,
    marginTop: 2,
    textAlign: 'right',
  },

  // Section title
  sectionTitle: {
    color: COLORS.textMid,
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 12,
    paddingHorizontal: 4,
  },

  // Patient card
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
  },
  cardGood: {
    borderColor: COLORS.accent + '60',  // 60 = 38% opacity in hex — subtle green border
  },
  cardCritical: {
    borderColor: COLORS.accentDanger + '60',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  patientName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  reasonBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  reasonIcon: { fontSize: 12 },
  reasonText: {
    color: COLORS.textMid,
    fontSize: 11,
    fontWeight: '600',
  },

  // Progress bar
  completionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  completionLabel: { color: COLORS.textMid, fontSize: 12 },
  completionPct: { fontSize: 12, fontWeight: '700' },
  progressTrack: {
    height: 6,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },

  // Revenue row
  revenueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  revLabel: { color: COLORS.textDim, fontSize: 12 },
  revValue: { fontSize: 16, fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace' },
  missedSessions: {
    color: COLORS.textDim,
    fontSize: 11,
    marginTop: 2,
  },

  footnote: {
    color: COLORS.textDim,
    fontSize: 9,
    textAlign: 'center',
    marginTop: 12,
  },
});
