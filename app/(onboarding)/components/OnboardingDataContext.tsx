import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { fetchOnboardingData } from '@/services/onboardingService';
import { useUser } from '@clerk/clerk-expo';
import * as SecureStore from 'expo-secure-store';
import { AppState, AppStateStatus } from 'react-native';

// You can replace 'any' with a more specific type if you have one
type OnboardingData = any;

interface OnboardingDataContextType {
  onboardingData: OnboardingData | null;
  loading: boolean;
  refetch: () => Promise<void>;
  isInitialized: boolean;
  forceRefresh: () => void;
}

const OnboardingDataContext = createContext<OnboardingDataContextType | undefined>(undefined);

// Utility function to check if onboarding is completed
const getOnboardingKey = (userId: string) => `onboarding_completed_${userId}`;

export const OnboardingDataProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useUser();
  const [onboardingData, setOnboardingData] = useState<OnboardingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [forceRefreshTrigger, setForceRefreshTrigger] = useState(0);

  const fetchData = async (isRetry = false, isForceRefresh = false) => {
    if (!user?.emailAddresses?.[0]?.emailAddress) {
      setLoading(false);
      setIsInitialized(true);
      return;
    }
    
    setLoading(true);
    try {
      console.log(`[OnboardingDataContext] Fetching data for user: ${user.emailAddresses[0].emailAddress} (attempt ${retryCount + 1}, forceRefresh: ${isForceRefresh})`);
      
      // Check if onboarding is completed for this user
      const onboardingKey = getOnboardingKey(user.id || '');
      const isOnboardingCompleted = await SecureStore.getItemAsync(onboardingKey);
      
      // Determine if this is a new user (onboarding just completed)
      const isNewUser = isOnboardingCompleted === 'true' && !onboardingData;
      
      if (isOnboardingCompleted === 'true') {
        console.log('[OnboardingDataContext] Onboarding completed, fetching data...');
      } else {
        console.log('[OnboardingDataContext] Onboarding not completed yet');
      }
      
      if (isNewUser) {
        console.log('[OnboardingDataContext] Detected new user, using extended retry logic...');
      }
      
      const data = await fetchOnboardingData(user.emailAddresses[0].emailAddress, 0, isNewUser);
      console.log('[OnboardingDataContext] Data fetched successfully:', data);
      setOnboardingData(data);
      setRetryCount(0); // Reset retry count on success
      
      // If this was a force refresh, log it for debugging
      if (isForceRefresh) {
        console.log('[OnboardingDataContext] Force refresh completed successfully');
      }
    } catch (e) {
      console.error('[OnboardingDataContext] Error fetching data:', e);
      setOnboardingData(null);
      
      // Retry logic for new users who just completed onboarding
      if (!isRetry && retryCount < 3) {
        console.log('[OnboardingDataContext] Retrying fetch in 2 seconds...');
        setTimeout(() => {
          setRetryCount(prev => prev + 1);
          fetchData(true);
        }, 2000);
        return;
      }
    } finally {
      setLoading(false);
      setIsInitialized(true);
    }
  };

  // Force refresh function
  const forceRefresh = () => {
    console.log('[OnboardingDataContext] Force refresh triggered');
    setForceRefreshTrigger(prev => prev + 1);
  };

  useEffect(() => {
    fetchData();
  }, [user?.emailAddresses?.[0]?.emailAddress]);

  // Additional effect to handle retry when retryCount changes
  useEffect(() => {
    if (retryCount > 0 && retryCount <= 3) {
      fetchData(true);
    }
  }, [retryCount]);

  // Effect to handle force refresh
  useEffect(() => {
    if (forceRefreshTrigger > 0) {
      fetchData(false, true);
    }
  }, [forceRefreshTrigger]);

  // Effect to check for onboarding completion and refetch data
  useEffect(() => {
    const checkOnboardingAndRefetch = async () => {
      if (!user?.id || !user?.emailAddresses?.[0]?.emailAddress) return;
      
      try {
        const onboardingKey = getOnboardingKey(user.id);
        const isOnboardingCompleted = await SecureStore.getItemAsync(onboardingKey);
        
        // If onboarding is completed but we don't have data, try to fetch
        if (isOnboardingCompleted === 'true' && !onboardingData && !loading) {
          console.log('[OnboardingDataContext] Onboarding completed but no data, attempting to fetch...');
          fetchData(false, true);
        }
      } catch (error) {
        console.error('[OnboardingDataContext] Error checking onboarding status:', error);
      }
    };

    // Check after a short delay to allow onboarding completion to be saved
    const timer = setTimeout(checkOnboardingAndRefetch, 1000);
    return () => clearTimeout(timer);
  }, [user?.id, user?.emailAddresses?.[0]?.emailAddress, onboardingData, loading]);

  // Handle app state changes
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        console.log('[OnboardingDataContext] App became active, checking if data needs refresh...');
        
        // If we don't have data and onboarding is completed, try to fetch
        if (!onboardingData && !loading && user?.emailAddresses?.[0]?.emailAddress) {
          console.log('[OnboardingDataContext] No data available on app active, attempting to fetch...');
          forceRefresh();
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [onboardingData, loading, user?.emailAddresses?.[0]?.emailAddress, forceRefresh]);

  return (
    <OnboardingDataContext.Provider value={{ 
      onboardingData, 
      loading, 
      refetch: fetchData,
      isInitialized,
      forceRefresh
    }}>
      {children}
    </OnboardingDataContext.Provider>
  );
};

export const useOnboardingDataContext = () => {
  const ctx = useContext(OnboardingDataContext);
  if (!ctx) throw new Error('useOnboardingDataContext must be used within OnboardingDataProvider');
  return ctx;
}; 