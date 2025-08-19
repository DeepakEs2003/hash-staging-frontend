import FloatingCameraButton from '@/components/FloatingCameraButton';

import CaloricIntakeCard from '@/components/log-screens/CaloricIntakeCard';
import DateSelector from '@/components/log-screens/DateSelector';
import LogHeader from '@/components/log-screens/LogHeader';
import MealHistoryCard from '@/components/log-screens/MealHistoryCard';
import { useUser } from '@clerk/clerk-expo';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { eventBus } from '@/services/eventBus';

// FamilyMember type
interface FamilyMember {
  id: string;
  name: string;
  relationship: string;
  age?: string;
}

const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getCurrentWeekDays() {
  const today = new Date();
  // getDay: 0 (Sun) - 6 (Sat), we want Monday as start
  const dayOfWeek = today.getDay();
  // Calculate how many days to subtract to get to Monday
  const diffToMonday = (dayOfWeek + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - diffToMonday);
  // Build week array
  const week = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    week.push(d);
  }
  return week;
}

function getInitialDays() {
  const week = getCurrentWeekDays();
  const today = new Date();
  return week.map((date, idx) => {
    const isToday =
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
    const isFuture = date > today && !isToday;
    return {
      label: dayLabels[idx],
      date: date.getDate().toString().padStart(2, '0'),
      isSelected: isToday,
      isFuture, // mark future days
    };
  });
}

const caloricData = {
  calories: 0, // Will be calculated based on selected date
  baseGoal: 1770,
  remaining: 1770,
};

