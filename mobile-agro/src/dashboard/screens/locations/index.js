// src/dashboard/screens/locations/index.js
import React from 'react';
import { 
  View, 
  ScrollView,
  StyleSheet
} from 'react-native';
import { useTheme, IconButton, Text, Card } from 'react-native-paper';

/**
 * Locations Screen
 * Shows barangays and locations
 */
const LocationsScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      {canGoBack && (
        <View style={styles.headerBar}>
          <IconButton
            icon="arrow-left"
            size={24}
            onPress={onNavigateBack}
            iconColor={theme.colors.onSurface}
          />
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Locations & Barangays
          </Text>
        </View>
      )}

      <ScrollView style={styles.scrollView}>
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text style={[styles.text, { color: theme.colors.onSurface }]}>
              Locations feature coming soon...
            </Text>
          </Card.Content>
        </Card>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  scrollView: {
    flex: 1,
  },
  card: {
    margin: 16,
    elevation: 2,
  },
  text: {
    fontSize: 16,
    textAlign: 'center',
    padding: 16,
  },
});

export default LocationsScreen;

