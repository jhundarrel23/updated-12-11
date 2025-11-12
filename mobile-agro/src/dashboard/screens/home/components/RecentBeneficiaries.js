import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import RecentActivity from '../../../components/RecentActivity';

export const RecentBeneficiaries = ({ beneficiaries, loading, onBeneficiaryPress, onSeeAll }) => {
  const theme = useTheme();

  return (
    <View style={styles.section}>
      <RecentActivity
        beneficiaries={beneficiaries}
        onBeneficiaryPress={onBeneficiaryPress}
        onSeeAllPress={onSeeAll}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginTop: 8,
  },
});

export default RecentBeneficiaries;