/**
 * Modern Loading Spinner Component
 * Beautiful loading animations with customizable styles
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Dimensions
} from 'react-native';
import { ActivityIndicator, useTheme } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const LoadingSpinner = ({
  size = 'large',
  color,
  style,
  text,
  gradient = false,
  gradientColors = ['#667eea', '#764ba2'],
  overlay = false,
  ...props
}) => {
  const theme = useTheme();
  const spinValue = useRef(new Animated.Value(0)).current;
  const pulseValue = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Spinning animation
    const spinAnimation = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      })
    );

    // Pulsing animation
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseValue, {
          toValue: 1.2,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseValue, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        })
      ])
    );

    spinAnimation.start();
    pulseAnimation.start();

    return () => {
      spinAnimation.stop();
      pulseAnimation.stop();
    };
  }, []);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const spinnerStyle = [
    styles.spinner,
    {
      transform: [{ rotate: spin }, { scale: pulseValue }],
    },
    style
  ];

  const containerStyle = [
    styles.container,
    overlay && styles.overlay,
    style
  ];

  const spinnerColor = color || theme.colors.primary;

  if (gradient) {
    return (
      <View style={containerStyle}>
        <LinearGradient
          colors={gradientColors}
          style={styles.gradientContainer}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Animated.View style={spinnerStyle}>
            <ActivityIndicator size={size} color="white" />
          </Animated.View>
          {text && (
            <Animated.Text style={[styles.text, { color: 'white' }]}>
              {text}
            </Animated.Text>
          )}
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={containerStyle}>
      <Animated.View style={spinnerStyle}>
        <ActivityIndicator size={size} color={spinnerColor} />
      </Animated.View>
      {text && (
        <Animated.Text style={[styles.text, { color: theme.colors.onSurface }]}>
          {text}
        </Animated.Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 1000,
  },
  spinner: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradientContainer: {
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
});

export default LoadingSpinner;
