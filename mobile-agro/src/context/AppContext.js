/**
 * Modern App Context with State Management
 * Centralized state management using React Context and modern patterns
 */

import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ApiService from '../services/ApiService';

// Initial state
const initialState = {
  user: null,
  profile: null,
  stats: null,
  loading: {
    user: false,
    profile: false,
    stats: false
  },
  error: null,
  isAuthenticated: false,
  theme: 'light',
  notifications: [],
  settings: {
    notifications: true,
    darkMode: false,
    language: 'en'  
  }
};

// Action types
export const ActionTypes = {
  // User actions
  SET_USER: 'SET_USER',
  SET_PROFILE: 'SET_PROFILE',
  SET_STATS: 'SET_STATS',
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  
  // Auth actions
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGOUT: 'LOGOUT',
  SET_AUTHENTICATED: 'SET_AUTHENTICATED',
  
  // Settings actions
  SET_THEME: 'SET_THEME',
  UPDATE_SETTINGS: 'UPDATE_SETTINGS',
  
  // Notification actions
  ADD_NOTIFICATION: 'ADD_NOTIFICATION',
  REMOVE_NOTIFICATION: 'REMOVE_NOTIFICATION',
  CLEAR_NOTIFICATIONS: 'CLEAR_NOTIFICATIONS'
};

// Reducer function
const appReducer = (state, action) => {
  switch (action.type) {
    case ActionTypes.SET_USER:
      return {
        ...state,
        user: action.payload,
        isAuthenticated: !!action.payload,
        error: null
      };

    case ActionTypes.SET_PROFILE:
      return {
        ...state,
        profile: action.payload,
        error: null
      };

    case ActionTypes.SET_STATS:
      return {
        ...state,
        stats: action.payload,
        error: null
      };

    case ActionTypes.SET_LOADING:
      return {
        ...state,
        loading: {
          ...state.loading,
          [action.payload.key]: action.payload.value
        }
      };

    case ActionTypes.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        loading: {
          user: false,
          profile: false,
          stats: false
        }
      };

    case ActionTypes.CLEAR_ERROR:
      return {
        ...state,
        error: null
      };

    case ActionTypes.LOGIN_SUCCESS:
      return {
        ...state,
        user: action.payload.user,
        isAuthenticated: true,
        error: null
      };

    case ActionTypes.LOGOUT:
      return {
        ...state,
        user: null,
        profile: null,
        stats: null,
        isAuthenticated: false,
        error: null
      };

    case ActionTypes.SET_THEME:
      return {
        ...state,
        theme: action.payload
      };

    case ActionTypes.UPDATE_SETTINGS:
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.payload
        }
      };

    case ActionTypes.ADD_NOTIFICATION:
      return {
        ...state,
        notifications: [...state.notifications, action.payload]
      };

    case ActionTypes.REMOVE_NOTIFICATION:
      return {
        ...state,
        notifications: state.notifications.filter(n => n.id !== action.payload)
      };

    case ActionTypes.CLEAR_NOTIFICATIONS:
      return {
        ...state,
        notifications: []
      };

    default:
      return state;
  }
};

// Create context
const AppContext = createContext();

// Provider component
export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load saved data on app start
  useEffect(() => {
    loadSavedData();
  }, []);

  // Save data when state changes
  useEffect(() => {
    saveData();
  }, [state.user, state.settings, state.theme]);

  const loadSavedData = async () => {
    try {
      const [user, settings, theme] = await Promise.all([
        AsyncStorage.getItem('user'),
        AsyncStorage.getItem('settings'),
        AsyncStorage.getItem('theme')
      ]);

      if (user) {
        dispatch({ type: ActionTypes.SET_USER, payload: JSON.parse(user) });
      }

      if (settings) {
        dispatch({ type: ActionTypes.UPDATE_SETTINGS, payload: JSON.parse(settings) });
      }

      if (theme) {
        dispatch({ type: ActionTypes.SET_THEME, payload: theme });
      }
    } catch (error) {
      console.warn('Failed to load saved data:', error);
    }
  };

  const saveData = async () => {
    try {
      const promises = [];

      if (state.user) {
        promises.push(AsyncStorage.setItem('user', JSON.stringify(state.user)));
      }

      if (state.settings) {
        promises.push(AsyncStorage.setItem('settings', JSON.stringify(state.settings)));
      }

      if (state.theme) {
        promises.push(AsyncStorage.setItem('theme', state.theme));
      }

      await Promise.all(promises);
    } catch (error) {
      console.warn('Failed to save data:', error);
    }
  };

  // Action creators
  const actions = {
    // User actions
    setUser: (user) => dispatch({ type: ActionTypes.SET_USER, payload: user }),
    setProfile: (profile) => dispatch({ type: ActionTypes.SET_PROFILE, payload: profile }),
    setStats: (stats) => dispatch({ type: ActionTypes.SET_STATS, payload: stats }),
    setLoading: (key, value) => dispatch({ type: ActionTypes.SET_LOADING, payload: { key, value } }),
    setError: (error) => dispatch({ type: ActionTypes.SET_ERROR, payload: error }),
    clearError: () => dispatch({ type: ActionTypes.CLEAR_ERROR }),

    // Auth actions
    login: (user) => dispatch({ type: ActionTypes.LOGIN_SUCCESS, payload: { user } }),
    logout: () => dispatch({ type: ActionTypes.LOGOUT }),

    // Settings actions
    setTheme: (theme) => dispatch({ type: ActionTypes.SET_THEME, payload: theme }),
    updateSettings: (settings) => dispatch({ type: ActionTypes.UPDATE_SETTINGS, payload: settings }),

    // Notification actions
    addNotification: (notification) => dispatch({ 
      type: ActionTypes.ADD_NOTIFICATION, 
      payload: { ...notification, id: Date.now() }
    }),
    removeNotification: (id) => dispatch({ type: ActionTypes.REMOVE_NOTIFICATION, payload: id }),
    clearNotifications: () => dispatch({ type: ActionTypes.CLEAR_NOTIFICATIONS })
  };

  const value = {
    ...state,
    ...actions
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

// Custom hook to use context
export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

export default AppContext;
