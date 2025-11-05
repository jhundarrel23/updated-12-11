import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../constants/colors';
import { SPACING, RADIUS, SHADOWS } from '../../constants/layout';
import { TYPOGRAPHY } from '../../constants/typography';

const StatsCard = ({ 
  title, 
  value, 
  subtitle, 
  color = 'blue',
  icon,
  onPress 
}) => {
  const colorStyles = {
    blue: {
      background: '#dbeafe',
      text: '#1e40af',
      value: '#1e3a8a',
    },
    green: {
      background: '#d1fae5',
      text: '#059669',
      value: '#064e3b',
    },
    purple: {
      background: '#e9d5ff',
      text: '#7c3aed',
      value: '#581c87',
    },
    amber: {
      background: '#fef3c7',
      text: '#d97706',
      value: '#92400e',
    },
  };

  const selectedColor = colorStyles[color] || colorStyles.blue;

  return (
    <View style={[styles.container, { backgroundColor: selectedColor.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: selectedColor.text }]}>{title}</Text>
        <Text style={[styles.value, { color: selectedColor.value }]}>{value}</Text>
        {subtitle && (
          <Text style={[styles.subtitle, { color: selectedColor.text }]}>{subtitle}</Text>
        )}
      </View>
      {icon && (
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{icon}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: RADIUS['2xl'],
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  content: {
    flex: 1,
  },
  title: {
    ...TYPOGRAPHY.smallBold,
    marginBottom: SPACING.xs,
  },
  value: {
    ...TYPOGRAPHY.h1,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.xs,
    opacity: 0.8,
  },
  iconContainer: {
    position: 'absolute',
    right: SPACING.md,
    top: SPACING.md,
    opacity: 0.3,
  },
  icon: {
    fontSize: 24,
  },
});

export default StatsCard;
