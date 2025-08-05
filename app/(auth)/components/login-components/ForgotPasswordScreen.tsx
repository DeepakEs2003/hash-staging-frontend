import { useSignIn } from '@clerk/clerk-expo';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import ConfirmationDialog from '../../../../components/ConfirmationDialog';

interface ForgotPasswordScreenProps {
  resetPasswordEmail: string;
  setResetPasswordEmail: (email: string) => void;
  error: string;
  loading: boolean;
  isResetEmailValid: () => boolean;
  onRequestPasswordResetPress: () => void;
  resetForm: () => void;
  onNavigateToResetPassword: () => void; // New prop for navigation
  styles: any;
  scaleFont: (size: number) => number;
}

const ForgotPasswordScreen: React.FC<ForgotPasswordScreenProps> = ({
  resetPasswordEmail,
  setResetPasswordEmail,
  error,
  loading,
  isResetEmailValid,
  onRequestPasswordResetPress,
  resetForm,
  onNavigateToResetPassword,
  styles,
  scaleFont,
}) => {
  const { signIn } = useSignIn();
  const [resetError, setResetError] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);

  const handleRequestPasswordReset = async () => {
    if (!isResetEmailValid() || !signIn) return;

    setIsResetting(true);
    setResetError('');

    try {
      const result = await signIn.create({
        identifier: resetPasswordEmail,
        strategy: 'reset_password_email_code',
      });

      if (result.status === 'needs_first_factor') {
        setShowSuccessDialog(true);
      }
    } catch (err: any) {
      console.error("Password reset error", err);
      setResetError(err.errors?.[0]?.message || "Failed to send reset code");
    } finally {
      setIsResetting(false);
    }
  };

  const handleSuccessDialogConfirm = () => {
    setShowSuccessDialog(false);
    // Navigate to reset password screen after user confirms
    onNavigateToResetPassword();
  };

  const displayError = error || resetError;

  return (
    <KeyboardAvoidingView 
      style={styles.fullScreenContainer} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'transparent'}}>
        <View style={[styles.formCard, { backgroundColor: '#F9F6EF', marginTop: 0 }]}>
          <View style={styles.form}>
            <Text style={styles.formTitle}>Reset Password</Text>
            <Text style={[styles.inputLabel, { textAlign: 'center', marginBottom: 16 }]}>
              Enter your email address and we'll send you a 6-digit code to reset your password.
            </Text>
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                style={[styles.input, { fontSize: scaleFont(16) }]}
                placeholder="Enter your email"
                placeholderTextColor="#bbb"
                value={resetPasswordEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                onChangeText={(text) => {
                  setResetPasswordEmail(text);
                  setResetError(''); // Clear error when user types
                }}
                editable={!isResetting}
                autoFocus
              />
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
              style={[styles.primaryButton, !isResetEmailValid() && styles.disabledButton]} 
              onPress={handleRequestPasswordReset}
              disabled={isResetting || !isResetEmailValid()}
            >
              {isResetting ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={[styles.primaryButtonText, { marginLeft: 8 }]}>Sending reset code...</Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>Send Reset Code</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.linkButton} onPress={resetForm}>
              <Text style={styles.linkText}>Back to Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      
      {/* Success Dialog */}
      <ConfirmationDialog
        visible={showSuccessDialog}
        title="Reset Code Sent"
        message="Please check your email for a 6-digit reset code."
        confirmText="Continue"
        onConfirm={handleSuccessDialogConfirm}
        onCancel={() => setShowSuccessDialog(false)}
      />
      
      <StatusBar style="light" />
    </KeyboardAvoidingView>
  );
};

export default ForgotPasswordScreen; 