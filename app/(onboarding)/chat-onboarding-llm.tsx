import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ActivityIndicator,
  Keyboard,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Markdown from 'react-native-markdown-display';
import { useUser, useAuth } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import { useOnboarding } from './components/OnboardingContext';
import { useOnboardingDataContext } from './components/OnboardingDataContext';
import { medicationService } from '../../services/medication-service';
import * as SecureStore from 'expo-secure-store';

const { width: screenWidth } = Dimensions.get('window');

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface OnboardingData {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  gender?: string;
  birthDate?: string;
  age?: number;
  height?: string;
  weight?: string;
  activityLevel?: string;
  nutritionGoal?: string;
  customNutritionGoal?: string;
  medicationName?: string;
  medicationDosage?: string;
  medicationFrequency?: string;
  medicationTime?: string;
  familyMemberName?: string;
  familyMemberRelationship?: string;
  familyMemberAge?: string;
}

const getOnboardingKey = (userId: string) => `onboarding_completed_${userId}`;

export default function ChatOnboardingLLMScreen() {
  const { user } = useUser();
  const { userId } = useAuth();
  const { setOnboardingChoice } = useOnboarding();
  const { forceRefresh } = useOnboardingDataContext();
  
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Hello! 👋 I\'m your AI assistant, and I\'m here to help you set up your HashHealth profile.\n\n✨ **What makes me special?**\nI understand natural language, so you can type however feels comfortable - no need for exact formats!\n\n📝 **What we\'ll cover:**\n• Basic info (name, contact)\n• Health details (height, weight, activity)\n• Nutrition goals\n• Medications (optional)\n• Family members (optional)\n\nLet\'s start with the basics. What\'s your first name?\n\n*Examples: John, Mary-Jane, José*',
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState('firstName');
  const [collectedData, setCollectedData] = useState<OnboardingData>({});
  const [medications, setMedications] = useState<Array<{
    name: string;
    dosage: string;
    frequency: string;
    timeOfDay: string[];
    notes?: string;
  }>>([]);
  const [familyMembers, setFamilyMembers] = useState<Array<{
    name: string;
    relationship: string;
    age?: string;
  }>>([]);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isScrollAtBottom, setIsScrollAtBottom] = useState(true);
  const [inputBarHeight, setInputBarHeight] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  // Animation values
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerTranslateY = useRef(new Animated.Value(-20)).current;
  const inputOpacity = useRef(new Animated.Value(0)).current;
  const inputScale = useRef(new Animated.Value(0.95)).current;
  const typingIndicatorOpacity = useRef(new Animated.Value(0)).current;
  const dot1Opacity = useRef(new Animated.Value(0.3)).current;
  const dot2Opacity = useRef(new Animated.Value(0.3)).current;
  const dot3Opacity = useRef(new Animated.Value(0.3)).current;

  // Helper to calculate age (same logic as original chat-onboarding.tsx)
  function calculateAge(day: number, month: number, year: number): number {
    const today = new Date();
    const birthDate = new Date(year, month, day);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }

  useEffect(() => {
    // Start entrance animations
    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(headerTranslateY, {
        toValue: 0,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(inputOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(inputScale, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const keyboardShowListener = Keyboard.addListener(showEvent, (e) => {
      setKeyboardVisible(true);
      setKeyboardHeight(e.endCoordinates?.height ?? 0);
    });
    const keyboardHideListener = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);
    });

    return () => {
      keyboardShowListener.remove();
      keyboardHideListener.remove();
    };
  }, []);

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  // Show typing indicator when loading
  useEffect(() => {
    if (isLoading) {
      Animated.timing(typingIndicatorOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
      
      // Start typing animation
      const typingAnimation = () => {
        Animated.sequence([
          Animated.timing(dot1Opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(dot2Opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(dot3Opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.parallel([
            Animated.timing(dot1Opacity, { toValue: 0.3, duration: 200, useNativeDriver: true }),
            Animated.timing(dot2Opacity, { toValue: 0.3, duration: 200, useNativeDriver: true }),
            Animated.timing(dot3Opacity, { toValue: 0.3, duration: 200, useNativeDriver: true }),
          ]),
        ]).start(() => {
          if (isLoading) {
            typingAnimation();
          }
        });
      };
      
      typingAnimation();
    } else {
      Animated.timing(typingIndicatorOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
      
      // Reset dots
      dot1Opacity.setValue(0.3);
      dot2Opacity.setValue(0.3);
      dot3Opacity.setValue(0.3);
    }
  }, [isLoading]);

  const processLLMResponse = async (userInput: string) => {
    try {
      const response = await fetch('https://hash-backend-eight.vercel.app/api/onboarding-llm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userMessage: userInput,
          currentStep,
          conversationHistory: messages.slice(-6), // Last 6 messages for context
          collectedData,
          userId: user?.primaryEmailAddress?.emailAddress,
        }),
      });

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to process response');
      }

      const { result } = data;
      
      // Log any warnings from the backend
      if (data.warning) {
        console.warn('LLM Warning:', data.warning);
      }
      
      // Add assistant response
      const assistantMessage: Message = {
        id: Date.now().toString(),
        text: result.assistantResponse,
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);

      // If valid, update collected data and save to backend
      if (result.isValid && result.extractedValue) {
        const newData = {
          ...collectedData,
          [currentStep]: result.normalizedValue || result.extractedValue
        };
        
        // Calculate age for birth date (same logic as original chat-onboarding.tsx)
        if (currentStep === 'birthDate' && result.extractedValue) {
          const birthDate = new Date(result.extractedValue.trim());
          const today = new Date();
          const age = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          const calculatedAge = monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate()) ? age - 1 : age;
          
          newData.age = calculatedAge;
          console.log(`✅ Calculated age: ${calculatedAge} from birth date: ${result.extractedValue}`);
        }
        
        // Add calculated age if available from LLM (fallback)
        if (result.calculatedAge) {
          newData.age = result.calculatedAge;
        }
        
        setCollectedData(newData);
        
        // Save to backend immediately
        await saveDataToBackend(currentStep, result.normalizedValue || result.extractedValue, newData);
        
        // Handle special looping cases
        if (currentStep === 'addAnotherMedication') {
          if (['yes', 'y', '1', 'true'].includes(result.extractedValue?.toLowerCase() || '')) {
            // Reset medication fields for next medication
            setCollectedData(prev => ({
              ...prev,
              medicationName: '',
              medicationDosage: '',
              medicationFrequency: '',
              medicationTime: '',
            }));
            setCurrentStep('medicationName');
            setTimeout(() => {
              askNextQuestion('medicationName');
            }, 1500);
            return;
          } else {
            // User doesn't want to add more medications - continue to next section
            console.log('🏁 User finished adding medications, will save during completion');
          }
        } else if (currentStep === 'addAnotherFamilyMember') {
          if (['yes', 'y', '1', 'true'].includes(result.extractedValue?.toLowerCase() || '')) {
            // Reset family member fields for next member
            setCollectedData(prev => ({
              ...prev,
              familyMemberName: '',
              familyMemberRelationship: '',
              familyMemberAge: '',
            }));
            setCurrentStep('familyMemberName');
            setTimeout(() => {
              askNextQuestion('familyMemberName');
            }, 1500);
            return;
          }
        }
        
        // Move to next step
        if (result.nextStep) {
          setCurrentStep(result.nextStep);
          
          // Ask next question after a short delay
          setTimeout(() => {
            askNextQuestion(result.nextStep);
          }, 1500);
        } else {
          // Onboarding complete
          setTimeout(() => {
            completeOnboarding();
          }, 2000);
        }
      }
    } catch (error) {
      console.error('LLM processing error:', error);
      const errorMessage: Message = {
        id: Date.now().toString(),
        text: 'I encountered an error processing your response. Could you please try again?',
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  const askNextQuestion = (step: string) => {
    const questions: Record<string, string> = {
      lastName: "Great! Now, what's your last name?\n\n*Examples: Smith, Johnson, Garcia-Martinez*",
      
      phoneNumber: "Perfect! What's your phone number?\n\n*Examples:*\n• +1 (555) 123-4567\n• 555-123-4567\n• (555) 123-4567",
      
      gender: "What's your gender?\n\n*Options:*\n• **Male** or **M**\n• **Female** or **F** \n• **Other**",
      
      birthDate: "When were you born? I can understand any date format!\n\n*Examples:*\n• May 15, 1990\n• 1990-05-15\n• 15/05/1990\n• May 15th, 1990",
      
      height: "What's your height? I understand both metric and imperial!\n\n*Examples:*\n• **Feet & Inches:** 5'8\", 5 feet 8 inches, 5ft 8in\n• **Centimeters:** 172 cm, 172cm\n",
      
      weight: "What's your weight? I can handle different units!\n\n*Examples:*\n• **Pounds:** 150 lbs, 150 pounds\n• **Kilograms:** 68 kg, 68 kilograms\n• **Just numbers:** 150 (I'll ask for units)",
      
      activityLevel: "How would you describe your activity level?\n\n*Choose one:*\n• **Sedentary** - Little to no exercise\n• **Lightly Active** - Light exercise 1-3 days/week\n• **Moderately Active** - Moderate exercise 3-5 days/week\n• **Very Active** - Hard exercise 6-7 days/week\n\n*You can also say: \"I work out 3 times a week\" or just \"option 2\"*",
      
      nutritionGoal: "What's your main nutrition goal?\n\n*Choose one:*\n• **Weight Loss** - Lose weight\n• **Weight Gain** - Gain weight  \n• **Maintenance** - Maintain current weight\n• **Health Improvement** - Improve overall nutrition\n• **Custom** - I have a specific goal\n\n*You can also describe it naturally: \"I want to lose 10 pounds\" or say \"option 1\"*",
      
      customNutritionGoal: "Please describe your custom nutrition goal in detail.\n\n*Examples:*\n• \"Build muscle while losing body fat\"\n• \"Manage my diabetes through better nutrition\"\n• \"Train for a marathon with proper fueling\"\n• \"Reduce inflammation and joint pain\"",
      
      medicationName: "What medications are you currently taking?\n\n*Examples:*\n• **Medication names:** Tylenol, Advil, Lipitor\n• **Generic names:** Ibuprofen, Metformin, Lisinopril\n•  **Say 'none' or 'skip' if you don't take any**",
      
      medicationDosage: "What's the dosage of that medication?\n\n*Examples:*\n• **Milligrams:** 10mg, 500 mg",
      
      medicationFrequency: "How often do you take this medication?\n\n*Options:*\n• **Daily** - Every day\n• **Twice Daily** - 2 times per day\n• **Weekly** - Once per week\n• **As Needed** - Only when needed\n\n*You can also say: \"once a day\", \"every morning\", or \"option 1\"*",
      
      medicationTime: "What time of day do you take it?\n\n*Options:*\n• **Morning** - In the morning\n• **Afternoon** - In the afternoon\n• **Evening** - In the evening\n• **Night** - At night/before bed\n\n*You can combine: \"morning and evening\" or say \"before breakfast\"*",
      
      addAnotherMedication: "Would you like to add another medication?\n\n*Options:*\n• **Yes** - Add another medication\n• **No** - Continue to next section\n\n*Note: You can always add medications later in the app!*",
      
      familyMemberName: "Great! Now let's add family members for personalized nutrition insights.\n\nWhat's the name of your first family member?\n\n*Examples:*\n• Sarah, John, Mom, Dad\n• Emma, Michael, Grandma\n• **Say 'skip' if you don't want to add family members now**",
      
      familyMemberRelationship: "What's their relationship to you?\n\n*Examples:*\n• **Immediate family:** Spouse, Daughter, Son, Mother, Father\n• **Extended family:** Sister, Brother, Grandmother, Grandfather\n• **Others:** Partner, Friend, Cousin, Aunt, Uncle",
      
      familyMemberAge: "What's their age? (This helps with personalized recommendations)\n\n*Examples:*\n• 25, 8, 45, 67\n• **Say 'skip' if you prefer not to share**\n\n*Note: This is optional and helps us provide age-appropriate nutrition advice*",
      
      addAnotherFamilyMember: "Would you like to add another family member?\n\n*Options:*\n• **Yes** - Add another family member\n• **No** - Complete onboarding\n\n*Note: You can always add family members later in the app!*",
    };

    const questionText = questions[step];
    if (questionText) {
      const nextMessage: Message = {
        id: Date.now().toString(),
        text: questionText,
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, nextMessage]);
    }
  };

  const saveDataToBackend = async (field: string, value: string, allData: OnboardingData) => {
    const userEmail = user?.primaryEmailAddress?.emailAddress;
    if (!userEmail) return;

    try {
      // Save based on field type - reuse existing API endpoints
      if (field === 'firstName' || field === 'lastName' || field === 'phoneNumber') {
        if (allData.firstName && allData.lastName && allData.phoneNumber) {
          await fetch('https://hash-backend-eight.vercel.app/api/screen1', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: userEmail,
              FirstName: allData.firstName,
              LastName: allData.lastName,
              PhoneNumber: allData.phoneNumber,
            }),
          });
        }
      } else if (field === 'gender') {
        await fetch('https://hash-backend-eight.vercel.app/api/screen2', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: userEmail,
            gender: value,
          }),
        });
      } else if (field === 'birthDate' && allData.age) {
        // Parse the birth date to get Day, Month, Year (same as original)
        const birthDate = new Date(value);
        const day = birthDate.getDate();
        const month = birthDate.getMonth() + 1; // Convert to 1-based month for DB
        const year = birthDate.getFullYear();
        
        // Use the same age calculation logic as original chat-onboarding.tsx
        const calculatedAge = calculateAge(day, month - 1, year); // month - 1 for 0-based calculation

        await fetch('https://hash-backend-eight.vercel.app/api/screen3', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: userEmail,
            Day: day,
            Month: month,
            Year: year,
            age: calculatedAge,
          }),
        });
      } else if (field === 'height' || field === 'weight') {
        if (allData.height && allData.weight) {
          // Parse height and weight similar to original chat-onboarding.tsx
          const heightStr = allData.height.trim().toLowerCase();
          const weightStr = allData.weight.trim().toLowerCase();
          
          let height_ft = '';
          let height_inches = '';
          let height_cm = '';
          let weight_kg = '';
          let weight_lb = '';

          // Parse height
          if (heightStr.includes('ft') || heightStr.includes('feet') || heightStr.includes("'")) {
            const feetMatch = heightStr.match(/(\d+)\s*(?:ft|feet|')/);
            const inchesMatch = heightStr.match(/(\d+)\s*(?:in|inches|")/);
            
            if (feetMatch) {
              height_ft = feetMatch[1];
            }
            if (inchesMatch) {
              height_inches = inchesMatch[1];
            }
          } else if (heightStr.includes('cm')) {
            const cmMatch = heightStr.match(/(\d+)\s*cm/);
            if (cmMatch) {
              height_cm = cmMatch[1];
            }
          }

          // Parse weight
          if (weightStr.includes('kg')) {
            const kgMatch = weightStr.match(/(\d+(?:\.\d+)?)\s*kg/);
            if (kgMatch) {
              weight_kg = kgMatch[1];
            }
          } else if (weightStr.includes('lb') || weightStr.includes('lbs')) {
            const lbMatch = weightStr.match(/(\d+(?:\.\d+)?)\s*lb(?:s)?/);
            if (lbMatch) {
              weight_lb = lbMatch[1];
            }
          }

          await fetch('https://hash-backend-eight.vercel.app/api/screen4', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: userEmail,
              height_ft: height_ft || '',
              height_inches: height_inches || '',
              height_cm: height_cm || '',
              weight_kg: weight_kg || '',
              weight_lb: weight_lb || '',
            }),
          });
        }
      } else if (field === 'activityLevel') {
        // Map activity level to the format expected by screen5
        const activityMapping = {
          'sedentary': 'Sedentary',
          'lightly active': 'Lightly Active',
          'moderately active': 'Moderate Active',
          'very active': 'Very Active'
        };
        
        const activityLabel = activityMapping[value as keyof typeof activityMapping] || value;

        await fetch('https://hash-backend-eight.vercel.app/api/screen5', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            activitylevel: activityLabel,
            userid: userEmail,
          }),
        });
      } else if (field === 'nutritionGoal' || field === 'customNutritionGoal') {
        if (allData.nutritionGoal) {
          let nutritionGoalLabel = '';
          let customGoal = 'no';
          let customNote = null;

          if (allData.nutritionGoal.toLowerCase() === 'custom' && allData.customNutritionGoal) {
            nutritionGoalLabel = 'Custom Goal';
            customGoal = 'yes';
            customNote = allData.customNutritionGoal;
          } else {
            const nutritionGoalMapping = {
              'weight loss': 'Lose weight',
              'weight gain': 'Gain weight',
              'maintenance': 'Maintain weight',
              'health improvement': 'Improve overall nutrition'
            };
            
            nutritionGoalLabel = nutritionGoalMapping[allData.nutritionGoal as keyof typeof nutritionGoalMapping] || allData.nutritionGoal;
            customGoal = 'no';
            customNote = null;
          }

          await fetch('https://hash-backend-eight.vercel.app/api/screen6', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: userEmail,
              nutrition_goal: nutritionGoalLabel,
              custom_goal: customGoal,
              custom_note: customNote,
            }),
                     });
         }
       } else if (field === 'medicationTime') {
         // Add current medication to the medications array (save at end like original)
         if (allData.medicationName && allData.medicationDosage && allData.medicationFrequency && allData.medicationTime) {
           const timeArray = allData.medicationTime.split(',').map(t => t.trim());
           const currentMedication = {
             name: allData.medicationName,
             dosage: allData.medicationDosage,
             frequency: allData.medicationFrequency,
             timeOfDay: timeArray,
             notes: '',
           };
           setMedications(prev => {
             const newMedications = [...prev, currentMedication];
             console.log('✅ Medication added to collection:', currentMedication.name);
             console.log('💊 Total medications in collection:', newMedications.length);
             console.log('📋 All medications:', newMedications);
             return newMedications;
           });
         } else {
           console.log('❌ Missing medication data:', {
             name: allData.medicationName,
             dosage: allData.medicationDosage,
             frequency: allData.medicationFrequency,
             time: allData.medicationTime
           });
         }
       } else if (field === 'familyMemberAge') {
         // Save current family member when age is completed (or skipped)
         if (allData.familyMemberName && allData.familyMemberRelationship) {
           const currentFamilyMember = {
             name: allData.familyMemberName,
             relationship: allData.familyMemberRelationship,
             age: allData.familyMemberAge || undefined,
           };
           setFamilyMembers(prev => [...prev, currentFamilyMember]);
           
           // Save to backend immediately
           try {
             const response = await fetch('https://hash-backend-eight.vercel.app/api/screen8', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({
                 user_id: userEmail,
                 name: currentFamilyMember.name,
                 relationship: currentFamilyMember.relationship,
                 age: currentFamilyMember.age ? parseInt(currentFamilyMember.age) : null,
               }),
             });
             console.log('Family member saved:', currentFamilyMember.name);
           } catch (error) {
             console.error('Error saving family member:', error);
           }
         }
       }
      
      console.log(`✅ Saved ${field}: ${value}`);
    } catch (error) {
      console.error(`❌ Failed to save ${field}:`, error);
    }
  };

  // Function to save medications data (same as original chat-onboarding.tsx)
  const saveMedicationsData = async () => {
    console.log('🔄 Starting to save medications. Count:', medications.length);
    console.log('📋 Medications to save:', medications);
    
    if (medications.length > 0) {
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) {
        console.error('❌ User email not found');
        return;
      }

      console.log('📧 User email:', userEmail);

      try {
        // Save each medication using the medication service
        for (const medication of medications) {
          console.log('💊 Saving medication:', medication.name);
          await medicationService.addMedication(userEmail, {
            name: medication.name,
            dosage: medication.dosage,
            frequency: medication.frequency,
            timeOfDay: medication.timeOfDay,
            notes: medication.notes || '',
          });
          console.log('✅ Medication saved:', medication.name);
        }
        console.log('✅ All medications saved successfully');
      } catch (error) {
        console.error('❌ Error saving medications:', error);
        console.error('❌ Error details:', error);
      }
    } else {
      console.log('ℹ️ No medications to save');
    }
  };

  const completeOnboarding = async () => {
    setIsLoading(true);
    
    try {
      // Save medications if any were collected (same as original)
      await saveMedicationsData();
      
      // Save medication tracking status to denote end of onboarding (like original)
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (userEmail) {
        try {
          await fetch('https://hash-backend-eight.vercel.app/api/screen7', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              medicationtracking: 'true',
              user_id: userEmail,
            }),
          });
          console.log('Medication tracking status saved successfully');
        } catch (error) {
          console.error('Error saving medication tracking status:', error);
        }
      }
      
      const completionMessage: Message = {
        id: Date.now().toString(),
        text: "🎉 Excellent! Your onboarding has been completed successfully!\n\nWe are redirecting you to the main app...",
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, completionMessage]);

      // Mark onboarding as completed
      if (userId) {
        const onboardingKey = getOnboardingKey(userId);
        await SecureStore.setItemAsync(onboardingKey, 'true');
        forceRefresh();
      }
      
      // Navigate to main app
      setTimeout(() => {
        router.replace('/(tabs)/TabsNavigator');
      }, 3000);

    } catch (error) {
      console.error('Onboarding completion error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    if (inputText.trim() && !isLoading) {
      Keyboard.dismiss();
      
      const userMessage: Message = {
        id: Date.now().toString(),
        text: inputText.trim(),
        isUser: true,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, userMessage]);
      const userInput = inputText.trim();
      setInputText('');
      setIsLoading(true);
      
      // Process with LLM
      await processLLMResponse(userInput);
      setIsLoading(false);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleBack = () => {
    router.push('/(onboarding)/choice-screen');
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Enhanced Header */}
        <Animated.View 
          style={[
            styles.header,
            {
              opacity: headerOpacity,
              transform: [{ translateY: headerTranslateY }]
            }
          ]}
        >
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#2A9D8F" />
            </TouchableOpacity>
            <View style={styles.headerTextContainer}>
              <View style={styles.titleRow}>
                <Text style={styles.headerTitle}>AI Onboarding</Text>
                <View style={styles.sparkleContainer}>
                  <Ionicons name="sparkles" size={16} color="#FFD700" />
                  <Ionicons name="sparkles" size={16} color="#FFD700" style={styles.secondSparkle} />
                </View>
              </View>
              <Text style={styles.headerSubtitle}>Smart & Conversational</Text>
              <View style={styles.titleUnderline} />
            </View>
          </View>
        </Animated.View>

        {/* Messages */}
        <ScrollView 
          ref={scrollViewRef}
          style={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.messagesContent, { paddingBottom: (keyboardVisible ? keyboardHeight : 0) + inputBarHeight + 12 }]}
          onContentSizeChange={() => {
            if (isScrollAtBottom) {
              scrollViewRef.current?.scrollToEnd({ animated: true });
            }
          }}
          onScroll={(event) => {
            const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
            const distanceFromBottom = contentSize.height - (contentOffset.y + layoutMeasurement.height);
            setIsScrollAtBottom(distanceFromBottom < 20);
          }}
          scrollEventThrottle={16}
        >
          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.messageContainer,
                message.isUser ? styles.userMessage : styles.botMessage,
              ]}
            >

              <View
                style={[
                  styles.messageBubble,
                  message.isUser ? styles.userBubble : styles.botBubble,
                ]}
              >
                {message.isUser ? (
                  <Text style={[styles.messageText, styles.userText]}>
                    {message.text}
                  </Text>
                ) : (
                  <View style={styles.markdownContainer}>
                    {message.text.includes('For example:') ? (
                      <View>
                        {message.text.split('For example:').map((part, index) => {
                          if (index === 0) {
                            // Main text before examples
                            return (
                              <Markdown
                                key={`main-${index}`}
                                style={{
                                  body: styles.messageText,
                                  text: styles.botText,
                                  paragraph: styles.botText,
                                  strong: { ...styles.botText, fontWeight: 'bold', color: '#2A9D8F' },
                                  em: { ...styles.botText, fontStyle: 'italic', color: '#666666' },
                                }}
                              >
                                {part}
                              </Markdown>
                            );
                          } else {
                            // Examples section with special styling
                            const exampleLines = part.split('\n').filter(line => line.trim());
                            return (
                              <View key={`examples-${index}`} style={styles.examplesContainer}>
                                <Text style={styles.examplesTitle}>For example:</Text>
                                {exampleLines.map((line, lineIndex) => {
                                  const cleanLine = line.replace(/^•\s*/, '').trim();
                                  if (cleanLine) {
                                    return (
                                      <View key={`example-${lineIndex}`} style={styles.exampleItem}>
                                        <Text style={styles.exampleBullet}>•</Text>
                                        <Text style={styles.exampleText}>{cleanLine}</Text>
                                      </View>
                                    );
                                  }
                                  return null;
                                })}
                              </View>
                            );
                          }
                        })}
                      </View>
                    ) : (
                      <Markdown
                        style={{
                          body: styles.messageText,
                          text: styles.botText,
                          paragraph: styles.botText,
                          strong: { ...styles.botText, fontWeight: 'bold', color: '#2A9D8F' },
                          em: { ...styles.botText, fontStyle: 'italic', color: '#666666' },
                        }}
                      >
                        {message.text}
                      </Markdown>
                    )}
                  </View>
                )}
                <Text style={[
                  styles.timestamp,
                  message.isUser ? styles.userTimestamp : styles.botTimestamp
                ]}>
                  {formatTime(message.timestamp)}
                </Text>
              </View>
            </View>
          ))}
          
          {/* Typing Indicator */}
          <Animated.View 
            style={[
              styles.typingIndicator,
              { opacity: typingIndicatorOpacity }
            ]}
          >
            <View style={styles.typingBubble}>
              <View style={styles.typingDots}>
                <Animated.View style={[styles.dot, { opacity: dot1Opacity }]} />
                <Animated.View style={[styles.dot, { opacity: dot2Opacity }]} />
                <Animated.View style={[styles.dot, { opacity: dot3Opacity }]} />
              </View>
            </View>
          </Animated.View>
        </ScrollView>

        {/* Enhanced Input */}
        <Animated.View 
          style={[
            styles.inputContainer, 
            { 
              paddingBottom: keyboardVisible 
                ? (Platform.OS === 'ios' ? 0 : 20) 
                : (Platform.OS === 'ios' ? 10 : 20),
              opacity: inputOpacity,
              transform: [{ scale: inputScale }]
            }
          ]}
        >
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              placeholder="Type your answer..."
              placeholderTextColor="#999999"
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!inputText.trim() || isLoading) && styles.sendButtonDisabled,
              ]}
              onPress={sendMessage}
              disabled={!inputText.trim() || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons
                  name="send"
                  size={20}
                  color="#FFFFFF"
                />
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F8F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2A9D8F',
    letterSpacing: -0.5,
  },
  sparkleContainer: {
    flexDirection: 'row',
    marginLeft: 8,
  },
  secondSparkle: {
    marginLeft: -4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 8,
  },
  titleUnderline: {
    width: 50,
    height: 3,
    backgroundColor: '#2A9D8F',
    borderRadius: 2,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  messagesContent: {
    paddingVertical: 20,
  },
  messageContainer: {
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  userMessage: {
    justifyContent: 'flex-end',
  },
  botMessage: {
    justifyContent: 'flex-start',
  },
  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F0F8F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginBottom: 4,
  },
  messageBubble: {
    maxWidth: '95%',
    minWidth: 60,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    position: 'relative',
  },
  userBubble: {
    backgroundColor: '#2A9D8F',
    alignSelf: 'flex-end',
    borderRadius: 18,
    borderBottomRightRadius: 6,
  },
  botBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E8E8',
    alignSelf: 'flex-start',
    width: '95%',
    borderRadius: 18,
    borderBottomLeftRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    flexShrink: 1,
  },
  userText: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  botText: {
    color: '#333333',
  },
  timestamp: {
    fontSize: 11,
    marginTop: 6,
  },
  userTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)',
    alignSelf: 'flex-end',
  },
  botTimestamp: {
    color: '#999999',
    alignSelf: 'flex-start',
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  typingBubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2A9D8F',
  },

  inputContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: Platform.OS === 'ios' ? 'center' : 'flex-end',
    backgroundColor: '#F8F9FA',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 8 : 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#333333',
    maxHeight: 100,
    paddingVertical: Platform.OS === 'ios' ? 8 : 6,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2A9D8F',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sendButtonDisabled: {
    backgroundColor: '#E0E0E0',
    shadowOpacity: 0,
    elevation: 0,
  },
  markdownContainer: {
    flex: 1,
    width: '100%',
  },
  examplesContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#2A9D8F',
  },
  examplesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2A9D8F',
    marginBottom: 8,
  },
  exampleItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  exampleBullet: {
    fontSize: 16,
    color: '#2A9D8F',
    marginRight: 8,
    marginTop: 2,
  },
  exampleText: {
    fontSize: 15,
    color: '#333333',
    flex: 1,
    lineHeight: 20,
  },
}); 