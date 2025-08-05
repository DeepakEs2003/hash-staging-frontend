import { useSignUp } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import ConfirmationDialog from '../../../../components/ConfirmationDialog';

interface EmailVerificationScreenProps {
  code: string;
  setCode: (code: string) => void;
  error: string;
  loading: boolean;
  isCodeValid: () => boolean;
  onVerifyPress: () => void;
  resetForm: () => void;
  styles: any;
  scaleFont: (size: number) => number;
  email: string;
}

const EmailVerificationScreen: React.FC<EmailVerificationScreenProps> = ({
  code,
  setCode,
  error,
  loading,
  isCodeValid,
  onVerifyPress,
  resetForm,
  styles,
  scaleFont,
  email,
}) => {
  const { signUp, setActive } = useSignUp();
  const [verificationError, setVerificationError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [showResendDialog, setShowResendDialog] = useState(false);
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [dialogMessage, setDialogMessage] = useState('');

  const handleVerifyPress = async () => {
    if (!isCodeValid() || !signUp) return;

    setIsVerifying(true);
    setVerificationError('');

    try {
      const result = await signUp.attemptEmailAddressVerification({
        code: code,
      });

      if (result.status === 'complete') {
        console.log('[Email Verification] Verification successful, setting session...');
        await setActive({ session: result.createdSessionId });
        console.log('[Email Verification] Session set, showing success dialog...');
        setShowSuccessDialog(true);
        // Navigate to main app after successful verification
        setTimeout(() => {
          console.log('[Email Verification] Navigating to main app...');
          router.replace('/');
        }, 2000);
      } else {
        setVerificationError("Verification failed. Please check your code and try again.");
      }
    } catch (err: any) {
      console.error("Verification error", err);
      setVerificationError(err.errors?.[0]?.message || "Verification failed");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (!signUp) return;
    
    try {
      await signUp.prepareEmailAddressVerification();
      setDialogMessage("A new verification code has been sent to your email.");
      setShowResendDialog(true);
    } catch (err: any) {
      console.error("Resend error", err);
      setDialogMessage("Failed to resend verification code. Please try again.");
      setShowErrorDialog(true);
    }
  };

  const displayError = error || verificationError;

  return (
    <KeyboardAvoidingView 
      style={styles.fullScreenContainer} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.formCard}>
          <View style={styles.form}>
            <Text style={[styles.formTitle, { fontWeight: 'bold' }]}>Verify Your Email</Text>
            <Text style={[styles.inputLabel, { textAlign: 'center', marginBottom: 16 }]}>
              We've sent a verification code to{'\n'}
              <Text style={{ fontWeight: '600' }}>{email}</Text>
            </Text>
            <View style={styles.inputContainer}>
              <Text style={[styles.inputLabel, { fontWeight: 'bold' }]}>Verification Code</Text>
              <TextInput
                style={[styles.input, styles.codeInput, { fontSize: scaleFont(22) }]}
                placeholder="Enter 6-digit code"
                placeholderTextColor="#bbb"
                value={code}
                onChangeText={(text) => {
                  setCode(text);
                  setVerificationError(''); // Clear error when user types
                }}
                keyboardType="number-pad"
                maxLength={6}
                textAlign="center"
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
              style={[styles.primaryButton, !isCodeValid() && styles.disabledButton]} 
              onPress={handleVerifyPress}
              disabled={isVerifying || !isCodeValid()}
            >
              {isVerifying ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={[styles.primaryButtonText, { marginLeft: 8 }]}>Verifying...</Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>Verify Email</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.linkButton} onPress={handleResendCode}>
              <Text style={styles.linkText}>Resend Code</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.linkButton} onPress={resetForm}>
              <Text style={styles.linkText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      
      {/* Success Dialog */}
      <ConfirmationDialog
        visible={showSuccessDialog}
        title="Success"
        message="Email verified successfully!"
        confirmText="Continue"
        onConfirm={() => setShowSuccessDialog(false)}
        onCancel={() => setShowSuccessDialog(false)}
      />
      
      {/* Resend Success Dialog */}
      <ConfirmationDialog
        visible={showResendDialog}
        title="Code Resent"
        message={dialogMessage}
        confirmText="OK"
        onConfirm={() => setShowResendDialog(false)}
        onCancel={() => setShowResendDialog(false)}
      />
      
      {/* Error Dialog */}
      <ConfirmationDialog
        visible={showErrorDialog}
        title="Error"
        message={dialogMessage}
        confirmText="OK"
        confirmType="danger"
        onConfirm={() => setShowErrorDialog(false)}
        onCancel={() => setShowErrorDialog(false)}
      />
      
      <StatusBar style="light" />
    </KeyboardAvoidingView>
  );
};

export default EmailVerificationScreen; 