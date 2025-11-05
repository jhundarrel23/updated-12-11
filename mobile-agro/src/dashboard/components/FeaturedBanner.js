import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Title, Paragraph, Button, useTheme } from 'react-native-paper';

const FeaturedBanner = ({ 
  title = "Today's Progress", 
  subtitle = "Quick Stats", 
  description = "12 distributions completed", 
  buttonText = "View Details",
  onPress = () => {},
  icon = "📊"
}) => {
  const theme = useTheme();
  
  return (
    <Card style={[styles.container, { backgroundColor: theme.colors.primary }]}>
      <Card.Content style={styles.content}>
        <Paragraph style={styles.subtitle}>{subtitle}</Paragraph>
        <Title style={styles.title}>{title}</Title>
        <Paragraph style={styles.description}>{description}</Paragraph>
        <Button 
          mode="contained" 
          onPress={onPress}
          style={styles.button}
          labelStyle={styles.buttonText}
        >
          {buttonText}
        </Button>
      </Card.Content>
      <View style={styles.iconContainer}>
        <Title style={styles.icon}>{icon}</Title>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 12,
    position: 'relative',
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  content: {
    position: 'relative',
    zIndex: 10,
  },
  subtitle: {
    color: 'white',
    opacity: 0.9,
    marginBottom: 4,
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: 'white',
    marginBottom: 12,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  description: {
    color: 'white',
    opacity: 0.9,
    marginBottom: 16,
    fontSize: 14,
  },
  button: {
    backgroundColor: 'white',
    alignSelf: 'flex-start',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  buttonText: {
    color: '#d97706',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  iconContainer: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    opacity: 0.2,
  },
  icon: {
    fontSize: 48,
    color: 'white',
  },
});

export default FeaturedBanner;
