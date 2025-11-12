// src/dashboard/beneficiaries/components/BeneficiariesHeader.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const BeneficiariesHeader = ({ stats }) => {
  return (
    <>
      {/* Header Section */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Beneficiaries</Text>
        <Text style={styles.headerSubtitle}>
          Manage and monitor all beneficiaries
        </Text>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, styles.statCardTotal]}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={[styles.statCard, styles.statCardActive]}>
          <Text style={styles.statValue}>{stats.active}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={[styles.statCard, styles.statCardInactive]}>
          <Text style={styles.statValue}>{stats.inactive}</Text>
          <Text style={styles.statLabel}>Inactive</Text>
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statCardTotal: {
    borderLeftWidth: 3,
    borderLeftColor: '#2196F3',
  },
  statCardActive: {
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  statCardInactive: {
    borderLeftWidth: 3,
    borderLeftColor: '#FF9800',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textTransform: 'uppercase',
  },
});

export default BeneficiariesHeader;