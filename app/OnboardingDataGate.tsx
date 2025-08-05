import React from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { useOnboardingDataContext } from '@/app/(onboarding)/components/OnboardingDataContext';

export default function OnboardingDataGate({ children }: { children: React.ReactNode }) {
  const { loading, isInitialized } = useOnboardingDataContext();

  // Only show loading screen if we're still in the initial loading state
  // Once initialized, let the app render even if data is still loading
  if (loading && !isInitialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#FF5A1F" /> 
        <Text style={{ marginTop: 16, color: '#666', fontSize: 16 }}>Loading your data...</Text>
      </View>
    );
  }

  return <>{children}</>;
} 