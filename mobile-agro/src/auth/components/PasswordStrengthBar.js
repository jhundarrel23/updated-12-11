import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export const PasswordStrengthBar = ({ strength }) => {
  const getStrengthColor = () => {
    if (strength < 30) return '#ef4444';
    if (strength < 60) return '#f97316';
    if (strength < 85) return '#3b82f6';
    return '#22c55e';
  };

  const getStrengthText = () => {
    if (strength < 30) return 'Weak';
    if (strength < 60) return 'Fair';
    if (strength < 85) return 'Good';
    return 'Strong';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>Password Strength</Text>
        <Text style={[styles.strengthText, { color: getStrengthColor() }]}>
          {getStrengthText()}
        </Text>
      </View>
      <View style={styles.bar}>
        <View
          style={[
            styles.fill,
            {
              width: `${strength}%`,
              backgroundColor: getStrengthColor(),
            },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    color: '#64748b',
  },
  strengthText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bar: {
    height: 4,
    backgroundColor: '#e2e8f0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
});
