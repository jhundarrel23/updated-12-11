/**
 * Modern Theme System
 * Comprehensive theme management with light/dark modes and custom colors
 */

import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

// Custom color palette
const colors = {
  // Primary colors
  primary: '#667eea',
  primaryVariant: '#764ba2',
  secondary: '#43e97b',
  secondaryVariant: '#38f9d7',
  
  // Status colors
  success: '#4caf50',
  warning: '#ff9800',
  error: '#f44336',
  info: '#2196f3',
  
  // Gradient colors
  gradients: {
    primary: ['#667eea', '#764ba2'],
    success: ['#4facfe', '#00f2fe'],
    warning: ['#fa709a', '#fee140'],
    info: ['#43e97b', '#38f9d7'],
    dark: ['#2c3e50', '#34495e'],
    light: ['#f8f9fa', '#e9ecef']
  },
  
  // Neutral colors
  neutral: {
    50: '#f8f9fa',
    100: '#e9ecef',
    200: '#dee2e6',
    300: '#ced4da',
    400: '#adb5bd',
    500: '#6c757d',
    600: '#495057',
    700: '#343a40',
    800: '#212529',
    900: '#1a1a1a'
  }
};

// Light theme
export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    primaryContainer: colors.primaryVariant,
    secondary: colors.secondary,
    secondaryContainer: colors.secondaryVariant,
    surface: '#ffffff',
    surfaceVariant: colors.neutral[100],
    background: colors.neutral[50],
    error: colors.error,
    onPrimary: '#ffffff',
    onSecondary: '#ffffff',
    onSurface: colors.neutral[800],
    onSurfaceVariant: colors.neutral[600],
    onBackground: colors.neutral[800],
    outline: colors.neutral[300],
    outlineVariant: colors.neutral[200],
    
    // Custom colors
    success: colors.success,
    warning: colors.warning,
    info: colors.info,
    gradients: colors.gradients,
    neutral: colors.neutral,
  },
  roundness: 12,
  animation: {
    scale: 1.0,
  }
};

// Dark theme
export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: colors.primary,
    primaryContainer: colors.primaryVariant,
    secondary: colors.secondary,
    secondaryContainer: colors.secondaryVariant,
    surface: colors.neutral[800],
    surfaceVariant: colors.neutral[700],
    background: colors.neutral[900],
    error: colors.error,
    onPrimary: '#ffffff',
    onSecondary: '#ffffff',
    onSurface: colors.neutral[100],
    onSurfaceVariant: colors.neutral[300],
    onBackground: colors.neutral[100],
    outline: colors.neutral[600],
    outlineVariant: colors.neutral[700],
    
    // Custom colors
    success: colors.success,
    warning: colors.warning,
    info: colors.info,
    gradients: colors.gradients,
    neutral: colors.neutral,
  },
  roundness: 12,
  animation: {
    scale: 1.0,
  }
};

// Theme configuration
export const themeConfig = {
  light: lightTheme,
  dark: darkTheme,
  default: 'light'
};

// Theme utilities
export const getTheme = (themeName = 'light') => {
  return themeConfig[themeName] || themeConfig.light;
};

// Color utilities
export const getColor = (theme, colorPath) => {
  const paths = colorPath.split('.');
  let color = theme.colors;
  
  for (const path of paths) {
    color = color[path];
    if (!color) break;
  }
  
  return color || theme.colors.primary;
};

// Gradient utilities
export const getGradient = (theme, gradientName) => {
  return theme.colors.gradients[gradientName] || theme.colors.gradients.primary;
};

// Typography system
export const typography = {
  // Headings
  h1: {
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 40,
  },
  h2: {
    fontSize: 28,
    fontWeight: 'bold',
    lineHeight: 36,
  },
  h3: {
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 32,
  },
  h4: {
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 28,
  },
  h5: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
  },
  h6: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  
  // Body text
  body1: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  body2: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  
  // Caption
  caption: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  
  // Button text
  button: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    textTransform: 'uppercase',
  },
  
  // Overline
  overline: {
    fontSize: 10,
    fontWeight: '500',
    lineHeight: 16,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  }
};

// Spacing system
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

// Border radius system
export const borderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

// Shadow system
export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 16,
  },
};

// Animation durations
export const animations = {
  fast: 150,
  normal: 300,
  slow: 500,
  slower: 800,
};

// Easing functions
export const easing = {
  linear: 'linear',
  ease: 'ease',
  easeIn: 'ease-in',
  easeOut: 'ease-out',
  easeInOut: 'ease-in-out',
};

export default {
  lightTheme,
  darkTheme,
  themeConfig,
  getTheme,
  getColor,
  getGradient,
  typography,
  spacing,
  borderRadius,
  shadows,
  animations,
  easing,
};
