// src/dashboard/hooks/useNotificationBadge.js
import { useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import axiosInstance from '../../api/axiosInstance';

// Try to import expo-av and expo-haptics, but handle gracefully if not available
let Audio = null;
let Haptics = null;
try {
  Audio = require('expo-av').Audio;
} catch (error) {
  console.log('expo-av not available, using fallback sound method');
}

try {
  Haptics = require('expo-haptics');
} catch (error) {
  console.log('expo-haptics not available');
}

/**
 * Hook to manage notification badge count and sound notifications
 * - Fetches unread notification count
 * - Plays sound when new notifications arrive
 * - Updates badge count in real-time
 */
export const useNotificationBadge = (userRole = 'coordinator') => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const previousCountRef = useRef(0);
  const soundRef = useRef(null);

  // Initialize sound
  useEffect(() => {
    const initializeSound = async () => {
      if (!Audio) {
        console.log('Audio not available, skipping sound initialization');
        return;
      }

      try {
        // Set audio mode for notifications
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
        });

        // Create a simple beep sound using Web Audio API or system sound
        // For now, we'll use a programmatic approach
        console.log('🔔 Sound system initialized');
      } catch (error) {
        console.log('Could not initialize sound:', error);
      }
    };

    initializeSound();
  }, []);

  // Play notification sound
  const playNotificationSound = async () => {
    try {
      if (Audio && soundRef.current) {
        await soundRef.current.replayAsync();
      } else {
        // Fallback: Use Web Audio API for browser-like beep
        if (Platform.OS === 'web') {
          // Web Audio API beep
          const audioContext = new (window.AudioContext || window.webkitAudioContext)();
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();
          
          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);
          
          oscillator.frequency.value = 800; // Beep frequency
          oscillator.type = 'sine';
          
          gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
          
          oscillator.start(audioContext.currentTime);
          oscillator.stop(audioContext.currentTime + 0.3);
        } else {
          // For native, use haptic feedback if available
          if (Haptics) {
            try {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (error) {
              console.log('Could not trigger haptic feedback:', error);
            }
          }
          console.log('🔔 New notification!');
        }
      }
    } catch (error) {
      console.log('Could not play notification sound:', error);
    }
  };

  // Fetch unread count
  const fetchUnreadCount = async () => {
    try {
      const endpoint = userRole === 'coordinator' 
        ? '/api/notifications/coordinator/unread-count'
        : '/api/notifications/unread-count';
      
      const response = await axiosInstance.get(endpoint);
      
      if (response.data.success) {
        const newCount = response.data.unread_count || 0;
        const previousCount = previousCountRef.current;
        
        // Update count
        setUnreadCount(newCount);
        previousCountRef.current = newCount;
        
        // Play sound if count increased (new notification)
        if (newCount > previousCount && previousCount > 0) {
          playNotificationSound();
        }
        
        return newCount;
      }
    } catch (error) {
      console.error('Error fetching unread count:', error);
    } finally {
      setLoading(false);
    }
    return 0;
  };

    // Initial fetch and setup polling
  useEffect(() => {
    if (!userRole) return;

    // Initial fetch
    fetchUnreadCount();

    // Poll every 10 seconds for unread count (matches web version - lighter request, more frequent)
    const interval = setInterval(() => {
      fetchUnreadCount();
    }, 10000); // 10 seconds - matches web version

    return () => clearInterval(interval);
  }, [userRole]);

  return {
    unreadCount,
    loading,
    refreshCount: fetchUnreadCount
  };
};

