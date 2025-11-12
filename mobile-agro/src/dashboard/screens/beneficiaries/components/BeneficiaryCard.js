// src/dashboard/screens/beneficiaries/components/BeneficiaryCard.js
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Text, useTheme, Avatar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

/**
 * BeneficiaryCard Component - Compact Horizontal Design
 * Space-efficient layout with info displayed horizontally
 * @param {object} beneficiary - Beneficiary data object
 * @param {function} onPress - Callback when card is pressed
 */
const BeneficiaryCard = ({ beneficiary, onPress }) => {
  const theme = useTheme();

  // Get initials for avatar
  const getInitials = (name) => {
    if (!name) return 'NA';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <Card 
      style={[styles.card, { backgroundColor: theme.colors.surface }]}
      onPress={() => onPress(beneficiary)}
      mode="elevated"
    >
      <Card.Content style={styles.cardContent}>
        {/* Header with Avatar and Name */}
        <View style={styles.header}>
          <Avatar.Text 
            size={40} 
            label={getInitials(beneficiary.name)}
            style={{ backgroundColor: theme.colors.primaryContainer }}
            labelStyle={{ color: theme.colors.onPrimaryContainer, fontSize: 14 }}
          />
          <View style={styles.headerText}>
            <Text 
              variant="titleSmall" 
              style={[styles.name, { color: theme.colors.onSurface }]}
              numberOfLines={1}
            >
              {beneficiary.name}
            </Text>
            <Text 
              variant="bodySmall" 
              style={{ color: theme.colors.primary, fontWeight: '500' }}
              numberOfLines={1}
            >
              {beneficiary.rsbsa_number || 'No RSBSA'}
            </Text>
          </View>
        </View>

        {/* Horizontal Info Row */}
        <View style={styles.infoRow}>
          {/* Location */}
          <View style={styles.infoItem}>
            <MaterialCommunityIcons 
              name="map-marker" 
              size={16} 
              color={theme.colors.primary} 
            />
            <Text 
              variant="bodySmall" 
              style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}
              numberOfLines={1}
            >
              {beneficiary.barangay}
            </Text>
          </View>

          {/* Contact Number */}
          {beneficiary.contact_number && beneficiary.contact_number !== 'N/A' && (
            <>
              <View style={[styles.separator, { backgroundColor: theme.colors.outlineVariant }]} />
              <View style={styles.infoItem}>
                <MaterialCommunityIcons 
                  name="phone" 
                  size={16} 
                  color={theme.colors.primary} 
                />
                <Text 
                  variant="bodySmall" 
                  style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}
                  numberOfLines={1}
                >
                  {beneficiary.contact_number}
                </Text>
              </View>
            </>
          )}

          {/* Farm Area */}
          {beneficiary.farm_area > 0 && (
            <>
              <View style={[styles.separator, { backgroundColor: theme.colors.outlineVariant }]} />
              <View style={styles.infoItem}>
                <MaterialCommunityIcons 
                  name="map" 
                  size={16} 
                  color={theme.colors.primary} 
                />
                <Text 
                  variant="bodySmall" 
                  style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}
                  numberOfLines={1}
                >
                  {beneficiary.farm_area} ha
                </Text>
              </View>
            </>
          )}
        </View>
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 6,
    elevation: 2,
    borderRadius: 12,
  },
  cardContent: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  headerText: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontWeight: '700',
    marginBottom: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  infoText: {
    fontWeight: '500',
    flexShrink: 1,
  },
  separator: {
    width: 1,
    height: 12,
  },
});

export default BeneficiaryCard;