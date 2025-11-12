// src/dashboard/screens/programs/components/SimpleSignaturePad.js
import React, { useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Button, useTheme, Text } from 'react-native-paper';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Svg, { Path } from 'react-native-svg';
import ViewShot from 'react-native-view-shot';

const SimpleSignaturePad = ({ onSave, onClear, onDrawingStart, onDrawingEnd }) => {
  const theme = useTheme();
  const viewShotRef = useRef(null);
  const [paths, setPaths] = useState([]);
  const [currentPath, setCurrentPath] = useState('');

  // Gesture handler for drawing
  const pan = Gesture.Pan()
    .onStart((event) => {
      // Notify parent that drawing started (disable scroll)
      onDrawingStart?.();
      // Start a new path
      setCurrentPath(`M ${event.x},${event.y}`);
    })
    .onUpdate((event) => {
      // Continue the path
      setCurrentPath((prev) => `${prev} L ${event.x},${event.y}`);
    })
    .onEnd(() => {
      // Save the completed path
      if (currentPath) {
        setPaths((prev) => [...prev, currentPath]);
        setCurrentPath('');
      }
      // Notify parent that drawing ended (enable scroll)
      onDrawingEnd?.();
    })
    .runOnJS(true);

  const handleClear = () => {
    setPaths([]);
    setCurrentPath('');
    onClear?.();
  };

  const handleSave = async () => {
    if (paths.length === 0) {
      alert('Please provide a signature first');
      return;
    }

    try {
      // Capture the signature as base64
      const uri = await viewShotRef.current.capture();
      
      // Ensure proper data URI format
      let base64 = uri;
      if (!uri.startsWith('data:image')) {
        base64 = `data:image/png;base64,${uri}`;
      }
      
      onSave?.(base64);
    } catch (error) {
      console.error('Error capturing signature:', error);
      alert('Failed to capture signature');
    }
  };

  return (
    <View style={styles.container}>
      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}>
        Sign inside the box below
      </Text>
      
      <GestureHandlerRootView style={styles.gestureRoot}>
        <ViewShot 
          ref={viewShotRef} 
          options={{ format: 'png', quality: 0.9, result: 'base64' }}
          style={styles.viewShot}
        >
          <GestureDetector gesture={pan}>
            <View style={[styles.canvas, { borderColor: theme.colors.outline }]}>
              <Svg style={styles.svg}>
                {/* Render saved paths */}
                {paths.map((path, index) => (
                  <Path
                    key={`path-${index}`}
                    d={path}
                    stroke={theme.colors.onSurface}
                    strokeWidth={3}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {/* Render current drawing path */}
                {currentPath && (
                  <Path
                    d={currentPath}
                    stroke={theme.colors.primary}
                    strokeWidth={3}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </Svg>
              
              {/* Show hint when empty */}
              {paths.length === 0 && !currentPath && (
                <View style={styles.hintContainer}>
                  <Text style={{ color: theme.colors.onSurfaceVariant, opacity: 0.5 }}>
                    Draw your signature here
                  </Text>
                </View>
              )}
            </View>
          </GestureDetector>
        </ViewShot>
      </GestureHandlerRootView>

      <View style={styles.buttonRow}>
        <Button
          mode="outlined"
          icon="eraser"
          onPress={handleClear}
          style={[styles.button, { marginRight: 8 }]}
          disabled={paths.length === 0}
        >
          Clear
        </Button>
        <Button
          mode="contained"
          icon="content-save"
          onPress={handleSave}
          style={styles.button}
          disabled={paths.length === 0}
        >
          Save
        </Button>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  gestureRoot: {
    width: '100%',
  },
  viewShot: {
    width: '100%',
  },
  canvas: {
    width: '100%',
    height: 250,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 8,
    backgroundColor: '#fff',
    position: 'relative',
  },
  svg: {
    flex: 1,
  },
  hintContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  button: {
    flex: 1,
    borderRadius: 8,
  },
});

export default SimpleSignaturePad;