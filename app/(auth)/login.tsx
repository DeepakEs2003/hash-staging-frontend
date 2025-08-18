import { useOAuth, useSignIn, useSignUp } from '@clerk/clerk-expo';
import { AntDesign, FontAwesome, Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import EmailVerificationScreen from './components/login-components/EmailVerificationScreen';

const { width: screenWidth } = Dimensions.get('window');

// Responsive font size helper
const scaleFont = (size: number) => {
  if (screenWidth <= 350) return size * 0.85; // iPhone SE and similar
  if (screenWidth <= 390) return size * 0.93; // iPhone 12/13 mini
  return size;
};

// OAuth callback handler
const useOAuthFlow = () => {
  const { startOAuthFlow } = useOAuth({ strategy: "oauth_google" });
  const { startOAuthFlow: startFacebookOAuthFlow } = useOAuth({ strategy: "oauth_facebook" });
  const { startOAuthFlow: startAppleOAuthFlow } = useOAuth({ strategy: "oauth_apple" });

  const onSelectAuth = async (strategy: 'oauth_google' | 'oauth_facebook' | 'oauth_apple') => {
    try {
      console.log(`[OAuth] Starting ${strategy} flow...`);
      
      let result;
      if (strategy === 'oauth_google') {
        result = await startOAuthFlow();
      } else if (strategy === 'oauth_facebook') {
        result = await startFacebookOAuthFlow();
      } else if (strategy === 'oauth_apple') {
        result = await startAppleOAuthFlow();
      } else {
        throw new Error(`Unsupported OAuth strategy: ${strategy}`);
      }

      const { createdSessionId, setActive } = result;
      console.log(`[OAuth] Flow completed. Session ID: ${createdSessionId}`);

      if (createdSessionId && setActive) {
        console.log('[OAuth] Setting active session...');
        await setActive({ session: createdSessionId });
        console.log('[OAuth] Session set successfully');
        
        // Force navigation to main app after successful OAuth
        setTimeout(() => {
          console.log('[OAuth] Navigating to main app...');
          router.replace('/');
        }, 1000);
      } else {
        console.log('[OAuth] No session ID or setActive function available');
      }
    } catch (err: any) {
      console.error("OAuth error", err);
      
      // Handle specific OAuth errors
      if (strategy === 'oauth_facebook') {
        if (err.message?.includes('does not match one of the allowed values')) {
          Alert.alert(
            "Facebook Login Unavailable", 
            "Facebook login is not configured yet. Please use Google login or email/password for now."
          );
        } else {
          Alert.alert("Facebook Login Error", err.errors?.[0]?.message || "Failed to authenticate with Facebook");
        }
      } else if (strategy === 'oauth_apple') {
        if (err.message?.includes('does not match one of the allowed values')) {
          Alert.alert(
            "Apple Login Unavailable", 
            "Apple login is not configured yet. Please use Google login or email/password for now."
          );
        } else {
          Alert.alert("Apple Login Error", err.errors?.[0]?.message || "Failed to authenticate with Apple");
        }
      } else {
        Alert.alert("Authentication Error", err.errors?.[0]?.message || "Failed to authenticate");
      }
    }
  };

  return { onSelectAuth };
};

interface LoginScreenProps {
  email?: string;
  setEmail?: (email: string) => void;
  onEmailVerification?: () => void;
  onForgotPassword?: () => void;
  onResetPassword?: () => void;
  error?: string;
  setError?: (error: string) => void;
  loading?: boolean;
  setLoading?: (loading: boolean) => void;
  resetForm?: () => void;
}

export default function LoginScreen(props?: LoginScreenProps) {
  const [internalEmail, setInternalEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [internalLoading, setInternalLoading] = useState(false);
  const [internalError, setInternalError] = useState('');
  const [showVerification, setShowVerification] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');

  // Use props if provided, otherwise use internal state
  const email = props?.email ?? internalEmail;
  const setEmail = props?.setEmail ?? setInternalEmail;
  const loading = props?.loading ?? internalLoading;
  const setLoading = props?.setLoading ?? setInternalLoading;
  const error = props?.error ?? internalError;
  const setError = props?.setError ?? setInternalError;

  const { signIn, setActive } = useSignIn();
  const { signUp, setActive: setActiveSignUp } = useSignUp();
  const { onSelectAuth } = useOAuthFlow();

  const handleContinuePress = async () => {
    if (!isFormValid() || !signIn || !signUp) return;

    setLoading(true);
    setError('');

    try {
      // Try to sign in first
      const signInResult = await signIn.create({
        identifier: email,
        password: password,
      });

      if (signInResult.status === 'complete') {
        await setActive({ session: signInResult.createdSessionId });
        setTimeout(() => {
          router.replace('/');
        }, 500);
        return;
      } else if (signInResult.status === 'needs_first_factor') {
        setError('Additional authentication required.');
        return;
      } else if (signInResult.status === 'needs_identifier') {
        setError('Please enter your email.');
        return;
      } else if (signInResult.status === 'needs_new_password') {
        setError('You need to reset your password.');
        return;
      }
    } catch (err: any) {
      // Log the full error for debugging
      console.log('Full authentication error:', err);
      // Clerk error structure
      const code = err?.errors?.[0]?.code;
      if (code === 'form_identifier_not_found') {
        // User does not exist, try to sign up
        try {
          const signUpResult = await signUp.create({
            emailAddress: email,
            password: password,
          });

          if (signUpResult.status === 'complete') {
            await setActiveSignUp({ session: signUpResult.createdSessionId });
            setTimeout(() => {
              router.replace('/');
            }, 500);
          } else if (signUpResult.status === 'missing_requirements') {
            await signUp.prepareEmailAddressVerification();
            setShowVerification(true);
            // Do not show alert here, let the verification screen handle it
          } else {
            setError('Sign up incomplete. Please check your email.');
          }
        } catch (signUpErr: any) {
          setError(signUpErr.errors?.[0]?.message || 'Failed to create account');
        }
      } else if (code === 'form_password_incorrect') {
        setError('Incorrect password. Please try again.');
      } else if (code === 'form_password_pwned') {
        setError('This password is too common. Please use a stronger password.');
      } else if (code === 'form_param_format_invalid') {
        setError('Invalid email or password format.');
      } else if (
        code === 'identifier_not_found_for_strategy' ||
        code === 'strategy_not_allowed_for_user' ||
        (err?.message && err.message.toLowerCase().includes('verification strategy is not valid')) ||
        (err?.errors?.[0]?.message && err.errors[0].message.toLowerCase().includes('verification strategy is not valid'))
      ) {
        console.log(`Email ${email} is already registered with Google (OAuth).`);
        setError('This account is registered with Google. Please sign in using the "Continue with Google" button below.');
      } else if (code === 'form_identifier_exists') {
        setError('This email is already registered. Please sign in.');
      } else if (code === 'form_verification_failed') {
        setError('Email verification failed. Please check your email for a verification link.');
      } else {
        setError(err.errors?.[0]?.message || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthPress = async (strategy: string) => {
    setLoading(true);
    setError('');

    try {
      if (strategy === 'oauth_google') {
        console.log('[OAuth] Starting Google OAuth...');
        await onSelectAuth('oauth_google');
        console.log('[OAuth] Google OAuth completed');
      } else if (strategy === 'oauth_facebook') {
        console.log('[OAuth] Starting Facebook OAuth...');
        await onSelectAuth('oauth_facebook');
        console.log('[OAuth] Facebook OAuth completed');
      } else if (strategy === 'oauth_apple') {
        console.log('[OAuth] Starting Apple OAuth...');
        await onSelectAuth('oauth_apple');
        console.log('[OAuth] Apple OAuth completed');
      } else {
        console.error(`Unsupported OAuth strategy: ${strategy}`);
        setError('Unsupported authentication method');
      }
    } catch (err: any) {
      console.error("OAuth error", err);
      // The error handling is now done in the useOAuthFlow hook
      // This catch block is mainly for unexpected errors
      if (!err.message?.includes('does not match one of the allowed values')) {
        setError(err.errors?.[0]?.message || "OAuth authentication failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordPress = async () => {
    // This is now handled by the AuthFlow component
    // The internal implementation is kept for standalone usage
    if (!email.trim()) {
      setError("Please enter your email address first");
      return;
    }

    if (!signIn) return;

    setLoading(true);
    setError('');

    try {
      const signInResult = await signIn.create({
        identifier: email,
        strategy: 'reset_password_email_code',
      });

      if (signInResult.status === 'needs_first_factor') {
        Alert.alert(
          "Reset Email Sent", 
          "Please check your email for password reset instructions."
        );
      }
    } catch (err: any) {
      console.error("Password reset error", err);
      setError(err.errors?.[0]?.message || "Failed to send reset email");
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = () => {
    return email.trim() && password.trim() && password.length >= 8;
  };

  // Helper for code validation
  const isCodeValid = () => verificationCode.length === 6 && /^\d{6}$/.test(verificationCode);

  // Reset form handler
  const resetForm = () => {
    setShowVerification(false);
    setVerificationCode('');
    setInternalEmail('');
    setPassword('');
    setError('');
  };

  if (showVerification) {
    return (
      <EmailVerificationScreen
        code={verificationCode}
        setCode={setVerificationCode}
        error={error}
        loading={loading}
        isCodeValid={isCodeValid}
        onVerifyPress={() => {}}
        resetForm={resetForm}
        styles={styles}
        scaleFont={scaleFont}
        email={email}
      />
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.fullScreenContainer} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Log in or Sign up</Text>
          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                style={[styles.input, { fontSize: scaleFont(16) }]}
                placeholder="Enter your email"
                placeholderTextColor="#bbb"
                value={email}
                autoCapitalize="none"
                keyboardType="email-address"
                onChangeText={(text) => {
                  setEmail(text);
                  setError(''); // Clear error when user types
                }}
                editable={!loading}
              />
            </View>
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.passwordInputWrapper}>
                <TextInput
                  style={[styles.input, styles.passwordInput, { fontSize: scaleFont(16) }]}
                  placeholder="Enter your password (min 8 characters)"
                  placeholderTextColor="#bbb"
                  value={password}
                  secureTextEntry={!passwordVisible}
                  onChangeText={(text) => {
                    setPassword(text);
                    setError(''); // Clear error when user types
                  }}
                  editable={!loading}
                />
                <TouchableOpacity 
                  style={styles.passwordToggleButton}
                  onPress={() => setPasswordVisible(!passwordVisible)}
                >
                  <AntDesign 
                    name={passwordVisible ? "eye" : "eyeo"} 
                    size={20} 
                    color="#6c757d" 
                  />
                </TouchableOpacity>
              </View>
              <TouchableOpacity 
                style={styles.forgotPasswordButton} 
                onPress={props?.onForgotPassword || handleForgotPasswordPress}
                disabled={loading}
              >
                <Text style={styles.forgotPasswordText}>Forgot password?</Text>
              </TouchableOpacity>
            </View>
            
            {error ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity 
              style={[styles.primaryButton, !isFormValid() && styles.disabledButton]} 
              onPress={handleContinuePress}
              disabled={loading || !isFormValid()}
            >
              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={[styles.primaryButtonText, { marginLeft: 8 }]}>Continue</Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>Continue</Text>
              )}
            </TouchableOpacity>
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>
            <View style={styles.socialRow}>
              <TouchableOpacity 
                style={styles.socialButton} 
                onPress={() => handleOAuthPress('oauth_google')} 
                disabled={loading}
              >
                <AntDesign name="google" size={24} color="#EA4335" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.socialButton} 
                onPress={() => handleOAuthPress('oauth_facebook')} 
                disabled={loading}
              >
                <FontAwesome name="facebook" size={24} color="#1877F3" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.socialButton} 
                onPress={() => handleOAuthPress('oauth_apple')} 
                disabled={loading}
              >
                <Ionicons name="logo-apple" size={24} color="#000000" />
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.termsText}>
            By continuing, you agree to our{"\n"}
            <Text style={styles.linkText}>Terms of Service</Text> <Text style={styles.dot}>·</Text> <Text style={styles.linkText}>Privacy Policy</Text> <Text style={styles.dot}>·</Text> <Text style={styles.linkText}>Content Policy</Text>
          </Text>
        </View>
      </ScrollView>
      <StatusBar style="light" />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'space-between', 
  },
  formCard: {
    backgroundColor: '#F9F6EF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: 32,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    alignItems: 'stretch',
  },
  formTitle: {
    fontSize: scaleFont(18),
    fontWeight: '600',
    color: '#222',
    textAlign: 'center',
    marginBottom: 18,
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: scaleFont(14),
    fontWeight: '500',
    color: '#495057',
    marginBottom: 6,
  },
  input: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: scaleFont(16),
    backgroundColor: '#fafbfc',
    color: '#212529',
  },
  passwordInputWrapper: {
    position: 'relative',
    width: '100%',
  },
  passwordInput: {
    paddingRight: 50,
  },
  passwordToggleButton: {
    position: 'absolute',
    right: 16,
    top: 0,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    width: 40,
  },
  codeInput: {
    fontSize: scaleFont(24),
    fontWeight: '600',
    letterSpacing: 4,
  },
  errorContainer: {
    backgroundColor: '#fee2e2',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
  },
  errorText: {
    fontSize: scaleFont(14),
    color: '#dc2626',
    fontWeight: '500',
  },
  primaryButton: {
    backgroundColor: '#2A9D8F',
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  disabledButton: {
    backgroundColor: '#adb5bd',
    elevation: 0,
    shadowOpacity: 0,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: scaleFont(16),
    fontWeight: '600',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#eee',
  },
  dividerText: {
    fontSize: scaleFont(14),
    color: '#bbb',
    marginHorizontal: 12,
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 18,
    marginTop: 2,
  },
  socialButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fafbfc',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
    borderWidth: 1,
    borderColor: '#eee',
  },
  termsText: {
    fontSize: scaleFont(12),
    color: '#888',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: -8,
    lineHeight: 18,
  },
  dot: {
    color: '#bbb',
    fontWeight: 'bold',
  },
  linkButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  linkText: {
    fontSize: scaleFont(13),
    color: '#2A9D8F',
    fontWeight: '500',
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  forgotPasswordText: {
    fontSize: scaleFont(14),
    color: '#2A9D8F',
    fontWeight: '500',
  },
}); 