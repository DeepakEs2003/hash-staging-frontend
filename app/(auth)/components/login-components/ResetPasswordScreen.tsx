import { useSignIn } from '@clerk/clerk-expo';
import { AntDesign } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import ConfirmationDialog from '../../../../components/ConfirmationDialog';

interface ResetPasswordScreenProps {
  code: string;
  setCode: (code: string) => void;
  newPassword: string;
  setNewPassword: (pw: string) => void;
  newPasswordVisible: boolean;
  setNewPasswordVisible: (v: boolean) => void;
  error: string;
  loading: boolean;
  isResetPasswordValid: () => boolean;
  onResetPasswordPress: () => void;
  resetForm: () => void;
  styles: any;
  scaleFont: (size: number) => number;
}

const ResetPasswordScreen: React.FC<ResetPasswordScreenProps> = ({
  code,
  setCode,
  newPassword,
  setNewPassword,
  newPasswordVisible,
  setNewPasswordVisible,
  error,
  loading,
  isResetPasswordValid,
  onResetPasswordPress,
  resetForm,
  styles,
  scaleFont,
}) => {
  const { signIn, setActive } = useSignIn();
  const [resetError, setResetError] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);

  const isFormValid = () => {
    return code.length === 6 && 
           newPassword.length >= 8 && 
           confirmPassword === newPassword;
  };

  const handleResetPassword = async () => {
    if (!isFormValid() || !signIn) return;

    setIsResetting(true);
    setResetError('');

    try {
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code: code,
        password: newPassword,
      });

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
        setShowSuccessDialog(true);
        // Navigate to main app after successful password reset
        setTimeout(() => {
          router.replace('/');
        }, 2000);
      } else {
        setResetError("Password reset failed. Please check your code and try again.");
      }
    } catch (err: any) {
      console.error("Password reset error", err);
      setResetError(err.errors?.[0]?.message || "Password reset failed");
    } finally {
      setIsResetting(false);
    }
  };

  const displayError = error || resetError;

  return (
    <KeyboardAvoidingView 
      style={styles.fullScreenContainer} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={[styles.formCard, { marginBottom: 0 }]}>
          <View style={styles.form}>
            <Text style={styles.formTitle}>Reset Your Password</Text>
            <Text style={[styles.inputLabel, { textAlign: 'center', marginBottom: 16 }]}>
              Enter the 6-digit code from your email and your new password.
            </Text>
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Reset Code</Text>
              <TextInput
                style={[styles.input, styles.codeInput, { fontSize: scaleFont(16) }]}
                placeholder="Enter 6-digit code"
                placeholderTextColor="#bbb"
                value={code}
                onChangeText={(text) => {
                  setCode(text);
                  setResetError(''); // Clear error when user types
                }}
                keyboardType="number-pad"
                maxLength={6}
                textAlign="center"
                autoFocus
              />
            </View>
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>New Password</Text>
              <View style={styles.passwordInputWrapper}>
                <TextInput
                  style={[styles.input, styles.passwordInput, { fontSize: scaleFont(16) }]}
                  placeholder="Enter new password (min 8 characters)"
                  placeholderTextColor="#bbb"
                  value={newPassword}
                  secureTextEntry={!newPasswordVisible}
                  onChangeText={(text) => {
                    setNewPassword(text);
                    setResetError(''); // Clear error when user types
                  }}
                  editable={!isResetting}
                />
                <TouchableOpacity 
                  style={styles.passwordToggleButton}
                  onPress={() => setNewPasswordVisible(!newPasswordVisible)}
                >
                  <AntDesign 
                    name={newPasswordVisible ? "eye" : "eyeo"} 
                    size={20} 
                    color="#6c757d" 
                  />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Confirm Password</Text>
              <View style={styles.passwordInputWrapper}>
                <TextInput
                  style={[styles.input, styles.passwordInput, { fontSize: scaleFont(16) }]}
                  placeholder="Confirm new password"
                  placeholderTextColor="#bbb"
                  value={confirmPassword}
                  secureTextEntry={!confirmPasswordVisible}
                  onChangeText={(text) => {
                    setConfirmPassword(text);
                    setResetError(''); // Clear error when user types
                  }}
                  editable={!isResetting}
                />
                <TouchableOpacity 
                  style={styles.passwordToggleButton}
                  onPress={() => setConfirmPasswordVisible(!confirmPasswordVisible)}
                >
                  <AntDesign 
                    name={confirmPasswordVisible ? "eye" : "eyeo"} 
                    size={20} 
                    color="#6c757d" 
                  />
                </TouchableOpacity>
              </View>
              {confirmPassword && confirmPassword !== newPassword && (
                <Text style={[styles.errorText, { fontSize: scaleFont(12), marginTop: 4 }]}>
                  Passwords do not match
                </Text>
              )}
            </View>
            {displayError ? (
              <View style={styles.errorContainer}>
                <Text style={[styles.errorText, { fontFamily: 'monospace' }]}>
                  {displayError.split('\n').map((line, idx) => (
                    <Text key={idx}>{line}{'\n'}</Text>
                  ))}
                </Text>
              </View>
            ) : null}
            <TouchableOpacity 
              style={[styles.primaryButton, !isFormValid() && styles.disabledButton]} 
              onPress={handleResetPassword}
              disabled={isResetting || !isFormValid()}
            >
              {isResetting ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={[styles.primaryButtonText, { marginLeft: 8 }]}>Resetting password...</Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>Reset Password</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.linkButton} onPress={resetForm}>
              <Text style={styles.linkText}>Start Over</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      
      {/* Success Dialog */}
      <ConfirmationDialog
        visible={showSuccessDialog}
        title="Success"
        message="Password reset successfully! You are now signed in."
        confirmText="Continue"
        onConfirm={() => setShowSuccessDialog(false)}
        onCancel={() => setShowSuccessDialog(false)}
      />
      
      <StatusBar style="light" />
    </KeyboardAvoidingView>
  );
};

export default ResetPasswordScreen; 