export default function LogScreen() {
  const { user } = useUser();
  const [days, setDays] = useState(getInitialDays());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date()); // Initialize with today's date
  const [showAddMeal, setShowAddMeal] = useState(false);
  const [mealHistory, setMealHistory] = useState<any[]>([]);
  const [totalMealCount, setTotalMealCount] = useState<number>(0);
  const [totalMealAnalysis, setTotalMealAnalysis] = useState<any[]>([]);
  const [totalCalories, setTotalCalories] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [tempSelectedFilter, setTempSelectedFilter] = useState<string>('all');
  const [lastFocusTime, setLastFocusTime] = useState<Date | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [selectedFamilyMembers, setSelectedFamilyMembers] = useState<FamilyMember[]>([{ id: 'me', name: 'Me', relationship: 'self' }]);
  const [tempSelectedFamilyMembers, setTempSelectedFamilyMembers] = useState<FamilyMember[]>([]);
  const [resetToToday, setResetToToday] = useState<boolean>(false);

  useEffect(() => {
    // Update week if the day changes (e.g., at midnight)
    const interval = setInterval(() => {
      setDays(prevDays => {
        const newDays = getInitialDays();
        // Find the currently selected day
        const selectedDay = prevDays.find(d => d.isSelected);
        if (selectedDay) {
          // Try to preserve the selected date
          const matchingDayIndex = newDays.findIndex(d => d.date === selectedDay.date);
          if (matchingDayIndex !== -1) {
            // If the selected date is still in the new week, keep it selected
            return newDays.map((d, i) => ({ ...d, isSelected: i === matchingDayIndex }));
          }
        }
        // If no previous selection or date not found in new week, use default (today)
        return newDays;
      });
    }, 60 * 1000); // check every minute
    return () => clearInterval(interval);
  }, []);

  // Check if the selected date is today
  const today = new Date();
  const isToday = selectedDate &&
    selectedDate.getDate() === today.getDate() &&
    selectedDate.getMonth() === today.getMonth() &&
    selectedDate.getFullYear() === today.getFullYear();

  // Create fetch functions that can be reused


  const fetchDailyNutritionData = useCallback(async () => {
    if (!user?.primaryEmailAddress?.emailAddress) {
      setTotalCalories(0);
      setTotalMealCount(0);
      setTotalMealAnalysis([]);
      return;
    }

    try {
      const userEmail = user.primaryEmailAddress.emailAddress;
      
      // Use the selected date directly
      const selectedDateStr = selectedDate.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      
      // Use daily-nutrition route to get both calories and meal count
      const response = await fetch(
        `https://hash-backend-eight.vercel.app/api/daily-nutrition?user_id=${encodeURIComponent(userEmail)}&date=${selectedDateStr}`
      );

      if (response.ok) {
        const data = await response.json();
        
        // Set calories and meal count from daily-nutrition response
        setTotalCalories(data.calories || 0);
        setTotalMealCount(data.mealCount || 0);
        
        // We still need to fetch raw entries for meal analysis display
        const rawEntriesResponse = await fetch(
          `https://hash-backend-eight.vercel.app/api/unified-history?user_id=${encodeURIComponent(userEmail)}&date=${selectedDateStr}&limit=1000`
        );
        
        if (rawEntriesResponse.ok) {
          const rawData = await rawEntriesResponse.json();
          setTotalMealAnalysis(rawData.data || []);
        } else {
          setTotalMealAnalysis([]);
        }
      } else {
        console.error('Failed to fetch daily nutrition data:', response.status);
        setTotalCalories(0);
        setTotalMealCount(0);
        setTotalMealAnalysis([]);
      }
    } catch (error) {
      console.error('Error fetching daily nutrition data:', error);
      setTotalCalories(0);
      setTotalMealCount(0);
      setTotalMealAnalysis([]);
    }
  }, [selectedDate, user?.primaryEmailAddress?.emailAddress]);

  // Fetch family members when filter modal opens
  useEffect(() => {
    if (showFilterModal && user?.primaryEmailAddress?.emailAddress) {
      const fetchFamilyMembers = async () => {
        try {
          const response = await fetch(
            `https://hash-backend-eight.vercel.app/api/screen8?user_id=${encodeURIComponent(user?.primaryEmailAddress?.emailAddress || '')}`
          );
          if (response.ok) {
            const data = await response.json();
            setFamilyMembers(data.map((member: any) => ({
              id: member.id.toString(),
              name: member.name,
              relationship: member.relationship,
              age: member.age ? member.age.toString() : undefined
            })));
          } else {
            setFamilyMembers([]);
          }
        } catch (error) {
          setFamilyMembers([]);
        }
      };
      fetchFamilyMembers();
    }
  }, [showFilterModal, user?.primaryEmailAddress?.emailAddress]);

  const fetchMealHistory = useCallback(async () => {
    if (!user?.primaryEmailAddress?.emailAddress) {
      setMealHistory([]);
      return;
    }

    setLoading(true);
    try {
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      const typeParam = selectedFilter !== 'all' ? `&type=${selectedFilter}` : '';
      const familyMemberParam = selectedFamilyMembers.length > 0 
        ? `&family_member=${selectedFamilyMembers.map(m => m.name === 'Me' ? 'me' : encodeURIComponent(m.name)).join(',')}` 
        : '&family_member=me';
      
      console.log('🔍 Filter debug - selectedFamilyMembers:', selectedFamilyMembers);
      console.log('🔍 Filter debug - familyMemberParam:', familyMemberParam);
      
      // Check if selectedDate is available
      if (!selectedDate) {
        setMealHistory([]);
        setLoading(false);
        return;
      }

      // Use the selected date directly
      const selectedDateStr = selectedDate.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      console.log('Fetching meal history for date:', selectedDateStr);
      
      // If multiple family members are selected, make separate API calls and combine results
      if (selectedFamilyMembers.length > 1) {
        console.log('🔍 Multiple family members selected, making separate API calls...');
        const allResults = [];
        
        for (const member of selectedFamilyMembers) {
          const memberParam = member.name === 'Me' ? 'me' : encodeURIComponent(member.name);
          const memberUrl = `https://hash-backend-eight.vercel.app/api/unified-history?user_id=${encodeURIComponent(userEmail)}${typeParam}&family_member=${memberParam}&date=${selectedDateStr}&limit=50&orderDirection=desc`;
          console.log(`🔍 Fetching for member ${member.name}:`, memberUrl);
          
          try {
            const memberResponse = await fetch(memberUrl);
            if (memberResponse.ok) {
              const memberData = await memberResponse.json();
              if (memberData.data && Array.isArray(memberData.data)) {
                allResults.push(...memberData.data);
              }
            }
          } catch (error) {
            console.error(`Error fetching data for ${member.name}:`, error);
          }
        }
        
        // Sort combined results by date (newest first)
        allResults.sort((a, b) => new Date(b.created_at || b.createdAt || 0).getTime() - new Date(a.created_at || a.createdAt || 0).getTime());
        
        console.log('🔍 Combined results:', allResults);
        setMealHistory(allResults);
      } else {
        // Single family member or no selection - use original approach
        const url = `https://hash-backend-eight.vercel.app/api/unified-history?user_id=${encodeURIComponent(userEmail)}${typeParam}${familyMemberParam}&date=${selectedDateStr}&limit=50&orderDirection=desc`;
        console.log('🔍 Filter debug - Full URL:', url);
        const response = await fetch(url);

        if (response.ok) {
          const data = await response.json();
          console.log('Fetched meal history data:', data);
          console.log('Meal history array length:', data.data?.length || 0);
          setMealHistory(data.data || []);
        } else if (response.status === 404) {
          // If unified-history route doesn't exist, try the existing history route
          console.log('Unified history route not found, trying existing history route...');
          const fallbackResponse = await fetch(
            `https://hash-backend-eight.vercel.app/api/history?user_id=${encodeURIComponent(userEmail)}&type=analysis&date=${selectedDateStr}&limit=50`
          );
          if (fallbackResponse.ok) {
            const fallbackData = await fallbackResponse.json();
            setMealHistory(fallbackData || []);
          } else {
            console.error('Failed to fetch meal history from fallback route:', fallbackResponse.status);
            setMealHistory([]);
          }
        } else {
          console.error('Failed to fetch meal history:', response.status);
          setMealHistory([]);
        }
      }
    } catch (error) {
      console.error('Error fetching meal history:', error);
      setMealHistory([]);
    } finally {
      setLoading(false);
    }
  }, [selectedDate, user?.primaryEmailAddress?.emailAddress, selectedFilter, selectedFamilyMembers]);

  // Refresh function that can be called when screen comes into focus
  const refreshData = useCallback(() => {
    console.log('Refreshing data on screen focus...');
    fetchDailyNutritionData();
    fetchMealHistory();
  }, [fetchDailyNutritionData, fetchMealHistory]);

  // Handle pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchDailyNutritionData(), fetchMealHistory()]);
    } finally {
      setRefreshing(false);
    }
  }, [fetchDailyNutritionData, fetchMealHistory]);

  // Use focus effect to refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      const now = new Date();
      setLastFocusTime(now);
      console.log('Log screen focused at:', now.toISOString());
      console.log('user email:', user?.primaryEmailAddress?.emailAddress);
      
      // Reset to today's date when tab is focused
      const today = new Date();
      const isDifferentDay = selectedDate.getDate() !== today.getDate() || 
                           selectedDate.getMonth() !== today.getMonth() || 
                           selectedDate.getFullYear() !== today.getFullYear();
      
      if (isDifferentDay) {
        console.log('Resetting to today\'s date on tab focus');
        setSelectedDate(today);
        setResetToToday(true);
        // Reset the flag after a short delay to prevent infinite loops
        setTimeout(() => setResetToToday(false), 100);
      }
      
      // Refresh if user is available
      if (user?.primaryEmailAddress?.emailAddress) {
        console.log('Starting refresh on focus...');
        setLoading(true);
        Promise.all([fetchDailyNutritionData(), fetchMealHistory()]).finally(() => {
          console.log('Refresh on focus completed');
          setLoading(false);
        });
      } else {
        console.log('Skipping refresh on focus - user not available');
      }
    }, [user?.primaryEmailAddress?.emailAddress, fetchDailyNutritionData, fetchMealHistory, selectedDate])
  );



  // Fetch daily nutrition data for selected day
  useEffect(() => {
    fetchDailyNutritionData();
  }, [fetchDailyNutritionData]);

  // Fetch filtered meal history for selected day
  useEffect(() => {
    fetchMealHistory();
  }, [fetchMealHistory]);

  // Debug meal history changes
  useEffect(() => {
    console.log('Meal history updated:', mealHistory.length, 'items');
  }, [mealHistory]);

  // Listen for analysis completion to refresh current day data
  useEffect(() => {
    const refresh = async () => {
      setLoading(true);
      try {
        await Promise.all([fetchDailyNutritionData(), fetchMealHistory()]);
      } finally {
        setLoading(false);
        setLastFocusTime(new Date());
      }
    };
    const listener = () => refresh();
    eventBus.on('analysis:completed', listener);
    return () => eventBus.off('analysis:completed', listener);
  }, [fetchDailyNutritionData, fetchMealHistory]);

  const handleSelectDay = (idx: number) => {
    setDays(days.map((d, i) => ({ ...d, isSelected: i === idx })));
  };

  // New handler for date selection from the enhanced DateSelector
  const handleDateSelect = (selectedDate: Date) => {
    console.log('Date selected:', selectedDate.toISOString());
    setSelectedDate(selectedDate);
    
    // Update the days array to reflect the selected date
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diffToMonday = (dayOfWeek + 6) % 7;
    const monday = new Date(today);
    monday.setDate(today.getDate() - diffToMonday);
    
    // Calculate which day of the week the selected date is
    const selectedDayOfWeek = selectedDate.getDay();
    const adjustedDayOfWeek = selectedDayOfWeek === 0 ? 6 : selectedDayOfWeek - 1; // Convert to Monday=0 format
    
    // Update the days array to select the correct day
    setDays(days.map((d, i) => ({ 
      ...d, 
      isSelected: i === adjustedDayOfWeek 
    })));
    
    // Trigger data fetching for the new date
    console.log('Triggering data fetch for date:', selectedDate.toISOString());
  };

  // Initialize with today's date selected
  useEffect(() => {
    const today = new Date();
    setSelectedDate(today);
    console.log('Initializing with today\'s date:', today.toISOString());
  }, []);

  // Handle reset to today when resetToToday prop changes
  useEffect(() => {
    if (resetToToday) {
      const today = new Date();
      const dayOfWeek = today.getDay();
      const diffToMonday = (dayOfWeek + 6) % 7;
      const monday = new Date(today);
      monday.setDate(today.getDate() - diffToMonday);
      
      // Calculate which day of the week today is
      const todayDayOfWeek = today.getDay();
      const adjustedTodayDayOfWeek = todayDayOfWeek === 0 ? 6 : todayDayOfWeek - 1; // Convert to Monday=0 format
      
      // Update the days array to select today
      setDays(days.map((d, i) => ({ 
        ...d, 
        isSelected: i === adjustedTodayDayOfWeek 
      })));
      
      console.log('Reset to today completed');
    }
  }, [resetToToday, days]);

  const openAddMeal = () => setShowAddMeal(true);
  const closeAddMeal = () => setShowAddMeal(false);
  
  const openFilterModal = () => {
    setTempSelectedFilter(selectedFilter); // Initialize temp with current filter
    // Initialize temp with current family members, or default to "Me" if none selected
    if (selectedFamilyMembers.length > 0) {
      setTempSelectedFamilyMembers([...selectedFamilyMembers]);
    } else {
      setTempSelectedFamilyMembers([{ id: 'me', name: 'Me', relationship: 'self' }]);
    }
    setShowFilterModal(true);
  };
  
  const closeFilterModal = () => {
    setTempSelectedFilter(selectedFilter); // Reset temp to current filter when closing
    setTempSelectedFamilyMembers([...selectedFamilyMembers]); // Reset temp to current family members
    setShowFilterModal(false);
  };
  
  const handleFilterSelect = (filter: string) => {
    setTempSelectedFilter(filter); // Only update temp state, not the actual filter
  };
  // Family member selection
  const handleFamilyMemberSelect = (member: FamilyMember | null) => {
    if (member === null) {
      // Toggle "Me" selection
      const isMeSelected = tempSelectedFamilyMembers.some(m => m.id === 'me');
      if (isMeSelected) {
        setTempSelectedFamilyMembers(tempSelectedFamilyMembers.filter(m => m.id !== 'me'));
      } else {
        setTempSelectedFamilyMembers([...tempSelectedFamilyMembers, { id: 'me', name: 'Me', relationship: 'self' }]);
      }
    } else {
      // Toggle the selected member
      const isSelected = tempSelectedFamilyMembers.some(m => m.id === member.id);
      if (isSelected) {
        setTempSelectedFamilyMembers(tempSelectedFamilyMembers.filter(m => m.id !== member.id));
      } else {
        setTempSelectedFamilyMembers([...tempSelectedFamilyMembers, member]);
      }
    }
  };
  
  const applyFilter = () => {
    setSelectedFilter(tempSelectedFilter); // Apply the temp filter
    setSelectedFamilyMembers([...tempSelectedFamilyMembers]); // Apply the temp family members
    closeFilterModal();
  };

  // Handle meal deletion
  const handleDeleteMeal = async (mealId: string) => {
    Alert.alert(
      'Delete Meal',
      'Are you sure you want to delete this meal entry? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              
              if (!user?.primaryEmailAddress?.emailAddress) {
                Alert.alert('Error', 'User not authenticated');
                return;
              }

              const userEmail = user.primaryEmailAddress.emailAddress;
              
              // Call the delete API endpoint with query parameters
              const response = await fetch(
                `https://hash-backend-eight.vercel.app/api/unified-history?user_id=${encodeURIComponent(userEmail)}&id=${encodeURIComponent(mealId)}`,
                {
                  method: 'DELETE',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                }
              );

              if (response.ok) {
                // Remove the meal from local state immediately for better UX
                setMealHistory(prevHistory => prevHistory.filter(meal => meal.id !== mealId));
                
                // Refresh the data to get updated counts and nutrition info
                await Promise.all([fetchDailyNutritionData(), fetchMealHistory()]);
                
                Alert.alert('Success', 'Meal deleted successfully');
              } else {
                const errorData = await response.json().catch(() => ({}));
                console.error('Delete API error:', errorData);
                throw new Error(errorData.error || 'Failed to delete meal');
              }
            } catch (error) {
              console.error('Error deleting meal:', error);
              Alert.alert('Error', 'Failed to delete meal. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={{ paddingBottom: 24, paddingHorizontal: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#FF5A1F']}
            tintColor="#FF5A1F"
          />
        }
      >
        <LogHeader onRefresh={onRefresh} isRefreshing={refreshing} />
        {lastFocusTime && (
          <Text style={{ fontSize: 10, color: '#B2A77A', textAlign: 'center', marginBottom: 8 }}>
            Last refreshed: {lastFocusTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
          </Text>
        )}
        <DateSelector 
          days={days} 
          onSelect={handleSelectDay} 
          onDateSelect={handleDateSelect}
          selectedDate={selectedDate}
          resetToToday={resetToToday}
        />
        <CaloricIntakeCard data={{ 
          ...caloricData, 
          calories: totalCalories,
          mealsLogged: totalMealCount,
          mealAnalysis: totalMealAnalysis
        }} />
        {/* Replace meal sections with a single heading and filter */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: '#524500' }}>
              Meal Logs
            </Text>
            {selectedFilter !== 'all' && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>
                  {selectedFilter === 'analysis' ? 'Analysis' : 
                   selectedFilter === 'beforeafter' ? 'Comparison' : 
                   selectedFilter === 'meal-stitch' ? 'Meal Stitch' : 
                   selectedFilter.charAt(0).toUpperCase() + selectedFilter.slice(1)}
                </Text>
              </View>
            )}
            {selectedFamilyMembers.length > 0 && (
              <View style={[styles.filterBadge, { backgroundColor: '#10AC84', marginLeft: 4, flexDirection: 'row', alignItems: 'center' }]}> 
                <Ionicons name="people" size={14} color="#fff" style={{ marginRight: 2 }} />
                <Text style={styles.filterBadgeText}>
                  {selectedFamilyMembers.length === 1 
                    ? selectedFamilyMembers[0].name 
                    : selectedFamilyMembers.length === 2
                    ? `${selectedFamilyMembers[0].name}, ${selectedFamilyMembers[1].name}`
                    : selectedFamilyMembers.length === 3
                    ? `${selectedFamilyMembers[0].name}, ${selectedFamilyMembers[1].name}, ${selectedFamilyMembers[2].name}`
                    : `${selectedFamilyMembers[0].name}, ${selectedFamilyMembers[1].name} +${selectedFamilyMembers.length - 2} more`}
                </Text>
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {/* Clear filters button - only show when filters are applied */}
            {(selectedFilter !== 'all' || selectedFamilyMembers.length > 1 || (selectedFamilyMembers.length === 1 && selectedFamilyMembers[0].name !== 'Me')) && (
              <TouchableOpacity 
                onPress={() => {
                  setSelectedFilter('all');
                  setSelectedFamilyMembers([{ id: 'me', name: 'Me', relationship: 'self' }]);
                }} 
                style={styles.clearFilterButton}
              >
                <MaterialIcons name="clear" size={18} color="#FF5A1F" />
                <Text style={styles.clearFilterText}>Clear</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={openFilterModal} style={{ padding: 8, marginLeft: 8 }}>
              <MaterialIcons name="filter-list" size={24} color="#524500" />
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Show meal history when there are meals for the selected day */}
        {(mealHistory.length > 0 || loading) ? (
          <>
            {loading ? (
              <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                <ActivityIndicator size="large" color="#2A9D8F" />
                <Text style={{ marginTop: 16, color: '#2A9D8F', fontSize: 16 }}>
                  Loading your meals...
                </Text>
              </View>
            ) : (
              <>
                {mealHistory.map((meal, index) => (
                  <MealHistoryCard 
                    key={meal.id || index} 
                    meal={meal} 
                    onDelete={handleDeleteMeal}
                    style={index === mealHistory.length - 1 ? { marginBottom: 80 } : undefined}
                  />
                ))}
              </>
            )}
          </>
        ) : (
          /* Show empty state card if no meals are logged or not today */
          <View style={{
            backgroundColor: '#E8F4F1',
            borderRadius: 28,
            paddingVertical: 40,
            paddingHorizontal: 28,
            marginHorizontal: 8,
            marginBottom: 24,
            alignItems: 'center',
            borderWidth: 1.5,
            borderColor: '#B8E6E0',
            shadowColor: '#2A9D8F',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.10,
            shadowRadius: 12,
            elevation: 4,
          }}>
            <View style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: '#D1E8E3',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 18,
            }}>
              <MaterialIcons name="lunch-dining" size={38} color="#2A9D8F" />
            </View>
            <Text style={{ fontSize: 20, color: '#2A9D8F', fontWeight: '800', marginBottom: 8, textAlign: 'center', letterSpacing: 0.2 }}>
              {isToday ? 'No meals yet' : 'No entries found'}
            </Text>
            {isToday ? (
              <>
                <Text style={{ fontSize: 15, color: '#5A7A75', textAlign: 'center', fontWeight: '500', marginTop: 2, letterSpacing: 0.1 }}>
                  Start logging to keep track of your nutrition today.
                </Text>
                <Text style={{ fontSize: 13, color: '#5A7A75', textAlign: 'center', marginTop: 10, fontStyle: 'italic' }}>
                  Tip: Small steps add up—start with your first meal today!
                </Text>
              </>
            ) : (
              <Text style={{ fontSize: 15, color: '#5A7A75', textAlign: 'center', fontWeight: '500', marginTop: 2, letterSpacing: 0.1 }}>
                Looks like you skipped logging meals on this day.
              </Text>
            )}
          </View>
        )}
      </ScrollView>
      
      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent={true}
        animationType="slide"
        onRequestClose={closeFilterModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Header with gradient background */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderContent}>
                <View style={styles.modalTitleContainer}>
                  <MaterialIcons name="filter-list" size={24} color="#002B20" />
                  <Text style={styles.modalTitle}>Filter Meals</Text>
                </View>
                <TouchableOpacity 
                  onPress={closeFilterModal}
                  style={styles.closeButton}
                >
                  <MaterialIcons name="close" size={24} color="#002B20" />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalSubtitle}>Choose what type of meals to display</Text>
            </View>
            
            <View style={styles.filterOptions}>
              {/* Type filter options (existing) */}
              <TouchableOpacity 
                style={[
                  styles.filterOption, 
                  tempSelectedFilter === 'all' && styles.filterOptionSelected
                ]}
                onPress={() => handleFilterSelect('all')}
              >
                <View style={styles.filterOptionContent}>
                  <MaterialIcons 
                    name="restaurant-menu" 
                    size={20} 
                    color={tempSelectedFilter === 'all' ? '#FFFFFF' : '#2A9D8F'} 
                  />
                  <Text style={[
                    styles.filterOptionText,
                    tempSelectedFilter === 'all' && styles.filterOptionTextSelected
                  ]}>
                    All Types
                  </Text>
                  {tempSelectedFilter === 'all' && (
                    <MaterialIcons name="check-circle" size={20} color="#FFFFFF" />
                  )}
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.filterOption, 
                  tempSelectedFilter === 'analysis' && styles.filterOptionSelected
                ]}
                onPress={() => handleFilterSelect('analysis')}
              >
                <View style={styles.filterOptionContent}>
                  <MaterialIcons 
                    name="analytics" 
                    size={20} 
                    color={tempSelectedFilter === 'analysis' ? '#FFFFFF' : '#2A9D8F'} 
                  />
                  <Text style={[
                    styles.filterOptionText,
                    tempSelectedFilter === 'analysis' && styles.filterOptionTextSelected
                  ]}>
                    Analysis
                  </Text>
                  {tempSelectedFilter === 'analysis' && (
                    <MaterialIcons name="check-circle" size={20} color="#FFFFFF" />
                  )}
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.filterOption, 
                  tempSelectedFilter === 'beforeafter' && styles.filterOptionSelected
                ]}
                onPress={() => handleFilterSelect('beforeafter')}
              >
                <View style={styles.filterOptionContent}>
                  <MaterialIcons 
                    name="compare" 
                    size={20} 
                    color={tempSelectedFilter === 'beforeafter' ? '#FFFFFF' : '#2A9D8F'} 
                  />
                  <Text style={[
                    styles.filterOptionText,
                    tempSelectedFilter === 'beforeafter' && styles.filterOptionTextSelected
                  ]}>
                    Comparison
                  </Text>
                  {tempSelectedFilter === 'beforeafter' && (
                    <MaterialIcons name="check-circle" size={20} color="#FFFFFF" />
                  )}
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.filterOption, 
                  tempSelectedFilter === 'meal-stitch' && styles.filterOptionSelected
                ]}
                onPress={() => handleFilterSelect('meal-stitch')}
              >
                <View style={styles.filterOptionContent}>
                  <MaterialIcons 
                    name="camera-alt" 
                    size={20} 
                    color={tempSelectedFilter === 'meal-stitch' ? '#FFFFFF' : '#2A9D8F'} 
                  />
                  <Text style={[
                    styles.filterOptionText,
                    tempSelectedFilter === 'meal-stitch' && styles.filterOptionTextSelected
                  ]}>
                    Meal Stitch
                  </Text>
                  {tempSelectedFilter === 'meal-stitch' && (
                    <MaterialIcons name="check-circle" size={20} color="#FFFFFF" />
                  )}
                </View>
              </TouchableOpacity>
              {/* Family Member filter section */}
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#002B20', marginBottom: 4, marginTop: 16 }}>Family Members</Text>
              <Text style={{ fontSize: 12, color: '#002B20', marginBottom: 8 }}>Select multiple family members including yourself</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row', marginBottom: 8 }}>
                {/* 'Me' option */}
                <TouchableOpacity
                  style={[
                    styles.filterOption,
                    tempSelectedFamilyMembers.some(m => m.id === 'me') && styles.filterOptionSelected,
                    { minWidth: 90, marginRight: 8 }
                  ]}
                  onPress={() => handleFamilyMemberSelect(null)}
                >
                  <View style={styles.filterOptionContent}>
                    <Ionicons name="person" size={20} color={tempSelectedFamilyMembers.some(m => m.id === 'me') ? '#fff' : '#2A9D8F'} />
                    <Text style={[
                      styles.filterOptionText,
                      tempSelectedFamilyMembers.some(m => m.id === 'me') && styles.filterOptionTextSelected
                    ]}>Me</Text>
                    {tempSelectedFamilyMembers.some(m => m.id === 'me') && (
                      <MaterialIcons name="check-circle" size={20} color="#fff" />
                    )}
                  </View>
                </TouchableOpacity>
                {/* Family members */}
                {familyMembers.map((member) => {
                  const isSelected = tempSelectedFamilyMembers.some(m => m.id === member.id);
                  return (
                    <TouchableOpacity
                      key={member.id}
                      style={[
                        styles.filterOption,
                        isSelected && styles.filterOptionSelected,
                        { minWidth: 90, marginRight: 8 }
                      ]}
                      onPress={() => handleFamilyMemberSelect(member)}
                    >
                      <View style={styles.filterOptionContent}>
                        <Ionicons name="person" size={20} color={isSelected ? '#fff' : '#2A9D8F'} />
                        <Text style={[
                          styles.filterOptionText,
                          isSelected && styles.filterOptionTextSelected
                        ]}>{member.name}</Text>
                        {isSelected && (
                          <MaterialIcons name="check-circle" size={20} color="#fff" />
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
            
            {/* Apply button */}
            <TouchableOpacity 
              style={styles.applyButton}
              onPress={applyFilter}
            >
              <Text style={styles.applyButtonText}>Apply Filter</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      
      <FloatingCameraButton onPress={() => Alert.alert('Camera', 'Camera button pressed!')} />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    backgroundColor: '#FFFFFF'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 24,
    margin: 20,
    width: '85%',
    maxWidth: 350,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    backgroundColor: '#2A9D8F',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#002B20',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#002B20',
    fontWeight: '500',
  },
  filterOptions: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    gap: 12,
  },
  filterOption: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: '#F0F0F0',
    borderWidth: 1.5,
    borderColor: '#E9ECEF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  filterOptionSelected: {
    backgroundColor: '#2A9D8F',
    borderColor: '#2A9D8F',
    shadowColor: '#2A9D8F',
    shadowOpacity: 0.2,
  },
  filterOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#002B20',
    flex: 1,
    marginLeft: 12,
  },
  filterOptionTextSelected: {
    color: 'white',
    fontWeight: '700',
  },
  applyButton: {
    backgroundColor: '#2A9D8F',
    marginHorizontal: 24,
    marginBottom: 24,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#2A9D8F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  filterBadge: {
    backgroundColor: '#FF5A1F',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
  },
  filterBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  clearFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF6ED',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFE5D0',
  },
  clearFilterText: {
    color: '#FF5A1F',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
}); 