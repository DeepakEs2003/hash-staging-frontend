import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Platform, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';

interface FloatingCameraButtonProps {
  onPress: () => void;
  style?: ViewStyle;
}

const FloatingCameraButton: React.FC<FloatingCameraButtonProps> = ({ onPress, style }) => (
  <TouchableOpacity
    style={[styles.fab, style]}
    onPress={onPress}
    activeOpacity={0.8}
  >
    <Ionicons name="camera" size={32} color="#fff" />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 24,
    bottom: Platform.OS === 'ios' ? 120 : 100,
    backgroundColor: '#FF5A1F',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
    zIndex: 100,
  },
});

export default FloatingCameraButton; 