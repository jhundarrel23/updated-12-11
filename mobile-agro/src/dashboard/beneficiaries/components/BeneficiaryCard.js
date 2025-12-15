// src/dashboard/beneficiaries/components/BeneficiaryCard.js
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const BeneficiaryCard = ({ beneficiary }) => {
  const navigation = useNavigation();

  const handlePress = () => {
    // Navigate to beneficiary details screen
    navigation.navigate('BeneficiaryDetails', { 
      beneficiaryId: beneficiary.id 
    });
  };

  const fullName = [
    beneficiary.fname,
    beneficiary.mname,
    beneficiary.lname,
    beneficiary.extension_name,
  ]
    .filter(Boolean)
    .join(' ');

  const initials = `${beneficiary.fname?.charAt(0) || '?'}${beneficiary.lname?.charAt(0) || ''}`;

  const rsbsaNumber = beneficiary.beneficiary_detail?.rsbsa_number || 'Not Assigned';
  const barangay = beneficiary.beneficiary_detail?.barangay || 'N/A';
  const contact = beneficiary.beneficiary_detail?.contact_number || 'N/A';
  const status = beneficiary.status || 'unknown';

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      {/* Header with Avatar and Name */}
      <View style={styles.header}>
        <View style={[styles.avatar, status === 'active' ? styles.avatarActive : styles.avatarInactive]}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        
        <View style={styles.headerInfo}>
          <Text style={styles.name} numberOfLines={1}>
            {fullName}
          </Text>
          <Text style={styles.rsbsa} numberOfLines={1}>
            {rsbsaNumber}
          </Text>
        </View>

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            status === 'active' ? styles.statusActive : styles.statusInactive,
          ]}
        >
          <View
            style={[
              styles.statusDot,
              status === 'active' ? styles.statusDotActive : styles.statusDotInactive,
            ]}
          />
          <Text style={styles.statusText}>
            {status === 'active' ? 'Active' : 'Inactive'}
          </Text>
        </View>
      </View>

      {/* Details Section */}
      <View style={styles.detailsContainer}>
        <View style={styles.detailRow}>
          <MaterialCommunityIcons name="map-marker" size={18} color="#64748b" style={styles.detailIcon} />
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>Barangay</Text>
            <Text style={styles.detailValue}>{barangay}</Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <MaterialCommunityIcons name="phone" size={18} color="#64748b" style={styles.detailIcon} />
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>Contact</Text>
            <Text style={styles.detailValue}>{contact}</Text>
          </View>
        </View>
      </View>

      {/* Footer - View Details Link */}
      <View style={styles.footer}>
        <Text style={styles.viewDetailsText}>View Full Profile →</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarActive: {
    backgroundColor: '#E8F5E9',
  },
  avatarInactive: {
    backgroundColor: '#FFF3E0',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  headerInfo: {
    flex: 1,
    marginRight: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  rsbsa: {
    fontSize: 13,
    color: '#666',
    fontFamily: 'monospace',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: '#E8F5E9',
  },
  statusInactive: {
    backgroundColor: '#FFF3E0',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusDotActive: {
    backgroundColor: '#4CAF50',
  },
  statusDotInactive: {
    backgroundColor: '#FF9800',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4CAF50',
  },
  detailsContainer: {
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIcon: {
    marginRight: 12,
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    color: '#999',
    textTransform: 'uppercase',
    marginBottom: 2,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 14,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  footer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  viewDetailsText: {
    fontSize: 13,
    color: '#2196F3',
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default BeneficiaryCard;