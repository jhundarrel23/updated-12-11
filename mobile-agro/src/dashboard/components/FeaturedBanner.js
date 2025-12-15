import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Title, Paragraph, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const FeaturedBanner = ({ 
  title, 
  subtitle, 
  description, 
  buttonText,
  onPress,
  icon
}) => {
  return (
    <Card style={styles.container}>
      <LinearGradient
        colors={['#10b981', '#14b8a6', '#3b82f6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        {/* Decorative circles */}
        <View style={styles.circle1} />
        <View style={styles.circle2} />
        
        <Card.Content style={styles.content}>
          {/* Subtitle badge */}
          {subtitle && (
            <View style={styles.badge}>
              <View style={styles.badgeDot} />
              <Paragraph style={styles.subtitle}>{subtitle}</Paragraph>
            </View>
          )}
          
          {/* Title */}
          {title && (
            <Title style={styles.title}>{title}</Title>
          )}
          
          {/* Description */}
          {description && (
            <Paragraph style={styles.description}>{description}</Paragraph>
          )}
          
          {/* Button */}
          {buttonText && onPress && (
            <Button 
              mode="contained" 
              onPress={onPress}
              style={styles.button}
              labelStyle={styles.buttonText}
              contentStyle={styles.buttonContent}
              icon="arrow-right"
            >
              {buttonText}
            </Button>
          )}
        </Card.Content>
        
        {/* Floating icon */}
        {icon && (
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons name={icon} size={80} color="white" style={styles.icon} />
          </View>
        )}
      </LinearGradient>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 12,
    overflow: 'hidden',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    borderRadius: 24,
  },
  gradient: {
    position: 'relative',
    overflow: 'hidden',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  circle1: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  circle2: {
    position: 'absolute',
    bottom: -40,
    left: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  content: {
    position: 'relative',
    zIndex: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  badgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'white',
    marginRight: 8,
  },
  subtitle: {
    color: 'white',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    margin: 0,
  },
  title: {
    color: 'white',
    marginBottom: 12,
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 38,
  },
  description: {
    color: 'white',
    opacity: 0.95,
    marginBottom: 20,
    fontSize: 15,
    lineHeight: 22,
  },
  button: {
    backgroundColor: 'white',
    alignSelf: 'flex-start',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    borderRadius: 12,
  },
  buttonContent: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  buttonText: {
    color: '#10b981',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  iconContainer: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    opacity: 0.2,
  },
  icon: {
    opacity: 1,
  },
});

export default FeaturedBanner;