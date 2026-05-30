// ============================================================
// PRM: Physical Recovery Manager
// File: App.tsx — The root of the application.
//
// This file is the "front door" of the building.
// Everything the user sees flows through here.
// It sets up navigation between the three main screens:
//   1. Dashboard (DORSUS widget + snapshot overview)
//   2. Drop-Offs (patient drop-off analysis)
//   3. Claims (insurance claim pipeline)
//
// Maintainer : m26steph@uwaterloo.ca
// Idea Author: Anna Monastyrska
// ============================================================

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView,
  TouchableOpacity, StatusBar, Platform,
} from 'react-native';

// Import all three main screens
import DashboardScreen  from './src/screens/DashboardScreen';
import DropOffScreen    from './src/screens/DropOffScreen';
import ClaimsScreen     from './src/screens/ClaimsScreen';

// ─────────────────────────────────────────────────────────────
// TAB DEFINITION
// The three sections of the app.
// Like the three floors of a building — each serves a purpose.
// ─────────────────────────────────────────────────────────────

type Tab = 'dashboard' | 'dropoffs' | 'claims';

interface TabConfig {
  id:    Tab;     // identifier used in logic
  label: string;  // display name in tab bar
  icon:  string;  // emoji icon for visual identity
}

const TABS: TabConfig[] = [
  { id: 'dashboard', label: 'DORSUS',    icon: '⚡' },  // central intelligence screen
  { id: 'dropoffs',  label: 'Drop-Offs', icon: '🚪' },  // patient attrition analysis
  { id: 'claims',    label: 'Claims',    icon: '📋' },  // insurance claim pipeline
];

// ─────────────────────────────────────────────────────────────
// ROOT APP COMPONENT
// Manages which tab is active and renders the correct screen.
// Like a TV remote controlling which channel is displayed.
// ─────────────────────────────────────────────────────────────

export default function App(): JSX.Element {
  // activeTab: which screen is currently visible.
  // useState is like a sticky note that persists between renders.
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');

  // Render the correct screen based on which tab is active.
  // Like a switchboard routing calls to the right department.
  const renderScreen = (): JSX.Element => {
    switch (activeTab) {
      case 'dashboard': return <DashboardScreen />;   // DORSUS widget + overview
      case 'dropoffs':  return <DropOffScreen />;     // patient drop-off breakdown
      case 'claims':    return <ClaimsScreen />;      // claim status pipeline
      default:          return <DashboardScreen />;   // fallback (TypeScript ensures this never fires)
    }
  };

  return (
    // SafeAreaView: respects the phone's notch and home indicator.
    // Like a picture frame that avoids the curved edges.
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="light-content"   // white clock/battery icons on dark header
        backgroundColor={COLORS.bg} // match the app background
      />

      {/* ── Header ────────────────────────────────────────────
          The persistent top bar showing the app name.
          Like a building's exterior sign — always visible.
      ────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>PRM</Text>
        {/* Sub-label expands the acronym: Physical Recovery Manager */}
        <Text style={styles.headerSub}>Physical Recovery Manager</Text>
        {/* Credit to the idea author */}
        <Text style={styles.headerCredit}>by Anna Monastyrska</Text>
      </View>

      {/* ── Screen Content ────────────────────────────────────
          The main content area — fills all remaining space.
          Like the interior of the building between floors.
      ────────────────────────────────────────────────────── */}
      <View style={styles.screenContainer}>
        {renderScreen()}
      </View>

      {/* ── Tab Bar ───────────────────────────────────────────
          Bottom navigation. The three tabs are always visible.
          Like elevator buttons — always accessible from any floor.
      ────────────────────────────────────────────────────── */}
      <View style={styles.tabBar}>
        {TABS.map(tab => {
          const isActive = activeTab === tab.id; // is this tab currently selected?
          return (
            <TouchableOpacity
              key={tab.id}                        // React needs a unique key per list item
              style={[
                styles.tabButton,
                isActive && styles.tabButtonActive, // apply active highlight if selected
              ]}
              onPress={() => setActiveTab(tab.id)} // tap → switch to this tab
              accessibilityLabel={tab.label}        // screen reader support
              accessibilityRole="tab"
            >
              {/* Icon (emoji) */}
              <Text style={styles.tabIcon}>{tab.icon}</Text>
              {/* Label text */}
              <Text style={[
                styles.tabLabel,
                isActive && styles.tabLabelActive, // active tab uses accent colour
              ]}>
                {tab.label}
              </Text>
              {/* Active indicator dot below label */}
              {isActive && <View style={styles.tabDot} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────
// DESIGN TOKENS
// Named colour constants used throughout the app.
// Like a paint palette: every colour is named and consistent.
// ─────────────────────────────────────────────────────────────

export const COLORS = {
  bg:         '#0A0E1A',    // deep navy — the app background
  surface:    '#111827',    // slightly lighter surface for cards
  surfaceAlt: '#1C2333',    // card hover / alternate row colour
  accent:     '#00E5C3',    // teal-green — the brand accent (like a vital sign line)
  accentWarm: '#FFB84D',    // amber — warnings
  accentDanger:'#FF4D6D',  // crimson — critical alerts
  accentInfo: '#4DA6FF',    // sky blue — informational
  text:       '#F0F4FF',    // near-white — primary text
  textMid:    '#8892A4',    // muted — secondary text
  textDim:    '#4A5568',    // very muted — disabled / placeholder
  border:     '#1E2D40',    // subtle card borders
  good:       '#00C48C',    // green — positive delta
  bad:        '#FF4D6D',    // red — negative delta
};

const styles = StyleSheet.create({
  container: {
    flex: 1,                      // fill the entire screen vertically
    backgroundColor: COLORS.bg,   // deep navy background
  },

  // ── Header styles ────────────────────────────────────────
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border, // thin separator line
    flexDirection: 'column',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',                  // ultra-bold
    color: COLORS.accent,               // teal brand colour
    letterSpacing: 6,                   // wide tracking for the acronym
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
  },
  headerSub: {
    fontSize: 11,
    color: COLORS.textMid,
    letterSpacing: 2,
    marginTop: 1,
    textTransform: 'uppercase',
  },
  headerCredit: {
    fontSize: 10,
    color: COLORS.textDim,
    marginTop: 2,
    fontStyle: 'italic',
  },

  // ── Screen content area ───────────────────────────────────
  screenContainer: {
    flex: 1,                 // fills all space between header and tab bar
    overflow: 'hidden',
  },

  // ── Tab bar styles ────────────────────────────────────────
  tabBar: {
    flexDirection: 'row',              // tabs sit side by side
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,  // slightly lighter than the main bg
    paddingBottom: Platform.OS === 'ios' ? 20 : 8, // extra space for iOS home indicator
    paddingTop: 8,
  },
  tabButton: {
    flex: 1,                  // each tab takes equal width
    alignItems: 'center',     // center icon + label horizontally
    justifyContent: 'center',
    paddingVertical: 4,
  },
  tabButtonActive: {
    // no background colour — we use the accent dot instead
  },
  tabIcon: {
    fontSize: 18,
    marginBottom: 2,
  },
  tabLabel: {
    fontSize: 10,
    color: COLORS.textDim,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  tabLabelActive: {
    color: COLORS.accent,   // active tab label glows teal
  },
  tabDot: {
    width: 4,
    height: 4,
    borderRadius: 2,                   // perfect circle
    backgroundColor: COLORS.accent,    // teal indicator dot
    marginTop: 3,
  },
});
