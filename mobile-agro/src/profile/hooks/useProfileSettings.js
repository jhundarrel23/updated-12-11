// useProfileSettings.js
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const useProfileSettings = () => {
  const [settings, setSettings] = useState({
    notifications: true,
    darkMode: false,
    language: 'en',
    biometricAuth: false,
    autoSync: true,
    dataUsage: 'wifi', // 'wifi', 'cellular', 'always'
    theme: 'system' // 'light', 'dark', 'system'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load settings from AsyncStorage on mount
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const savedSettings = await AsyncStorage.getItem('profileSettings');
      if (savedSettings) {
        setSettings(JSON.parse(savedSettings));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const saveSettings = async (newSettings) => {
    try {
      setLoading(true);
      setError(null);

      const updatedSettings = { ...settings, ...newSettings };
      await AsyncStorage.setItem('profileSettings', JSON.stringify(updatedSettings));
      setSettings(updatedSettings);

      return {
        success: true,
        data: updatedSettings
      };
    } catch (error) {
      console.error('Error saving settings:', error);
      setError(error.message || 'Failed to save settings');
      
      return {
        success: false,
        error: error.message || 'Failed to save settings'
      };
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (newSettings) => {
    return await saveSettings(newSettings);
  };

  const resetSettings = async () => {
    try {
      setLoading(true);
      setError(null);

      const defaultSettings = {
        notifications: true,
        darkMode: false,
        language: 'en',
        biometricAuth: false,
        autoSync: true,
        dataUsage: 'wifi',
        theme: 'system'
      };

      await AsyncStorage.setItem('profileSettings', JSON.stringify(defaultSettings));
      setSettings(defaultSettings);

      return {
        success: true,
        data: defaultSettings
      };
    } catch (error) {
      console.error('Error resetting settings:', error);
      setError(error.message || 'Failed to reset settings');
      
      return {
        success: false,
        error: error.message || 'Failed to reset settings'
      };
    } finally {
      setLoading(false);
    }
  };

  const clearError = () => setError(null);

  return {
    settings,
    loading,
    error,
    updateSettings,
    saveSettings,
    resetSettings,
    clearError
  };
};

export default useProfileSettings;
