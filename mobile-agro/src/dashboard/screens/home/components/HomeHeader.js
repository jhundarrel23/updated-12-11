import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Title, Paragraph, Avatar, IconButton, useTheme } from 'react-native-paper';

export const HomeHeader = ({ user, onNavigate }) => {
  const theme = useTheme();

  const getUserInitials = () => {
    if (user?.fname && user?.lname) {
      return `${user.fname[0]}${user.lname[0]}`.toUpperCase();
    }
    return 'U';
  };

  return (
    <Card style={[styles.header, { backgroundColor: theme.colors.surface }]}>
      <Card.Content>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <Title style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
              Distribution Dashboard
            </Title>
            <View style={styles.locationContainer}>
              <IconButton
                icon="map-marker"
                size={16}
                iconColor={theme.colors.onSurfaceVariant}
                style={styles.locationIcon}
              />
              <Paragraph style={[styles.locationText, { color: theme.colors.onSurfaceVariant }]}>
                {user?.sector?.sector_name || 'All Sectors'}
              </Paragraph>
            </View>
          </View>
          <TouchableOpacity onPress={() => onNavigate('profile')}>
            <Avatar.Text 
              size={48} 
              label={getUserInitials()} 
              style={{ backgroundColor: theme.colors.primary }}
            />
          </TouchableOpacity>
        </View>
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  header: {
    margin: 16,
    marginBottom: 8,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -8,
  },
  locationIcon: {
    margin: 0,
  },
  locationText: {
    fontSize: 14,
    marginLeft: -4,
  },
});

export default HomeHeader;