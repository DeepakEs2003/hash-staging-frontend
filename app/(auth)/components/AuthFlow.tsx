import React, { useState } from 'react';
import { View } from 'react-native';
import LoginScreen from '../login';
import EmailVerificationScreen from './login-components/EmailVerificationScreen';
import ForgotPasswordScreen from './login-components/ForgotPasswordScreen';
import ResetPasswordScreen from './login-components/ResetPasswordScreen';

type AuthScreen = 'login' | 'emailVerification' | 'forgotPassword' | 'resetPassword';

interface AuthFlowProps {
  styles: any;
  scaleFont: (size: number) => number;
}

const AuthFlow: React.FC<AuthFlowProps> = ({ styles, scaleFont }) => {
  const [currentScreen, setCurrentScreen] = useState<AuthScreen>('login');
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordVisible, setNewPasswordVisible] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setCurrentScreen('login');
    setEmail('');
    setVerificationCode('');
    setResetCode('');
    setNewPassword('');
    setNewPasswordVisible(false);
    setError('');
    setLoading(false);
  };

  const isCodeValid = () => {
    return verificationCode.length === 6;
  };

  const isResetEmailValid = (): boolean => {
    return email.trim() !== '' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const isResetPasswordValid = () => {
    return resetCode.length === 6 && newPassword.length >= 8;
  };

  const handleEmailVerification = () => {
    // This will be handled by the EmailVerificationScreen component
    setCurrentScreen('emailVerification');
  };

  const handleForgotPassword = () => {
    setCurrentScreen('forgotPassword');
  };

  const handleResetPassword = () => {
    setCurrentScreen('resetPassword');
  };

  const handleNavigateToResetPassword = () => {
    setCurrentScreen('resetPassword');
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'login':
        return (
          <LoginScreen 
            email={email}
            setEmail={setEmail}
            onEmailVerification={handleEmailVerification}
            onForgotPassword={handleForgotPassword}
            onResetPassword={handleResetPassword}
            error={error}
            setError={setError}
            loading={loading}
            setLoading={setLoading}
            resetForm={resetForm}
          />
        );
      
      case 'emailVerification':
        return (
          <EmailVerificationScreen
            code={verificationCode}
            setCode={setVerificationCode}
            error={error}
            loading={loading}
            isCodeValid={isCodeValid}
            onVerifyPress={() => {}} // Handled internally by the component
            resetForm={resetForm}
            styles={styles}
            scaleFont={scaleFont}
            email={email}
          />
        );
      
      case 'forgotPassword':
        return (
          <ForgotPasswordScreen
            resetPasswordEmail={email}
            setResetPasswordEmail={setEmail}
            error={error}
            loading={loading}
            isResetEmailValid={isResetEmailValid}
            onRequestPasswordResetPress={() => {}} // Handled internally by the component
            resetForm={resetForm}
            onNavigateToResetPassword={handleNavigateToResetPassword}
            styles={styles}
            scaleFont={scaleFont}
          />
        );
      
      case 'resetPassword':
        return (
          <ResetPasswordScreen
            code={resetCode}
            setCode={setResetCode}
            newPassword={newPassword}
            setNewPassword={setNewPassword}
            newPasswordVisible={newPasswordVisible}
            setNewPasswordVisible={setNewPasswordVisible}
            error={error}
            loading={loading}
            isResetPasswordValid={isResetPasswordValid}
            onResetPasswordPress={() => {}} // Handled internally by the component
            resetForm={resetForm}
            styles={styles}
            scaleFont={scaleFont}
          />
        );
      
      default:
        return <LoginScreen />;
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {renderScreen()}
    </View>
  );
};

export default AuthFlow; 