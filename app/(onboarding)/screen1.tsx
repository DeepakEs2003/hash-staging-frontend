import { useAuth, useUser } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import React, { useEffect, useState, useRef } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  ActivityIndicator,
  Text,
  TouchableOpacity
} from 'react-native';
import OnboardingLayout from './components/OnboardingLayout';
import { useOnboarding } from './components/OnboardingContext';

export default function OnboardingScreen1() {
  const { signOut } = useAuth();
  const { user } = useUser();
  const { firstName, lastName, phoneNumber, setFirstName, setLastName, setPhoneNumber } = useOnboarding();
  
  // Phone input state
  const [phoneNumberValue, setPhoneNumberValue] = useState('');

  // Track original fetched values
  const [originalFirstName, setOriginalFirstName] = useState('');
  const [originalLastName, setOriginalLastName] = useState('');
  const [originalPhoneNumber, setOriginalPhoneNumber] = useState('');
  // Loading state for fetch
  const [loading, setLoading] = useState(false);

  // Fetch user data on mount or when returning from other screens
  useEffect(() => {
    // Only fetch if we don't have all the data or if we're returning from another screen
    const shouldFetch = !firstName || !lastName || !phoneNumber || (phoneNumber && !phoneNumberValue);
    const fetchUserData = async () => {
      setLoading(true);
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) { setLoading(false); return; }
      
      // If we already have phone number but no phoneNumberValue, set it
      if (phoneNumber && !phoneNumberValue) {
        console.log('Setting existing phone number:', phoneNumber);
        setPhoneNumberValue(phoneNumber);
        setLoading(false);
        return;
      }
      try {
        const response = await fetch(`https://hash-backend-eight.vercel.app/api/screen1?user_id=${encodeURIComponent(userEmail)}`);
        if (response.ok) {
          const data = await response.json();
          if (data && data.length > 0) {
            const fetchedFirstName = data[0].FirstName || '';
            const fetchedLastName = data[0].LastName || '';
            const fetchedPhoneNumber = data[0].PhoneNumber || '';
            
            setFirstName(fetchedFirstName);
            setLastName(fetchedLastName);
            setPhoneNumber(fetchedPhoneNumber);
            setOriginalFirstName(fetchedFirstName);
            setOriginalLastName(fetchedLastName);
            setOriginalPhoneNumber(fetchedPhoneNumber);
            
                         // Set phone number to display in the input
             if (fetchedPhoneNumber) {
               console.log('Setting phone number:', fetchedPhoneNumber);
               setPhoneNumberValue(fetchedPhoneNumber);
             }
          }
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [user, firstName, lastName, phoneNumber, phoneNumberValue, setFirstName, setLastName, setPhoneNumber]);

  // Simple useEffect to handle phone number when returning from other screens
  useEffect(() => {
    if (phoneNumber && !phoneNumberValue) {
      console.log('Setting phone number on return:', phoneNumber);
      setPhoneNumberValue(phoneNumber);
    }
  }, [phoneNumber, phoneNumberValue]);

  const handleNext = async () => {
    if (firstName.trim() && lastName.trim() && phoneNumberValue.trim()) {
      // If no change, skip POST and navigate immediately
      if (
        firstName.trim() === originalFirstName.trim() &&
        lastName.trim() === originalLastName.trim() &&
        phoneNumberValue.trim() === originalPhoneNumber.trim()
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
            PhoneNumber: phoneNumberValue,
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

  const handleBack = () => {
    router.push('/(onboarding)/choice-screen');
  };

  const isFormValid = Boolean(firstName.trim() && lastName.trim() && phoneNumberValue.trim());
  
  // Debug: Log current state
  console.log('Current state:', {
    firstName,
    lastName,
    phoneNumber,
    phoneNumberValue,
    isFormValid,
    originalPhoneNumber
  });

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
          placeholderTextColor="#2A9D8F"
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
          placeholderTextColor="#2A9D8F"
          value={lastName}
          onChangeText={setLastName}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="next"
        />
      </View>

      <View style={[styles.inputContainer, { marginTop: 32 }]}>
        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter phone number"
          placeholderTextColor="#2A9D8F"
          value={phoneNumberValue}
          onChangeText={(text) => {
            console.log('Phone input changed:', text);
            setPhoneNumberValue(text);
            setPhoneNumber(text);
          }}
          keyboardType="phone-pad"
          returnKeyType="done"
          autoCorrect={false}
          autoCapitalize="none"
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
    borderColor: '#2A9D8F', // Changed from brown to teal
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    fontWeight: '400',
    backgroundColor: '#F0F0F0', // Changed from beige to light gray
    color: '#002B20', // Changed to dark green
  },
  label: {
    fontSize: 18,
    fontWeight: '700',
    color: '#002B20', // Changed from brown to dark green
    marginBottom: 8,
  },

}); 