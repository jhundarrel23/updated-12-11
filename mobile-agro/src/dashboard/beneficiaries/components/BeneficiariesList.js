// src/dashboard/beneficiaries/components/BeneficiariesList.js
import React from 'react';
import { FlatList, StyleSheet, RefreshControl } from 'react-native';
import BeneficiaryCard from './BeneficiaryCard';

const EmptyState = ({ message }) => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      <Text style={styles.emptyHint}>
        Pull down to refresh or try adjusting your search
      </Text>
    </View>
  );
};

const BeneficiariesList = ({ beneficiaries, refreshing, onRefresh, searchQuery }) => {
  return (
    <FlatList
      data={beneficiaries}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => <BeneficiaryCard beneficiary={item} />}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={['#4CAF50']}
          tintColor="#4CAF50"
        />
      }
      ListEmptyComponent={
        <EmptyState
          message={
            searchQuery
              ? 'No beneficiaries found matching your search'
              : 'No beneficiaries registered yet'
          }
        />
      }
    />
  );
};

const styles = StyleSheet.create({
  listContent: {
    padding: 16,
    paddingTop: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyMessage: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});

export default BeneficiariesList;