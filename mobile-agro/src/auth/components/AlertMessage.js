import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';

export const AlertMessage = ({ type, message }) => {
  if (!message) return null;

  const isError = type === 'error';
  const bgColor = isError ? '#fef2f2' : '#f0fdf4';
  const borderColor = isError ? '#fecaca' : '#bbf7d0';
  const textColor = isError ? '#b91c1c' : '#166534';
  const icon = isError ? 'alert-circle' : 'check-circle';

  return (
    <View style={[styles.container, { backgroundColor: bgColor, borderColor }]}>
      <Feather name={icon} size={18} color={textColor} />
      <Text style={[styles.text, { color: textColor }]}>
        {message}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
    gap: 12,
  },
  text: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
});