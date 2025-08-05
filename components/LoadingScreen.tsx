import React from 'react';
import { ActivityIndicator, Dimensions, StyleSheet, Text, View } from 'react-native';

const { width: screenWidth } = Dimensions.get('window');

// Responsive font size helper
const scaleFont = (size: number) => {
  if (screenWidth <= 350) return size * 0.85; // iPhone SE and similar
  if (screenWidth <= 390) return size * 0.93; // iPhone 12/13 mini
  return size;
};

interface LoadingScreenProps {
  message?: string;
  size?: 'small' | 'large';
  color?: string;
}

export default function LoadingScreen({ 
  message = "Loading...", 
  size = 'large',
  color = '#FF4B2B'
}: LoadingScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <ActivityIndicator size={size} color={color} />
        <Text style={styles.message}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    padding: 24,
  },
  message: {
    fontSize: scaleFont(16),
    color: '#6c757d',
    marginTop: 16,
    textAlign: 'center',
  },
}); 