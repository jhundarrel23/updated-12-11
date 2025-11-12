// src/dashboard/screens/programs/components/UnclaimItemDialog.js
import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { 
  Portal, 
  Dialog, 
  Button, 
  Text, 
  TextInput,
  RadioButton,
  useTheme 
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useDistribution from '../hooks/useDistribution';

const UNCLAIM_REASONS = [
  { value: 'beneficiary_absent', label: 'Beneficiary not present' },
  { value: 'wrong_address', label: 'Wrong address/location' },
  { value: 'beneficiary_refused', label: 'Beneficiary refused item' },
  { value: 'item_damaged', label: 'Item damaged/defective' },
  { value: 'incomplete_documents', label: 'Incomplete documents' },
  { value: 'other', label: 'Other reason' },
];

const UnclaimItemDialog = ({ visible, item, onDismiss, onSuccess }) => {
  const theme = useTheme();
  const { submitting, unclaimItem } = useDistribution();
  
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');

  const handleUnclaim = async () => {
    const reason = selectedReason === 'other' 
      ? customReason 
      : UNCLAIM_REASONS.find(r => r.value === selectedReason)?.label;

    if (!reason || reason.trim() === '') {
      alert('Please provide a reason');
      return;
    }

    const result = await unclaimItem(item.id, reason);

    if (result.success) {
      setSelectedReason('');
      setCustomReason('');
      onSuccess?.();
      onDismiss();
    }
  };

  const handleDismiss = () => {
    if (!submitting) {
      setSelectedReason('');
      setCustomReason('');
      onDismiss();
    }
  };

  return (
    <Portal>
      <Dialog 
        visible={visible} 
        onDismiss={handleDismiss}
        style={{ maxHeight: '80%' }}
      >
        <Dialog.Title>
          <View style={styles.titleContainer}>
            <MaterialCommunityIcons 
              name="close-circle" 
              size={24} 
              color={theme.colors.error} 
            />
            <Text style={styles.titleText}>Mark as Unclaimed</Text>
          </View>
        </Dialog.Title>

        <Dialog.Content>
          <Text variant="bodyMedium" style={{ marginBottom: 16 }}>
            Item: <Text style={{ fontWeight: 'bold' }}>{item?.item_name}</Text>
          </Text>

          <Text variant="titleSmall" style={{ marginBottom: 8 }}>
            Reason for marking as unclaimed:
          </Text>

          <RadioButton.Group 
            onValueChange={setSelectedReason} 
            value={selectedReason}
          >
            {UNCLAIM_REASONS.map((reason) => (
              <View key={reason.value} style={styles.radioItem}>
                <RadioButton.Android value={reason.value} />
                <Text 
                  style={styles.radioLabel}
                  onPress={() => setSelectedReason(reason.value)}
                >
                  {reason.label}
                </Text>
              </View>
            ))}
          </RadioButton.Group>

          {selectedReason === 'other' && (
            <TextInput
              mode="outlined"
              label="Specify reason"
              placeholder="Please provide details..."
              value={customReason}
              onChangeText={setCustomReason}
              multiline
              numberOfLines={3}
              style={{ marginTop: 12 }}
            />
          )}
        </Dialog.Content>

        <Dialog.Actions>
          <Button 
            onPress={handleDismiss} 
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button 
            mode="contained"
            onPress={handleUnclaim}
            disabled={submitting || !selectedReason || (selectedReason === 'other' && !customReason.trim())}
            loading={submitting}
          >
            Confirm
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
};

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  radioLabel: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
});

export default UnclaimItemDialog;