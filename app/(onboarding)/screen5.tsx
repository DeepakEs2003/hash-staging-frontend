import { useAuth, useUser } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import OnboardingLayout from './components/OnboardingLayout';
import { useOnboarding } from './components/OnboardingContext';

interface ActivityOption {
  id: string;
  title: string;
  description: string;
}

const activityOptions: ActivityOption[] = [
  {
    id: 'sedentary',
    title: 'Sedentary',
    description: '(little to no exercise)'
  },
  {
    id: 'lightly',
    title: 'Lightly Active',
    description: '(1-2 days in week)'
  },
  {
    id: 'moderate',
    title: 'Moderate Active',
    description: '(4 days a week)'
  },
  {
    id: 'very',
    title: 'Very Active',
    description: '(6 days a week)'
  }
];

const ActivityOptionItem = React.memo(({ 
  option, 
  isSelected, 
  onSelect 
}: {
  option: ActivityOption;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) => {
  return (
    <TouchableOpacity
      style={[styles.optionCard, isSelected && styles.selectedCard]}
      onPress={() => onSelect(option.id)}
      activeOpacity={0.7}
    >
      <View style={styles.optionContent}>
        <View style={styles.radioContainer}>
          {isSelected ? (
            <View style={styles.radioSelected}>
              <View style={styles.radioInner} />
            </View>
          ) : (
            <View style={styles.radioUnselected}>
              <View style={styles.radioDot} />
            </View>
          )}
        </View>
        <View style={styles.optionText}>
          <Text style={[styles.optionTitle, isSelected && styles.selectedText]}>
            {option.title}
          </Text>
          <Text style={[styles.optionDescription, isSelected && styles.selectedText]}>
            {option.description}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
});

export default function OnboardingScreen5() {
  const { user } = useUser();
  const { activitylevel, setActivityLevel } = useOnboarding();

  // Track original fetched value
  const [originalActivityLevel, setOriginalActivityLevel] = useState('');
  // Local state for selected activity (for highlight)
  const [selectedActivity, setSelectedActivity] = useState('sedentary');
  // Loading state for fetch
  const [loading, setLoading] = useState(false);

  // Fetch user data on mount only if context is empty
  useEffect(() => {
    if (activitylevel) return;
    const fetchUserData = async () => {
      setLoading(true);
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) { setLoading(false); return; }
      try {
        const response = await fetch(`https://hash-backend-eight.vercel.app/api/screen5?userid=${encodeURIComponent(userEmail)}`);
        if (response.ok) {
          const data = await response.json();
          console.log('Fetched data from DB:', data); // Debug log
          if (data && data.length > 0) {
            let fetched = data[0].activitylevel || '';
            // Try to map label to id if needed (case-insensitive, trimmed)
            const found = activityOptions.find(
              opt => opt.title.trim().toLowerCase() === fetched.trim().toLowerCase()
            );
            if (found) {
              setActivityLevel(found.id);
              setOriginalActivityLevel(found.id);
              setSelectedActivity(found.id);
            } else {
              setActivityLevel(fetched);
              setOriginalActivityLevel(fetched);
              setSelectedActivity(fetched);
            }
          }
        }
      } catch (error) {
        // Optionally handle error
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [user, activitylevel, setActivityLevel]);

  // Sync selectedActivity from context when activitylevel changes
  useEffect(() => {
    if (activitylevel) {
      setSelectedActivity(activitylevel);
    }
  }, [activitylevel]);

  const handleNext = useCallback(async () => {
    // If no change, skip POST and navigate immediately
    if (selectedActivity === originalActivityLevel) {
      router.push('/(onboarding)/screen6');
      return;
    }
    const userEmail = user?.primaryEmailAddress?.emailAddress;
    if (!userEmail) {
      alert('User email not found');
      return;
    }
    // Save to context
    setActivityLevel(selectedActivity || 'sedentary');
    // Find the full label for the selected activity
    const selectedOption = activityOptions.find(opt => opt.id === (selectedActivity || 'sedentary'));
    const activityLabel = selectedOption ? selectedOption.title : (selectedActivity || 'Sedentary');
    // Save to backend
    try {
      const response = await fetch('https://hash-backend-eight.vercel.app/api/screen5', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          activitylevel: activityLabel,
          userid: userEmail,
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to save data');
      }
      router.push('/(onboarding)/screen6');
    } catch (error: any) {
      alert('Error saving data: ' + error.message);
    }
  }, [user, selectedActivity, setActivityLevel, originalActivityLevel]);

  const handleBack = useCallback(() => {
    router.push('/(onboarding)/screen4');
  }, []);

  const handleActivitySelect = useCallback((activityId: string) => {
    setActivityLevel(activityId);
    setSelectedActivity(activityId);
  }, [setActivityLevel]);

  return (
    <OnboardingLayout
      title="Set your activity level?"
      subtitle="We'll use this to personalize your experience"
      screenNumber={5}
      buttonText="Next"
      isButtonActive={!loading}
      onButtonPress={handleNext}
      onBackPress={handleBack}
      loading={loading}
    >
      <View style={styles.optionsContainer}>
        {activityOptions.map((option) => {
          console.log('selectedActivity:', selectedActivity, 'option.id:', option.id);
          return (
            <ActivityOptionItem
              key={option.id}
              option={option}
              isSelected={selectedActivity.trim().toLowerCase() === option.id.trim().toLowerCase()}
              onSelect={handleActivitySelect}
            />
          );
        })}
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  optionsContainer: {
    width: '100%',
    gap: 16,
  },
  optionCard: {
    backgroundColor: '#F0F0F0', // Changed from beige
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedCard: {
    backgroundColor: '#F0F0F0', // Changed from beige
    borderWidth: 2,
    borderColor: '#2A9D8F', // Changed from brown
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioContainer: {
    marginRight: 16,
  },
  radioSelected: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#2A9D8F', // Changed from brown
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F0F0F0', // Changed from beige
  },
  radioUnselected: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#2A9D8F', // Changed from brown
    backgroundColor: '#F0F0F0', // Changed from beige
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#2A9D8F', // Changed from brown
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#002B20', // Changed from brown
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 14,
    color: '#002B20', // Changed from brown
  },
  selectedText: {
    color: '#002B20', // Changed from brown
  },
}); 