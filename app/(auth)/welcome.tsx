import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Dimensions, SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AuthFlow from './components/AuthFlow';
import WelcomeAnimation from './components/welcome-components/WelcomeAnimation';

const { height, width: screenWidth } = Dimensions.get('window');

// Responsive font size helper
const scaleFont = (size: number) => {
  if (screenWidth <= 350) return size * 0.85; // iPhone SE and similar
  if (screenWidth <= 390) return size * 0.93; // iPhone 12/13 mini
  return size;
};

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollViewContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <WelcomeAnimation />
          <View style={styles.bottomSection}>
            <AuthFlow styles={styles} scaleFont={scaleFont} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FF5A1F',
    position: 'relative',
    overflow: 'hidden',
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    flexGrow: 1,
  },
  bottomSection: {
    minHeight: height * 0.4,
  },
  // Auth flow styles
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
    fontWeight: '700',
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
    backgroundColor: '#FF4B2B',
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
    color: '#FF4B2B',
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
    color: '#FF4B2B',
    fontWeight: '500',
  },
}); 