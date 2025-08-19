import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView, Dimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface Day {
  label: string;
  date: string;
  isSelected: boolean;
  progress?: number; // 0 to 1
  isFuture?: boolean;
  fullDate?: Date; // Add full date for better date handling
}

interface Week {
  weekStart: Date;
  days: Day[];
  weekLabel: string;
}

interface DateSelectorProps {
  days: Day[];
  onSelect: (index: number) => void;
  selectedDate?: Date; // Add selected date prop
  onDateSelect?: (date: Date) => void; // New callback for date selection
  resetToToday?: boolean; // New prop to trigger reset to today
}

const CIRCLE_SIZE = 28;
const RADIUS = 12;
const STROKE_WIDTH = 3;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SCREEN_WIDTH = Dimensions.get('window').width;
const WEEK_WIDTH = SCREEN_WIDTH - 16; // Account for margins

const DateSelector: React.FC<DateSelectorProps> = ({ days, onSelect, selectedDate, onDateSelect, resetToToday }) => {
  const [weeks, setWeeks] = useState<Week[]>([]);
  const [currentWeekIndex, setCurrentWeekIndex] = useState(0);
  const [isInitialized, setIsInitialized] = useState(false);
  const [shouldScrollToSelectedWeek, setShouldScrollToSelectedWeek] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // Helper functions
  const getWeekStart = (date: Date): Date => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    return new Date(d.setDate(diff));
  };

  const isSameDay = (date1: Date, date2: Date): boolean => {
    return date1.getDate() === date2.getDate() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getFullYear() === date2.getFullYear();
  };

  const getWeekLabel = (weekStart: Date): string => {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    
    return `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  };

  const isSameWeek = (date1: Date, date2: Date): boolean => {
    const week1Start = getWeekStart(date1);
    const week2Start = getWeekStart(date2);
    return isSameDay(week1Start, week2Start);
  };

  const findWeekIndexForDate = (targetDate: Date, weeksArray: Week[]): number => {
    for (let i = 0; i < weeksArray.length; i++) {
      const week = weeksArray[i];
      const weekEnd = new Date(week.weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      
      if (targetDate >= week.weekStart && targetDate <= weekEnd) {
        return i;
      }
    }
    return 10; // Default to current week (index 10)
  };

  // Generate weeks data
  useEffect(() => {
    const generateWeeks = () => {
      const today = new Date();
      const currentWeekStart = getWeekStart(today);
      const generatedWeeks: Week[] = [];
      
      // Generate 10 weeks back and only current week (no future weeks)
      for (let i = -10; i <= 0; i++) {
        const weekStart = new Date(currentWeekStart);
        weekStart.setDate(weekStart.getDate() + (i * 7));
        
        const weekDays: Day[] = [];
        for (let j = 0; j < 7; j++) {
          const date = new Date(weekStart);
          date.setDate(date.getDate() + j);
          
          const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
          const dayNumber = date.getDate().toString();
          const isFuture = date > today;
          
          weekDays.push({
            label: dayName,
            date: dayNumber,
            isSelected: selectedDate ? isSameDay(date, selectedDate) : isSameDay(date, today), // Default to today if no selectedDate
            progress: Math.random() * 1, // Replace with actual progress data
            isFuture,
            fullDate: date,
          });
        }
        
        const weekLabel = getWeekLabel(weekStart);
        generatedWeeks.push({
          weekStart,
          days: weekDays,
          weekLabel,
        });
      }
      
      setWeeks(generatedWeeks);
      
      // Set initial week index based on selected date or current week
      const targetDate = selectedDate || today;
      const weekIndex = findWeekIndexForDate(targetDate, generatedWeeks);
      setCurrentWeekIndex(weekIndex);
      
      // Mark as initialized and trigger scroll if needed
      if (!isInitialized) {
        setIsInitialized(true);
        setShouldScrollToSelectedWeek(true);
      }
    };
    
    generateWeeks();
  }, [selectedDate, resetToToday]); // Add resetToToday to dependencies

  // Handle scrolling to selected week
  useEffect(() => {
    if (weeks.length > 0 && shouldScrollToSelectedWeek) {
      const targetDate = selectedDate || new Date();
      const weekIndex = findWeekIndexForDate(targetDate, weeks);
      
      setTimeout(() => {
        scrollToWeek(weekIndex);
        setCurrentWeekIndex(weekIndex);
        setShouldScrollToSelectedWeek(false);
      }, 100);
    }
  }, [weeks, shouldScrollToSelectedWeek, selectedDate]);

  // Handle reset to today when resetToToday prop changes
  useEffect(() => {
    if (resetToToday && weeks.length > 0) {
      const today = new Date();
      const weekIndex = findWeekIndexForDate(today, weeks);
      
      // Update weeks to select today
      const updatedWeeks = weeks.map((week, wIdx) => ({
        ...week,
        days: week.days.map((day) => ({
          ...day,
          isSelected: isSameDay(day.fullDate!, today),
        })),
      }));
      
      setWeeks(updatedWeeks);
      setCurrentWeekIndex(weekIndex);
      
      setTimeout(() => {
        scrollToWeek(weekIndex);
      }, 100);
    }
  }, [resetToToday]);

  const handleDaySelect = (weekIndex: number, dayIndex: number) => {
    const day = weeks[weekIndex].days[dayIndex];
    if (day.isFuture) return;
    
    // Update selection in all weeks
    const updatedWeeks = weeks.map((week, wIdx) => ({
      ...week,
      days: week.days.map((d, dIdx) => ({
        ...d,
        isSelected: wIdx === weekIndex && dIdx === dayIndex,
      })),
    }));
    
    setWeeks(updatedWeeks);
    
    // Update current week index to show the selected week
    setCurrentWeekIndex(weekIndex);
    
    // Call both callbacks to ensure compatibility
    if (onDateSelect && day.fullDate) {
      onDateSelect(day.fullDate);
    }
    
    // Also call the original onSelect for backward compatibility
    // Calculate the index relative to the current week for the parent component
    const today = new Date();
    const currentWeekStart = getWeekStart(today);
    const selectedDate = day.fullDate;
    
    if (selectedDate) {
      // Calculate days difference from current week start
      const daysDiff = Math.floor((selectedDate.getTime() - currentWeekStart.getTime()) / (1000 * 60 * 60 * 24));
      const weekIndex = Math.floor(daysDiff / 7);
      const dayInWeek = daysDiff % 7;
      
      // If it's the current week, use the day index directly
      if (weekIndex === 0) {
        onSelect(dayInWeek);
      } else {
        // For other weeks, we need to update the parent's days array
        // This will be handled by the parent component when it receives the date
        onSelect(dayInWeek);
      }
    }
  };

  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const newWeekIndex = Math.round(offsetX / WEEK_WIDTH);
    // Prevent scrolling beyond the current week (last week in the array)
    const maxWeekIndex = weeks.length - 1;
    setCurrentWeekIndex(Math.min(newWeekIndex, maxWeekIndex));
  };

  const scrollToWeek = (weekIndex: number) => {
    // Prevent scrolling beyond the current week
    const maxWeekIndex = weeks.length - 1;
    const safeWeekIndex = Math.min(weekIndex, maxWeekIndex);
    
    scrollViewRef.current?.scrollTo({
      x: safeWeekIndex * WEEK_WIDTH,
      animated: true,
    });
  };

  return (
    <View style={styles.container}>
      {/* Week Navigation */}
      <View style={styles.weekNavigation}>
        <TouchableOpacity 
          style={styles.navButton}
          onPress={() => scrollToWeek(Math.max(0, currentWeekIndex - 1))}
        >
          <Text style={styles.navButtonText}>‹</Text>
        </TouchableOpacity>
        
        <View style={styles.weekLabelContainer}>
          <Text style={styles.weekLabelMain}>
            {weeks[currentWeekIndex]?.weekLabel || 'Loading...'}
          </Text>
          <View style={styles.weekLabelUnderline} />
        </View>
        
        <TouchableOpacity 
          style={[styles.navButton, currentWeekIndex >= weeks.length - 1 && styles.navButtonDisabled]}
          onPress={() => scrollToWeek(Math.min(weeks.length - 1, currentWeekIndex + 1))}
          disabled={currentWeekIndex >= weeks.length - 1}
        >
          <Text style={[styles.navButtonText, currentWeekIndex >= weeks.length - 1 && styles.navButtonTextDisabled]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Days ScrollView */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        pagingEnabled
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
        scrollEnabled={true}
      >
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={styles.weekContainer}>
            <View style={styles.row}>
              {week.days.map((day, dayIndex) => {
                const progress = typeof day.progress === 'number' ? day.progress : 0;
                const strokeDashoffset = CIRCUMFERENCE - progress * CIRCUMFERENCE;
                const content = (
                  <>
                    <View >
                      <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE}>
                       
                      </Svg>
                      <Text style={[styles.dayLabel, day.isSelected && styles.selectedDayLabel]}>{day.label}</Text>
                    </View>
                    <View style={styles.dateCircleWrapper}>
                      <View style={[styles.dateCircle, day.isSelected && styles.selectedDateCircle]}>
                        <Text style={[styles.dateText, day.isSelected && styles.selectedDateText]}>{day.date}</Text>
                      </View>
                    </View>
                  </>
                );
                return (
                  <TouchableOpacity
                    key={`${weekIndex}-${dayIndex}`}
                    style={[
                      styles.dayContainer,
                      day.isFuture && { opacity: 0.4 },
                    ]}
                    onPress={() => handleDaySelect(weekIndex, dayIndex)}
                    activeOpacity={day.isFuture ? 1 : 0.8}
                    disabled={day.isFuture}
                  >
                    {day.isSelected ? (
                      <View style={styles.selectedPillBg}>
                        {content}
                      </View>
                    ) : (
                      content
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    marginBottom: 16,
  },
  weekNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2A9D8F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonText: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  navButtonDisabled: {
    backgroundColor: '#E0E0E0',
  },
  navButtonTextDisabled: {
    color: '#B2A77A',
  },
  weekLabelContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 12,
  },
  weekLabelMain: {
    fontSize: 18,
    color: '#002B20',
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  weekLabelUnderline: {
    width: 40,
    height: 3,
    backgroundColor: '#2A9D8F',
    borderRadius: 2,
    marginTop: 4,
  },
  scrollContent: {
    paddingHorizontal: 8,
  },
  weekContainer: {
    width: WEEK_WIDTH,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  dayContainer: {
    alignItems: 'center',
    marginHorizontal: 4,
  },
  selectedPillBg: {
    backgroundColor: '#F0F0F0',
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 2,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'rgba(42, 157, 143, 0.08)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 1,
  },
  progressCircleWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    width: 28,
    height: 28,
    position: 'relative',
  },
  dayLabel: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 28,
    height: 28,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 16,
    color: '#B2A77A',
    fontWeight: '600',
    lineHeight: 28,
  },
  selectedDayLabel: {
    color: '#002B20',
    fontWeight: '700',
  },
  dateCircleWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F3EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedDateCircle: {
    backgroundColor: '#2A9D8F',
  },
  dateText: {
    fontSize: 15,
    color: '#B2A77A',
    fontWeight: '700',
  },
  selectedDateText: {
    color: '#fff',
    fontWeight: '700',
  },
});

export default DateSelector; 