import { useAuth, useUser } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  ActivityIndicator
} from 'react-native';
import OnboardingLayout from './components/OnboardingLayout';
import { useOnboarding } from './components/OnboardingContext';

export default function OnboardingScreen1() {
  const { signOut } = useAuth();
  const { user } = useUser();
  const { firstName, lastName, setFirstName, setLastName } = useOnboarding();

  // Track original fetched values
  const [originalFirstName, setOriginalFirstName] = useState('');
  const [originalLastName, setOriginalLastName] = useState('');
  // Loading state for fetch
  const [loading, setLoading] = useState(false);

  // Fetch user data on mount only if context is empty
  useEffect(() => {
    if (firstName || lastName) return;
    const fetchUserData = async () => {
      setLoading(true);
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) { setLoading(false); return; }
      try {
        const response = await fetch(`https://hash-backend-eight.vercel.app/api/screen1?user_id=${encodeURIComponent(userEmail)}`);
        if (response.ok) {
          const data = await response.json();
          if (data && data.length > 0) {
            setFirstName(data[0].FirstName || '');
            setLastName(data[0].LastName || '');
            setOriginalFirstName(data[0].FirstName || '');
            setOriginalLastName(data[0].LastName || '');
          }
        }
      } catch (error) {
        // Optionally handle error
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [user, firstName, lastName, setFirstName, setLastName]);

  const handleNext = async () => {
    if (firstName.trim() && lastName.trim()) {
      // If no change, skip POST and navigate immediately
      if (
        firstName.trim() === originalFirstName.trim() &&
        lastName.trim() === originalLastName.trim()
      ) {
        router.push('/(onboarding)/screen2');
        return;
      }
      // Get the user's email
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) {
        alert('User email not found');
        return;
      }

      // Send data to backend
      try {
        const response = await fetch('https://hash-backend-eight.vercel.app/api/screen1', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            user_id: userEmail,
            FirstName: firstName,
            LastName: lastName,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to save data');
        }

        // Proceed to next screen
        router.push('/(onboarding)/screen2');
      } catch (error: any) {
        alert('Error saving data: ' + error.message);
      }
    }
  };

  const handleBack = async () => {
    try {
      await signOut();
      console.log('User signed out successfully');
      router.push('/(auth)/welcome');
    } catch (error) {
      console.error('Error signing out:', error);
      // Still redirect even if sign out fails
      router.push('/(auth)/welcome');
    }
  };

  const isFormValid = Boolean(firstName.trim() && lastName.trim());

  return (
    <OnboardingLayout
      title="Tell us about yourself"
      subtitle="We'll use this to personalize your experience"
      screenNumber={1}
      buttonText="Next"
      isButtonActive={isFormValid && !loading}
      onButtonPress={handleNext}
      onBackPress={handleBack}
      loading={loading}
    >
     
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="First name"
          placeholderTextColor="#9A9381"
          value={firstName}
          onChangeText={setFirstName}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="next"
        />
      </View>
      
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Last name"
          placeholderTextColor="#9A9381"
          value={lastName}
          onChangeText={setLastName}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
        />
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  inputContainer: {
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 56,
    borderWidth: 1,
    borderColor: '#7D7562', // Light brown border
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    fontWeight: '400',
    backgroundColor: '#F5F5DC', // Very light beige background
    color: '#333333',
  },
}); 