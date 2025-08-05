import { Ionicons } from '@expo/vector-icons';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import OnboardingLayout from './components/OnboardingLayout';
import { useOnboarding } from './components/OnboardingContext';

interface NutritionGoal {
  id: string;
  title: string;
  icon: string;
}

const nutritionGoals: NutritionGoal[] = [
  {
    id: 'maintain',
    title: 'Maintain weight',
    icon: 'scale'
  },
  {
    id: 'lose',
    title: 'Lose weight',
    icon: 'flame'
  },
  {
    id: 'gain',
    title: 'Gain weight',
    icon: 'fitness'
  },
  {
    id: 'improve',
    title: 'Improve overall nutrition',
    icon: 'heart'
  },
  {
    id: 'custom',
    title: 'Custom Goal',
    icon: 'refresh'
  }
];

const NutritionGoalItem = React.memo(({ 
  goal, 
  isSelected, 
  onSelect 
}: {
  goal: NutritionGoal;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) => {
  return (
    <TouchableOpacity
      style={[styles.goalCard, isSelected && styles.selectedCard]}
      onPress={() => onSelect(goal.id)}
      activeOpacity={0.7}
    >
      <View style={styles.goalContent}>
        <View style={styles.iconContainer}>
          <View style={[styles.iconBackground, isSelected && styles.selectedIconBackground]}>
            <Ionicons 
              name={goal.icon as any} 
              size={24} 
              color={isSelected ? '#F5F5DC' : '#524500'} 
            />
          </View>
        </View>
        <View style={styles.goalText}>
          <Text style={[styles.goalTitle, isSelected && styles.selectedText]}>
            {goal.title}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
});

export default function OnboardingScreen6() {
  const { user } = useUser();
  const {
    nutrition_goal, custom_goal, custom_note,
    setNutritionGoal, setCustomGoal, setCustomNote
  } = useOnboarding();
  const [selectedGoal, setSelectedGoal] = useState('maintain');
  const [customGoal, setCustomGoalInput] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);

  // Track original fetched values
  const [originalNutritionGoal, setOriginalNutritionGoal] = useState('');
  const [originalCustomGoal, setOriginalCustomGoal] = useState('');
  const [originalCustomNote, setOriginalCustomNote] = useState('');
  // Loading state for fetch
  const [loading, setLoading] = useState(false);

  // Fetch user data on mount only if context is empty
  useEffect(() => {
    if (nutrition_goal || custom_goal || custom_note) return;
    const fetchUserData = async () => {
      setLoading(true);
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) { setLoading(false); return; }
      try {
        const response = await fetch(`https://hash-backend-eight.vercel.app/api/screen6?user_id=${encodeURIComponent(userEmail)}`);
        if (response.ok) {
          const data = await response.json();
          if (data && data.length > 0) {
            setNutritionGoal(data[0].nutrition_goal || '');
            setCustomGoal(data[0].custom_goal || '');
            setCustomNote(data[0].custom_note || '');
            setSelectedGoal(data[0].nutrition_goal || 'maintain');
            setCustomGoalInput(data[0].custom_note || '');
            setOriginalNutritionGoal(data[0].nutrition_goal || '');
            setOriginalCustomGoal(data[0].custom_goal || '');
            setOriginalCustomNote(data[0].custom_note || '');
          }
        }
      } catch (error) {
        // Optionally handle error
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [user, nutrition_goal, custom_goal, custom_note, setNutritionGoal, setCustomGoal, setCustomNote]);

  // Sync selectedGoal and customGoal from context when they change
  useEffect(() => {
    if (nutrition_goal) {
      // Try to match by id first, then by label
      const found = nutritionGoals.find(goal => goal.id === nutrition_goal);
      if (found) {
        setSelectedGoal(found.id);
      } else {
        // Try to match by label (for legacy or backend label storage)
        const byLabel = nutritionGoals.find(goal => goal.title === nutrition_goal);
        if (byLabel) {
          setSelectedGoal(byLabel.id);
        }
      }
    }
    if (custom_note) {
      setCustomGoalInput(custom_note);
    }
  }, [nutrition_goal, custom_note]);

  const handleNext = useCallback(async () => {
    // If no change, skip POST and navigate immediately
    if (
      selectedGoal === originalNutritionGoal &&
      (selectedGoal !== 'custom' || (customGoal === originalCustomNote && 'yes' === originalCustomGoal))
    ) {
      router.push('/(onboarding)/screen7');
      return;
    }
    const userEmail = user?.primaryEmailAddress?.emailAddress;
    if (!userEmail) {
      alert('User email not found');
      return;
    }
    // Save to context
    setNutritionGoal(selectedGoal);
    if (selectedGoal === 'custom') {
      setCustomGoal('yes');
      setCustomNote(customGoal);
    } else {
      setCustomGoal('no');
      setCustomNote('');
    }
    // Find the full label for the selected goal
    const selectedGoalObj = nutritionGoals.find(goal => goal.id === selectedGoal);
    const nutritionGoalLabel = selectedGoalObj ? selectedGoalObj.title : selectedGoal;
    // Save to backend
    try {
      const response = await fetch('https://hash-backend-eight.vercel.app/api/screen6', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userEmail,
          nutrition_goal: nutritionGoalLabel,
          custom_goal: selectedGoal === 'custom' ? 'yes' : 'no',
          custom_note: selectedGoal === 'custom' ? customGoal : null,
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to save data');
      }
      router.push('/(onboarding)/screen7');
    } catch (error: any) {
      alert('Error saving data: ' + error.message);
    }
  }, [user, selectedGoal, customGoal, setNutritionGoal, setCustomGoal, setCustomNote, originalNutritionGoal, originalCustomGoal, originalCustomNote]);

  const handleBack = useCallback(() => {
    router.push('/(onboarding)/screen5');
  }, []);

  const handleGoalSelect = useCallback((goalId: string) => {
    setSelectedGoal(goalId);
    // Clear custom goal if switching away from custom
    if (goalId !== 'custom') {
      setCustomGoalInput('');
    } else {
      // Scroll up when custom goal is selected
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      }, 100);
    }
  }, []);

  const isButtonActive = selectedGoal !== 'custom' || (selectedGoal === 'custom' && customGoal.trim().length > 0);

  return (
    <OnboardingLayout
      title="Set your nutrition goals"
      subtitle="We'll use this to personalize your experience"
      screenNumber={6}
      buttonText="Next"
      isButtonActive={isButtonActive && !loading}
      onButtonPress={handleNext}
      onBackPress={handleBack}
      scrollViewRef={scrollViewRef}
      loading={loading}
    >
      <View style={styles.goalsContainer}>
        {nutritionGoals.map((goal) => (
          <NutritionGoalItem
            key={goal.id}
            goal={goal}
            isSelected={selectedGoal === goal.id}
            onSelect={handleGoalSelect}
          />
        ))}
        
        {/* Custom Goal Text Input */}
        {selectedGoal === 'custom' && (
          <View style={styles.customGoalContainer}>
            <Text style={styles.customGoalLabel}>Describe your custom goal:</Text>
            <TextInput
              style={styles.customGoalInput}
              value={customGoal}
              onChangeText={setCustomGoalInput}
              placeholder="e.g., Build muscle while losing fat, Follow keto diet..."
              placeholderTextColor="#7D7562"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        )}
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  goalsContainer: {
    width: '100%',
    gap: 16,
  },
  goalCard: {
    backgroundColor: '#F5F5DC',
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
    backgroundColor: '#F5F5DC',
    borderWidth: 2,
    borderColor: '#524500',
  },
  goalContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    marginRight: 16,
  },
  iconBackground: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F5F5DC',
    borderWidth: 2,
    borderColor: '#524500',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedIconBackground: {
    backgroundColor: '#524500',
    borderColor: '#524500',
  },
  goalText: {
    flex: 1,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#524500',
  },
  selectedText: {
    color: '#524500',
  },
  customGoalContainer: {
    marginTop: 8,
  },
  customGoalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#524500',
    marginBottom: 8,
  },
  customGoalInput: {
    backgroundColor: '#F5F5DC',
    borderWidth: 2,
    borderColor: '#524500',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#524500',
    minHeight: 100,
    textAlignVertical: 'top',
  },
}); 