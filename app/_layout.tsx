import ErrorBoundary from '@/components/ErrorBoundary';
import { ClerkProvider } from "@clerk/clerk-expo";
import * as Linking from 'expo-linking';
import { Slot } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import OnboardingDataGate from './OnboardingDataGate';
import { OnboardingDataProvider } from '@/app/(onboarding)/components/OnboardingDataContext';

// Token cache for Clerk
const tokenCache = {
  async getToken(key: string) {
    try {
      return SecureStore.getItemAsync(key);
    } catch (err) {
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      return SecureStore.setItemAsync(key, value);
    } catch (err) {
      return;
    }
  },
};

export default function RootLayout() {
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const [oauthCallbackHandled, setOauthCallbackHandled] = useState(false);
  
  // Handle deep links for OAuth callbacks
  useEffect(() => {
    const handleDeepLink = async (url: string) => {
      console.log('[Deep Link] Received:', url);
      
      // Parse the URL to extract session ID and other parameters
      try {
        const urlObj = new URL(url);
        const sessionId = urlObj.searchParams.get('created_session_id');
        const strategy = urlObj.searchParams.get('strategy');
        
        console.log('[Deep Link] Parsed:', { sessionId, strategy });
        
        // If we have a session ID, this is an OAuth callback
        if (sessionId) {
          console.log('[Deep Link] OAuth callback detected with session ID:', sessionId);
          setOauthCallbackHandled(true);
          
          // Force a re-render to trigger authentication state check
          setTimeout(() => {
            console.log('[Deep Link] Triggering re-render after OAuth callback');
            setOauthCallbackHandled(false);
          }, 1000);
        }
      } catch (error) {
        console.log('[Deep Link] Error parsing URL:', error);
      }
    };

    // Listen for incoming links
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleDeepLink(url);
    });

    // Handle initial URL if app was opened via deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink(url);
      }
    });

    return () => {
      subscription?.remove();
    };
  }, []);
  
  if (!publishableKey) {
    console.warn("Missing Clerk publishable key. Please set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in your environment variables.");
    return (
      <ErrorBoundary>
        <Slot />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <ClerkProvider 
        tokenCache={tokenCache}
        publishableKey={publishableKey}
        afterSignInUrl="/(tabs)"
        afterSignUpUrl="/(tabs)"
      >
        <StatusBar style="dark" backgroundColor="transparent" translucent />
        <SafeAreaView style={{ flex: 1, backgroundColor: 'white' }}>
          <OnboardingDataProvider>
            <OnboardingDataGate>
              <Slot />
            </OnboardingDataGate>
          </OnboardingDataProvider>
        </SafeAreaView>
      </ClerkProvider>
    </ErrorBoundary>
  );
}
