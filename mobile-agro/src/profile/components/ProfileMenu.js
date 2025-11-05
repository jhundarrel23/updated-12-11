// ProfileMenu.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { IconButton, useTheme } from 'react-native-paper';
import { COLORS } from '../../constants/colors';
import { SPACING, RADIUS } from '../../constants/layout';
import { TYPOGRAPHY } from '../../constants/typography';

const ProfileMenu = ({ onMenuPress }) => {
  const theme = useTheme();

  const menuItems = [
    {
      key: 'edit-profile',
      label: 'Edit Profile',
      subtext: 'Update your personal information',
      icon: 'account-edit',
      color: theme.colors.primary
    },
    {
      key: 'notifications',
      label: 'Notifications',
      subtext: 'Manage notification preferences',
      icon: 'bell',
      color: theme.colors.secondary
    },
    {
      key: 'privacy',
      label: 'Privacy & Security',
      subtext: 'Control your privacy settings',
      icon: 'shield-account',
      color: theme.colors.tertiary
    },
    {
      key: 'help',
      label: 'Help & Support',
      subtext: 'Get help and contact support',
      icon: 'help-circle',
      color: theme.colors.accent
    },
    {
      key: 'about',
      label: 'About',
      subtext: 'App version and information',
      icon: 'information',
      color: COLORS.textSecondary
    },
    {
      key: 'logout',
      label: 'Logout',
      subtext: 'Sign out of your account',
      icon: 'logout',
      color: COLORS.error,
      isDestructive: true
    }
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.menuTitle}>Account</Text>
      
      {menuItems.map((item, index) => (
        <TouchableOpacity
          key={item.key}
          style={[
            styles.menuItem,
            index === menuItems.length - 1 && styles.menuItemLast
          ]}
          onPress={() => onMenuPress(item)}
          activeOpacity={0.7}
        >
          <View style={[styles.menuIcon, { backgroundColor: `${item.color}20` }]}>
            <IconButton
              icon={item.icon}
              size={20}
              iconColor={item.color}
              style={styles.iconButton}
            />
          </View>
          
          <View style={styles.menuContent}>
            <Text style={[
              styles.menuLabel,
              item.isDestructive && styles.destructiveText
            ]}>
              {item.label}
            </Text>
            <Text style={styles.menuSubtext}>{item.subtext}</Text>
          </View>
          
          <IconButton
            icon="chevron-right"
            size={20}
            iconColor={COLORS.textLight}
            style={styles.menuArrow}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS['2xl'],
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  menuTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    fontWeight: '700',
    padding: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuIcon: {
    borderRadius: RADIUS.lg,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  iconButton: {
    margin: 0,
  },
  menuContent: {
    flex: 1,
  },
  menuLabel: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  destructiveText: {
    color: COLORS.error,
  },
  menuSubtext: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
  },
  menuArrow: {
    marginLeft: SPACING.sm,
  },
});

export default ProfileMenu;
