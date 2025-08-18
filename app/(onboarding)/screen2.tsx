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
    router.push('/(onboarding)/choice-screen');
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
          <Ionicons name="male" size={24} color={gender === 'male' ? '#2A9D8F' : '#002B20'} />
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
          <Ionicons name="female" size={24} color={gender === 'female' ? '#2A9D8F' : '#002B20'} />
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
          <Ionicons name="ellipse-outline" size={24} color={gender === 'other' ? '#2A9D8F' : '#002B20'} />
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
    backgroundColor: '#F0F0F0', // Changed from beige to light gray
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0', // Changed border color
  },
  genderOptionSelected: {
    borderColor: '#2A9D8F', // Changed to teal
    borderWidth: 2,
  },
  genderIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF', // Changed to white
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  genderText: {
    fontSize: 16,
    color: '#002B20', // Changed to dark green
    fontWeight: '500',
  },
  genderTextSelected: {
    color: '#002B20', // Changed to dark green
    fontWeight: '600', // Made selected text slightly bolder
  },
}); 