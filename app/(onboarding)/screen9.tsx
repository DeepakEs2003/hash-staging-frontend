import { useAuth } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import OnboardingLayout from './components/OnboardingLayout';
import { useOnboardingDataContext } from './components/OnboardingDataContext';

// Utility function to manage onboarding status (same as in index.tsx)
const getOnboardingKey = (userId: string) => `onboarding_completed_${userId}`;

export default function OnboardingScreen9() {
  const { userId } = useAuth();
  const { forceRefresh } = useOnboardingDataContext();
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate the tick icon when component mounts
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleGoToDashboard = useCallback(async () => {
    try {
      // Mark onboarding as completed for this user
      if (userId) {
        const onboardingKey = getOnboardingKey(userId);
        await SecureStore.setItemAsync(onboardingKey, 'true');
        console.log('[Screen9] Onboarding marked as completed for user:', userId);
        
        // Trigger a force refresh in the OnboardingDataContext
        // This ensures data is fetched immediately when the user reaches the main app
        console.log('[Screen9] Triggering force refresh for onboarding data...');
        forceRefresh();
      }
      
      // Navigate to the main app dashboard
      router.replace('/(tabs)/TabsNavigator');
    } catch (error) {
      console.error('[Screen9] Error marking onboarding as completed:', error);
      // Still navigate even if there's an error saving the status
      router.replace('/(tabs)/TabsNavigator');
    }
  }, [userId, forceRefresh]);

  const handleBack = useCallback(() => {
    router.push('/(onboarding)/screen8');
  }, []);

  return (
    <OnboardingLayout
      title=""
      subtitle=""
      screenNumber={9}
      buttonText="Go to Dashboard"
      isButtonActive={true}
      onButtonPress={handleGoToDashboard}
      onBackPress={handleBack}
    >
      <View style={styles.contentContainer}>
        {/* Decorative Background Elements */}
        <View style={styles.decorativeContainer}>
          {/* Cloud-like shapes */}
          <View style={[styles.cloudShape, styles.cloud1]} />
          <View style={[styles.cloudShape, styles.cloud2]} />
          <View style={[styles.cloudShape, styles.cloud3]} />
          
          {/* Gold speckles */}
          <View style={[styles.speckle, styles.speckle1]} />
          <View style={[styles.speckle, styles.speckle2]} />
          <View style={[styles.speckle, styles.speckle3]} />
          <View style={[styles.speckle, styles.speckle4]} />
          <View style={[styles.speckle, styles.speckle5]} />
        </View>

        {/* Success Icon with Animation */}
        <Animated.View 
          style={[
            styles.successIconContainer,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }]
            }
          ]}
        >
          <View style={styles.successIcon}>
            <Ionicons name="checkmark" size={60} color="#FFFFFF" />
          </View>
        </Animated.View>

        {/* Title and Subtitle below the icon */}
        <View style={styles.textContainer}>
          <Text style={styles.title}>You're all set</Text>
          <Text style={styles.subtitle}>
            Your profile is ready. Start tracking your nutrition and medications to get personalized insights.
          </Text>
        </View>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 400,
    position: 'relative',
  },
  decorativeContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  cloudShape: {
    position: 'absolute',
    borderRadius: 50,
    opacity: 0.3,
  },
  cloud1: {
    width: 120,
    height: 80,
    backgroundColor: '#E6B8AF', // Light purple
    top: 20,
    left: 20,
  },
  cloud2: {
    width: 100,
    height: 60,
    backgroundColor: '#F4A460', // Light orange/peach
    top: 60,
    right: 30,
  },
  cloud3: {
    width: 80,
    height: 50,
    backgroundColor: '#DEB887', // Light brown
    top: 120,
    left: 50,
  },
  speckle: {
    position: 'absolute',
    width: 8,
    height: 8,
    backgroundColor: '#FFD700', // Gold/yellow
    borderRadius: 4,
    opacity: 0.6,
  },
  speckle1: {
    top: 40,
    right: 60,
  },
  speckle2: {
    top: 80,
    left: 80,
  },
  speckle3: {
    top: 140,
    right: 40,
  },
  speckle4: {
    top: 100,
    left: 30,
  },
  speckle5: {
    top: 160,
    right: 80,
  },
  successIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    marginTop: 60,
  },
  successIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#2A9D8F', // Changed from orange to teal
    borderWidth: 3,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  textContainer: {
    alignItems: 'center',
    marginTop: 40,
    paddingHorizontal: 20,
    zIndex: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#002B20', // Changed from brown to dark green
    textAlign: 'center',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#002B20', // Changed from brown to dark green
    textAlign: 'center',
    lineHeight: 24,
  },
}); 