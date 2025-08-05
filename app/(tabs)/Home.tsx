import FloatingCameraButton from '@/components/FloatingCameraButton';
import FloatingCameraScreen from '@/components/FloatingCameraScreen';
import {
  GreetingCard,
  Header,
  MedicationCard,
  NutritionCard,
} from '@/components/home-tab-components';
import HomeMealHistoryCard from '@/components/home-tab-components/HomeMealHistoryCard';
import { useUser } from '@clerk/clerk-expo';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { router } from 'expo-router';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { Medication } from '../../types/analysis';
import { medicationService } from '../../services/medication-service';
import React from 'react';
import { useFocusEffect } from '@react-navigation/native';
// Remove: import { useMedications } from '../MedicationContext';

// Helper functions for time slots
const TIME_ORDER = ['morning', 'afternoon', 'evening', 'bedtime'];
function getCurrentTimeSlot() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'bedtime';
}
function getNextTimeSlot(current: string) {
  const idx = TIME_ORDER.indexOf(current);
  return TIME_ORDER[(idx + 1) % TIME_ORDER.length];
}

// Nutrition data interface
interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  sugar: number;
  mealsLogged?: number;
  mealsGoal?: number;
  streak?: number;
}

export default function HomeScreen() {
  const { user, isLoaded, isSignedIn } = useUser();
  type TabParamList = {
    Home: undefined;
    Log: undefined;
    Medicine: undefined;
    Settings: undefined;
  };
  const navigation = useNavigation<NavigationProp<TabParamList>>();
  const [showCameraScreen, setShowCameraScreen] = useState(false);
  const [cameraScreenClosed, setCameraScreenClosed] = useState(false);
  const [shouldRefreshData, setShouldRefreshData] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [lastAnalysisTime, setLastAnalysisTime] = useState<Date | null>(null);
  

  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [recentMeals, setRecentMeals] = useState<any[]>([]);
  const [mealsLoading, setMealsLoading] = useState(false);
  const [nutritionData, setNutritionData] = useState<NutritionData | null>(null);
  const [nutritionLoading, setNutritionLoading] = useState(false);
  const [lastFocusTime, setLastFocusTime] = useState<Date | null>(null);

  // Function to handle closing the camera screen
  const handleCameraScreenClose = useCallback(() => {
    setShowCameraScreen(false);
    setCameraScreenClosed(true);
  }, []);

  // Create a ref to store the function
  const handleCameraScreenCloseRef = useRef(handleCameraScreenClose);
  handleCameraScreenCloseRef.current = handleCameraScreenClose;

  // Fetch daily nutrition data
  const fetchDailyNutrition = useCallback(async () => {
    if (!user?.primaryEmailAddress?.emailAddress) {
      setNutritionData(null);
      return;
    }

    setNutritionLoading(true);
    try {
      const userEmail = user.primaryEmailAddress.emailAddress;
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      
      const response = await fetch(
        `https://hash-backend-eight.vercel.app/api/daily-nutrition?user_id=${encodeURIComponent(userEmail)}&date=${todayStr}`
      );

      if (response.ok) {
        const data = await response.json();
        
        // Transform API data to match NutritionCard interface
        const transformedData: NutritionData = {
          calories: data.calories || 0,
          protein: data.protein || 0,
          carbs: data.carbs || 0,
          fats: data.fat || 0,
          fiber: data.fiber || 0,
          sugar: data.sugar || 0,
          mealsLogged: data.mealCount || 0, // Use mealCount from API
          mealsGoal: data.mealGoal || 0, // Use mealGoal from API if available
          streak: data.streak || 0 // Use streak from API
        };
        
        setNutritionData(transformedData);
      } else {
        console.error('Failed to fetch nutrition data:', response.status);
        // Set default data if API fails
        setNutritionData({
          calories: 0,
          protein: 0,
          carbs: 0,
          fats: 0,
          fiber: 0,
          sugar: 0,
          mealsLogged: 0,
          mealsGoal: 5,
          streak: 0
        });
      }
    } catch (error) {
      console.error('Error fetching nutrition data:', error);
      // Set default data on error
      setNutritionData({
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
        fiber: 0,
        sugar: 0,
        mealsLogged: 0,
        mealsGoal: 5,
        streak: 0
      });
    } finally {
      setNutritionLoading(false);
    }
  }, [user?.primaryEmailAddress?.emailAddress, recentMeals.length]);

  // Fetch recent meals function
  const fetchRecentMeals = useCallback(async () => {
    if (!user?.primaryEmailAddress?.emailAddress) {
      setRecentMeals([]);
      return;
    }

    setMealsLoading(true);
    try {
      const userEmail = user.primaryEmailAddress.emailAddress;
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      const response = await fetch(
        `https://hash-backend-eight.vercel.app/api/unified-history?user_id=${encodeURIComponent(userEmail)}&date=${todayStr}&limit=5&orderDirection=desc`
      );

      if (response.ok) {
        const data = await response.json();
        setRecentMeals(data.data || []);
      } else if (response.status === 404) {
        // Try fallback route for recent meals
        const fallbackResponse = await fetch(
          `https://hash-backend-eight.vercel.app/api/history?user_id=${encodeURIComponent(userEmail)}&type=analysis&date=${todayStr}&limit=5`
        );
        if (fallbackResponse.ok) {
          const fallbackData = await fallbackResponse.json();
          setRecentMeals(fallbackData || []);
        } else {
          setRecentMeals([]);
        }
      } else {
        setRecentMeals([]);
      }
    } catch (error) {
      console.error('Error fetching recent meals:', error);
      setRecentMeals([]);
    } finally {
      setMealsLoading(false);
    }
  }, [user?.primaryEmailAddress?.emailAddress]);

  // Effect to refresh data when the camera screen is closed
  useEffect(() => {
    if (cameraScreenClosed) {
      setNutritionLoading(true);
      setMealsLoading(true);
      setLoading(true);
      
      Promise.all([
        fetchDailyNutrition(),
        fetchRecentMeals(),
        medicationService.getMedications(user?.primaryEmailAddress?.emailAddress || '').then(data => {
          setMedications(data);
        }).catch(() => {
          setMedications([]);
        })
      ]).finally(() => {
        setNutritionLoading(false);
        setMealsLoading(false);
        setLoading(false);
      });
      
      setCameraScreenClosed(false); // Reset the flag
    }
  }, [cameraScreenClosed, fetchDailyNutrition, fetchRecentMeals, user?.primaryEmailAddress?.emailAddress]);

  // Effect to refresh data when shouldRefreshData is true
  useEffect(() => {
    if (shouldRefreshData) {
      setNutritionLoading(true);
      setMealsLoading(true);
      setLoading(true);
      
      Promise.all([
        fetchDailyNutrition(),
        fetchRecentMeals(),
        medicationService.getMedications(user?.primaryEmailAddress?.emailAddress || '').then(data => {
          setMedications(data);
        }).catch(() => {
          setMedications([]);
        })
      ]).finally(() => {
        setNutritionLoading(false);
        setMealsLoading(false);
        setLoading(false);
        setShouldRefreshData(false); // Reset the flag
      });
    }
  }, [shouldRefreshData, fetchDailyNutrition, fetchRecentMeals, user?.primaryEmailAddress?.emailAddress]);

  // Effect to refresh data when modal is closed
  useEffect(() => {
    if (!showCameraScreen && refreshTrigger > 0) {
      setNutritionLoading(true);
      setMealsLoading(true);
      setLoading(true);
      
      Promise.all([
        fetchDailyNutrition(),
        fetchRecentMeals(),
        medicationService.getMedications(user?.primaryEmailAddress?.emailAddress || '').then(data => {
          setMedications(data);
        }).catch(() => {
          setMedications([]);
        })
      ]).finally(() => {
        setNutritionLoading(false);
        setMealsLoading(false);
        setLoading(false);
        setRefreshTrigger(0); // Reset the trigger
      });
    }
  }, [showCameraScreen, refreshTrigger, fetchDailyNutrition, fetchRecentMeals, user?.primaryEmailAddress?.emailAddress]);

  // Simple effect to refresh data when modal closes
  useEffect(() => {
    if (!showCameraScreen && lastAnalysisTime) {
      const timeSinceAnalysis = Date.now() - lastAnalysisTime.getTime();
      
      if (timeSinceAnalysis < 30000) { // Within 30 seconds
        setNutritionLoading(true);
        setMealsLoading(true);
        setLoading(true);
        
        Promise.all([
          fetchDailyNutrition(),
          fetchRecentMeals(),
          medicationService.getMedications(user?.primaryEmailAddress?.emailAddress || '').then(data => {
            setMedications(data);
          }).catch(() => {
            setMedications([]);
          })
        ]).finally(() => {
          setNutritionLoading(false);
          setMealsLoading(false);
          setLoading(false);
          setLastAnalysisTime(null); // Reset
        });
      }
    }
  }, [showCameraScreen, lastAnalysisTime, fetchDailyNutrition, fetchRecentMeals, user?.primaryEmailAddress?.emailAddress]);

  // Universal effect to refresh data when modal closes
  useEffect(() => {
    if (!showCameraScreen) {
      // Always refresh when modal closes, regardless of timing
      setNutritionLoading(true);
      setMealsLoading(true);
      setLoading(true);
      
      Promise.all([
        fetchDailyNutrition(),
        fetchRecentMeals(),
        medicationService.getMedications(user?.primaryEmailAddress?.emailAddress || '').then(data => {
          setMedications(data);
        }).catch(() => {
          setMedications([]);
        })
      ]).finally(() => {
        setNutritionLoading(false);
        setMealsLoading(false);
        setLoading(false);
      });
    }
  }, [showCameraScreen, fetchDailyNutrition, fetchRecentMeals, user?.primaryEmailAddress?.emailAddress]);



  useEffect(() => {
    const fetchMeds = async () => {
      if (!user?.primaryEmailAddress?.emailAddress) {
        setMedications([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const data = await medicationService.getMedications(user.primaryEmailAddress.emailAddress);
        setMedications(data);
      } catch (error) {
        setMedications([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMeds();
  }, [user?.primaryEmailAddress?.emailAddress]);

  // Fetch recent meals on component mount
  useEffect(() => {
    fetchRecentMeals();
  }, [fetchRecentMeals]);

  // Fetch recent meals when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      const now = new Date();
      setLastFocusTime(now);

      // Refresh if user is available
      if (user?.primaryEmailAddress?.emailAddress) {
        setNutritionLoading(true);
        setMealsLoading(true);
        setLoading(true); // Set loading for medications

        Promise.all([
          fetchDailyNutrition(),
          fetchRecentMeals(), // Fetch recent meals on focus
          medicationService.getMedications(user.primaryEmailAddress.emailAddress).then(data => {
            setMedications(data);
          }).catch(() => {
            setMedications([]);
          }).finally(() => {
            setLoading(false);
          })
        ]).finally(() => {
          setNutritionLoading(false);
          setMealsLoading(false);
        });
      }
    }, [user?.primaryEmailAddress?.emailAddress, fetchDailyNutrition, fetchRecentMeals])
  );

  // Determine next time slot
  const currentSlot = getCurrentTimeSlot();
  const nextSlot = getNextTimeSlot(currentSlot);
  // Filter for next slot medications
  const upcomingMeds = medications.filter(
    med => Array.isArray(med.timeOfDay) && med.timeOfDay.some(
      t => t.toLowerCase() === nextSlot
    )
  );
  // Placeholder user and nutrition data
  const userName = user?.firstName;
  const userAvatar = user?.imageUrl;
  const medication = { name: 'Metformin', dose: '500mg - 1 tablet', time: '2 pm' };

  const handleNotificationPress = () => {
    // Handle notification press
  };

  return (
    <>
      <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 24 }}>
        <Header 
          userAvatar={userAvatar} 
          onNotificationPress={handleNotificationPress}
          onProfilePress={() => {
            setTimeout(() => {
              // Use router to navigate to settings tab
              router.push('/?tab=Settings');
            }, 120);
          }}
        />

        <GreetingCard />

        {lastFocusTime && (
          <Text style={{ fontSize: 10, color: '#B2A77A', textAlign: 'center', marginBottom: 8, marginHorizontal: 20 }}>
            Last refreshed: {lastFocusTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
          </Text>
        )}

        <Text style={styles.sectionTitle}>Today's Nutrition</Text>
        {nutritionLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#FF5A1F" />
            <Text style={styles.loadingText}>Loading nutrition data...</Text>
          </View>
        ) : nutritionData ? (
          <NutritionCard nutrition={nutritionData} />
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No nutrition data available</Text>
            <Text style={styles.emptySubtext}>Log your first meal to see nutrition data</Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>
          Upcoming Medications ({nextSlot.charAt(0).toUpperCase() + nextSlot.slice(1)})
        </Text>
        {loading ? (
          <View style={{ padding: 16, alignItems: 'center' }}>
            <Text>Loading medications...</Text>
          </View>
        ) : upcomingMeds.length === 0 ? (
          <View style={{ padding: 16, alignItems: 'center' }}>
            <Text>No {nextSlot} medications scheduled.</Text>
          </View>
        ) : (
          upcomingMeds.map((med, idx) => (
            <MedicationCard key={med.id ? String(med.id) : `med-${idx}`} medication={med} iconColor="#FE3301" />
          ))
        )}

        <Text style={styles.sectionTitle}>Recent Meals</Text>
        <View style={styles.activityCardWrapper}>
          {mealsLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#FF5A1F" />
              <Text style={styles.loadingText}>Loading recent meals...</Text>
            </View>
          ) : recentMeals.length > 0 ? (
            recentMeals.map((meal, index) => (
              <HomeMealHistoryCard 
                key={meal.id || index} 
                meal={meal} 
                style={[
                  { marginHorizontal: 16 },
                  index === recentMeals.length - 1 ? { marginBottom: 0 } : undefined
                ]}
              />
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No meals logged today yet</Text>
              <Text style={styles.emptySubtext}>Start logging your meals to see them here</Text>
            </View>
          )}
        </View>
      </ScrollView>
      <FloatingCameraButton onPress={() => {
        setShowCameraScreen(true);
      }} />
      {showCameraScreen && (
        <View style={styles.modalOverlay}>
          <FloatingCameraScreen onBack={() => {
            console.log('🔄 Home.tsx - onBack called from FloatingCameraScreen');
            setShowCameraScreen(false);
            // Don't trigger data refresh for "Try Again" - let the component handle its own state
            console.log('🔄 Home.tsx - Modal closed, showCameraScreen set to false');
          }} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    backgroundColor: '#FCF7F2', 
    paddingHorizontal: 0 
  },
  sectionTitle: { 
    fontSize: 17, 
    fontWeight: '700', 
    color: '#524500', 
    marginLeft: 20, 
    marginTop: 18, 
    marginBottom: 4 
  },
  activityCardWrapper: {
    marginBottom: Platform.OS === 'ios' ? 110 : 90, // Tab bar height + extra space
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#B2A77A',
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#524500',
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#B2A77A',
    textAlign: 'center',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.12)',
    zIndex: 999,
  },
}); 