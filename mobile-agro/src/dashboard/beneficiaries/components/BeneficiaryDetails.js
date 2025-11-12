// src/dashboard/beneficiaries/components/BeneficiaryDetails.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useBeneficiariesData } from '../hooks/useBeneficiariesData';

const BeneficiaryDetails = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { beneficiaryId } = route.params;
  const { getBeneficiaryDetails } = useBeneficiariesData();
  
  const [beneficiary, setBeneficiary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadBeneficiaryDetails();
  }, [beneficiaryId]);

  const loadBeneficiaryDetails = async () => {
    try {
      setLoading(true);
      const data = await getBeneficiaryDetails(beneficiaryId);
      setBeneficiary(data);
    } catch (err) {
      setError('Failed to load beneficiary details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Loading details...</Text>
      </View>
    );
  }

  if (error || !beneficiary) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>⚠️ {error || 'Beneficiary not found'}</Text>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const fullName = [
    beneficiary.fname,
    beneficiary.mname,
    beneficiary.lname,
    beneficiary.extension_name,
  ]
    .filter(Boolean)
    .join(' ');

  const detail = beneficiary.beneficiary_detail || {};

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Beneficiary Details</Text>
      </View>

      {/* Profile Section */}
      <View style={styles.profileSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {beneficiary.fname?.charAt(0)}{beneficiary.lname?.charAt(0)}
          </Text>
        </View>
        <Text style={styles.profileName}>{fullName}</Text>
        <Text style={styles.profileRsbsa}>{detail.rsbsa_number || 'Not Assigned'}</Text>
        <View style={[styles.statusBadge, beneficiary.status === 'active' ? styles.statusActive : styles.statusInactive]}>
          <Text style={styles.statusText}>{beneficiary.status || 'Unknown'}</Text>
        </View>
      </View>

      {/* Personal Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>
        <DetailRow label="Contact Number" value={detail.contact_number} />
        <DetailRow label="Emergency Contact" value={detail.emergency_contact_number} />
        <DetailRow label="Birth Date" value={detail.birth_date} />
        <DetailRow label="Place of Birth" value={detail.place_of_birth} />
        <DetailRow label="Sex" value={detail.sex} />
        <DetailRow label="Civil Status" value={detail.civil_status} />
        <DetailRow label="Religion" value={detail.religion} />
        <DetailRow label="Education" value={detail.highest_education} />
      </View>

      {/* Address Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Address</Text>
        <DetailRow label="Barangay" value={detail.barangay} />
        <DetailRow label="Municipality" value={detail.municipality} />
        <DetailRow label="Province" value={detail.province} />
        <DetailRow label="Region" value={detail.region} />
      </View>

      {/* Additional Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Additional Information</Text>
        <DetailRow label="PWD" value={detail.is_pwd ? 'Yes' : 'No'} />
        <DetailRow label="Has Government ID" value={detail.has_government_id} />
        <DetailRow label="ID Type" value={detail.gov_id_type} />
        <DetailRow label="ID Number" value={detail.gov_id_number} />
        <DetailRow label="Association Member" value={detail.is_association_member} />
        <DetailRow label="Association Name" value={detail.association_name} />
      </View>
    </ScrollView>
  );
};

const DetailRow = ({ label, value }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}:</Text>
    <Text style={styles.detailValue}>{value || 'N/A'}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F7FA',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 16,
    color: '#F44336',
    textAlign: 'center',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backIcon: {
    fontSize: 24,
    marginRight: 16,
    color: '#1A1A1A',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  profileSection: {
    backgroundColor: '#fff',
    alignItems: 'center',
    padding: 24,
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  profileRsbsa: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: '#E8F5E9',
  },
  statusInactive: {
    backgroundColor: '#FFF3E0',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4CAF50',
    textTransform: 'capitalize',
  },
  section: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  detailLabel: {
    flex: 1,
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  detailValue: {
    flex: 1,
    fontSize: 14,
    color: '#1A1A1A',
    textAlign: 'right',
  },
});

export default BeneficiaryDetails;