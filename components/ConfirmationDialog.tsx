import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface ConfirmationDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmType?: 'default' | 'danger' | 'success'; // for coloring confirm button/icon
  isLoading?: boolean; // <-- Add this prop
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  visible,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  confirmType = 'default',
  isLoading = false, // <-- default value
}) => {
  const [modalVisible, setModalVisible] = useState(visible);
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  // Show/hide modal with animation
  useEffect(() => {
    if (visible) {
      setModalVisible(true);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          friction: 7,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (modalVisible) {
      // Animate out, then hide modal
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 140,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setModalVisible(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // When modal is hidden, call onCancel if not visible
  useEffect(() => {
    if (!modalVisible && !visible) {
      onCancel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalVisible, visible]);

  // Intercept cancel to animate out
  const handleCancel = () => {
    if (visible) {
      // Trigger animation by setting visible to false in parent
      // Parent will set visible=false, which triggers the effect above
      // So just call parent's onCancel
      if (typeof onCancel === 'function') onCancel();
    }
  };

  // Don't render modal if not visible
  if (!modalVisible) return null;

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.dialog,
            {
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
          ]}
        >
          <View style={styles.iconWrapper}>
            <Ionicons
              name={
                confirmType === 'danger' 
                  ? 'warning-outline' 
                  : confirmType === 'success'
                  ? 'checkmark-circle-outline'
                  : 'help-circle-outline'
              }
              size={40}
              color={
                confirmType === 'danger' 
                  ? '#FF4B2B' 
                  : confirmType === 'success'
                  ? '#4CAF50'
                  : '#FFB300'
              }
            />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.buttonRow}>
            {cancelText && (
              <TouchableOpacity style={styles.cancelButton} onPress={handleCancel} disabled={isLoading}>
                <Text style={styles.cancelText}>{cancelText}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.confirmButton, 
                confirmType === 'danger' && styles.dangerButton,
                confirmType === 'success' && styles.successButton
              ]}
              onPress={onConfirm}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#fff" style={{ marginRight: 8 }} />
              ) : null}
              <Text style={[styles.confirmText, confirmType === 'danger' && styles.dangerText]}>
                {isLoading ? 'Deleting...' : confirmText}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialog: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 28,
    width: 320,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
  iconWrapper: {
    marginBottom: 12,
    backgroundColor: '#FFF3E0',
    borderRadius: 32,
    padding: 10,
  },
  title: {
    fontWeight: 'bold',
    fontSize: 20,
    marginBottom: 8,
    color: '#222',
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    marginBottom: 28,
    color: '#444',
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
    gap: 12,
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    flex: 1,
    alignItems: 'center',
  },
  cancelText: {
    color: '#888',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#FF5A1F',
    flex: 1,
    alignItems: 'center',
  },
  confirmText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  dangerButton: {
    backgroundColor: '#FF4B2B',
  },
  dangerText: {
    color: '#fff',
  },
  successButton: {
    backgroundColor: '#4CAF50',
  },
});

export default ConfirmationDialog; 