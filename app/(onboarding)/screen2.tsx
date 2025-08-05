import { useAuth, useUser } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    ActivityIndicator
} from 'react-native';
import OnboardingLayout from './components/OnboardingLayout';
import { useOnboarding } from './components/OnboardingContext';
import { Ionicons } from '@expo/vector-icons';

export default function OnboardingScreen2() {
  const { user } = useUser();
  const { gender, setGender } = useOnboarding();

  // Track original fetched value
  const [originalGender, setOriginalGender] = useState('');
  // Loading state for fetch
  const [loading, setLoading] = useState(false);

  // Fetch user data on mount only if context is empty
  useEffect(() => {
    if (gender) return;
    const fetchUserData = async () => {
      setLoading(true);
      console.log('Fetching user data...');
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) { setLoading(false); return; }
      try {
        const response = await fetch(`https://hash-backend-eight.vercel.app/api/screen2?user_id=${encodeURIComponent(userEmail)}`);
        if (response.ok) {
          const data = await response.json();
          console.log('Fetched data:', data);
          if (data && data.length > 0) {
            const normalizedGender = (data[0].gender || '').toLowerCase().trim();
            setGender(normalizedGender);
            setOriginalGender(normalizedGender);
          }
        }
      } catch (error) {
        // Optionally handle error
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [user, gender, setGender]);

  const handleNext = async () => {
    if (gender) {
      // If no change, skip POST and navigate immediately
      if (gender === originalGender) {
        router.push('/(onboarding)/screen3');
        return;
      }
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) {
        alert('User email not found');
        return;
      }
      try {
        const response = await fetch('https://hash-backend-eight.vercel.app/api/screen2', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            user_id: userEmail,
            gender: gender, // <-- changed from 'Gender' to 'gender'
          }),
        });
        if (!response.ok) {
          throw new Error('Failed to save data');
        }
        router.push('/(onboarding)/screen3');
      } catch (error: any) {
        alert('Error saving data: ' + error.message);
      }
    }
  };

  const handleBack = () => {
    router.push('/(onboarding)/screen1');
  };

  const isFormValid = Boolean(gender);

  // Debug log
  console.log('gender:', gender, 'originalGender:', originalGender);

  return (
    <OnboardingLayout
      title="Tell us about yourself"
      subtitle="We'll use this to personalize your experience"
      screenNumber={2}
      buttonText="Next"
      isButtonActive={isFormValid && !loading}
      onButtonPress={handleNext}
      onBackPress={handleBack}
      loading={loading}
    >
      <TouchableOpacity 
        style={[
          styles.genderOption,
          gender === 'male' && styles.genderOptionSelected
        ]}
        onPress={() => setGender('male')}
      >
        <View style={styles.genderIcon}>
          <Ionicons name="male" size={24} color={gender === 'male' ? '#524500' : '#000000'} />
        </View>
        <Text style={[
          styles.genderText,
          gender === 'male' && styles.genderTextSelected
        ]}>Male</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={[
          styles.genderOption,
          gender === 'female' && styles.genderOptionSelected
        ]}
        onPress={() => setGender('female')}
      >
        <View style={styles.genderIcon}>
          <Ionicons name="female" size={24} color={gender === 'female' ? '#524500' : '#000000'} />
        </View>
        <Text style={[
          styles.genderText,
          gender === 'female' && styles.genderTextSelected
        ]}>Female</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={[
          styles.genderOption,
          gender === 'other' && styles.genderOptionSelected
        ]}
        onPress={() => setGender('other')}
      >
        <View style={styles.genderIcon}>
          <Ionicons name="ellipse-outline" size={24} color={gender === 'other' ? '#524500' : '#000000'} />
        </View>
        <Text style={[
          styles.genderText,
          gender === 'other' && styles.genderTextSelected
        ]}>Not to Mention</Text>
      </TouchableOpacity>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  genderOption: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    height: 56,
    backgroundColor: '#F5F5DC',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EDE6D7',
  },
  genderOptionSelected: {
    borderColor: '#988D74',
    borderWidth: 2,
  },
  genderIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8F6F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  genderText: {
    fontSize: 16,
    color: '#524500',
    fontWeight: '500',
  },
  genderTextSelected: {
    color: '#524500',
    fontWeight: '500',
  },
}); 