import { useAuth, useUser } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, Modal } from 'react-native';
import OnboardingLayout from './components/OnboardingLayout';
import { useOnboarding } from './components/OnboardingContext';
import { Calendar } from 'react-native-calendars';

export default function OnboardingScreen3() {
  const { user } = useUser();
  const { day, month, year, age, setDay, setMonth, setYear, setAge } = useOnboarding();

  // Track original fetched values
  const [originalDay, setOriginalDay] = useState<number | null>(null);
  const [originalMonth, setOriginalMonth] = useState<number | null>(null);
  const [originalYear, setOriginalYear] = useState<number | null>(null);
  // Loading state for fetch
  const [loading, setLoading] = useState(false);

  // New: Store selected date as string (YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showYearPicker, setShowYearPicker] = useState(false);

  // Ensure selectedDate is set from context when day, month, year are available
  useEffect(() => {
    if (
      day !== undefined && day !== null &&
      month !== undefined && month !== null &&
      year !== undefined && year !== null
    ) {
      // Build date string manually to avoid timezone issues
      const pad = (n: number) => n.toString().padStart(2, '0');
      const dateStr = `${year}-${pad(month + 1)}-${pad(day)}`;
      setSelectedDate(dateStr);
    }
  }, [day, month, year]);

  // Fetch user data on mount only if context is empty
  useEffect(() => {
    if ((day && month && year) || selectedDate) return;
    const fetchUserData = async () => {
      setLoading(true);
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) { setLoading(false); return; }
      try {
        const response = await fetch(`https://hash-backend-eight.vercel.app/api/screen3?user_id=${encodeURIComponent(userEmail)}`);
        if (response.ok) {
          const data = await response.json();
          console.log('Fetched data from DB:', data); // Debug log
          if (data && data.length > 0) {
            // Use capitalized keys from DB
            const d = Number(data[0].Day);
            const m = Number(data[0].Month);
            const y = Number(data[0].Year);
            if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
              setDay(d);
              setMonth(m - 1); // JS months are 0-indexed
              setYear(y);
              setAge(Number(data[0].age) || 0);
              setOriginalDay(d);
              setOriginalMonth(m - 1);
              setOriginalYear(y);
              // Set selectedDate directly based on DB values
              const pad = (n: number) => n.toString().padStart(2, '0');
              setSelectedDate(`${y}-${pad(m)}-${pad(d)}`);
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
  }, [user, day, month, year, setDay, setMonth, setYear, setAge, selectedDate]);

  // Keep selectedDate in sync with day/month/year
  useEffect(() => {
    if (
      day !== undefined && day !== null &&
      month !== undefined && month !== null &&
      year !== undefined && year !== null
    ) {
      const pad = (n: number) => n.toString().padStart(2, '0');
      setSelectedDate(`${year}-${pad(month + 1)}-${pad(day)}`);
    }
  }, [day, month, year]);

  // Helper to calculate age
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

  // New: Handle calendar date selection
  const handleDateSelect = (dateObj: { dateString: string }) => {
    setSelectedDate(dateObj.dateString);
    const [y, m, d] = dateObj.dateString.split('-').map(Number);
    setDay(d);
    setMonth(m - 1); // JS months are 0-indexed
    setYear(y);
  };

  const handleNext = async () => {
    // If no change, skip POST and navigate immediately
    if (
      day === originalDay &&
      month === originalMonth &&
      year === originalYear
    ) {
      router.push('/(onboarding)/screen4');
      return;
    }
    const userEmail = user?.primaryEmailAddress?.emailAddress;
    if (!userEmail) {
      alert('User email not found');
      return;
    }
    const calculatedAge = calculateAge(day, month, year);
    setAge(calculatedAge);
    try {
      const response = await fetch('https://hash-backend-eight.vercel.app/api/screen3', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userEmail,
          Day: day, // No -1
          Month: month + 1, // Store as 1-based in DB
          Year: year, // No -1
          age: calculatedAge,
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to save data');
      }
      router.push('/(onboarding)/screen4');
    } catch (error: any) {
      alert('Error saving data: ' + error.message);
    }
  };

  const handleBack = () => {
    router.push('/(onboarding)/screen2');
  };

  // New: Mark selected date for calendar
  const markedDates = selectedDate
    ? { [selectedDate]: { selected: true, selectedColor: '#524500' } }
    : {};

  // New: Restrict to past dates only
  const todayStr = new Date().toISOString().split('T')[0];

  // Set initial date for calendar to show the selected month
  const initialDate = selectedDate || todayStr;

  // Generate years for picker (from 1900 to current year)
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: currentYear - 1900 + 1 }, (_, i) => currentYear - i);

  const handleYearSelect = (selectedYear: number) => {
    if (selectedDate) {
      const [_, month, day] = selectedDate.split('-');
      const newDate = `${selectedYear}-${month}-${day}`;
      setSelectedDate(newDate);
      const [y, m, d] = newDate.split('-').map(Number);
      setDay(d);
      setMonth(m - 1);
      setYear(y);
    } else {
      // If no date selected, set to January 1st of selected year
      const newDate = `${selectedYear}-01-01`;
      setSelectedDate(newDate);
      setDay(1);
      setMonth(0);
      setYear(selectedYear);
    }
    setShowYearPicker(false);
  };

  return (
    <OnboardingLayout
      title="When were you born?"
      subtitle="We'll use this to personalize your experience"
      screenNumber={3}
      buttonText="Next"
      isButtonActive={!!selectedDate && !loading}
      onButtonPress={handleNext}
      onBackPress={handleBack}
      loading={loading}
    >
      <View style={{ alignItems: 'center', marginTop: 24 }}>
        {/* Year Selector Button */}
        <TouchableOpacity
          style={styles.yearButton}
          onPress={() => setShowYearPicker(true)}
        >
          <Text style={styles.yearButtonText}>
            {year || 'Select Year'}
          </Text>
        </TouchableOpacity>

        <Calendar
          key={selectedDate || 'default'} // Force re-render when selectedDate changes
          onDayPress={handleDateSelect}
          markedDates={markedDates}
          maxDate={todayStr}
          current={initialDate}
          theme={{
            selectedDayBackgroundColor: '#524500',
            todayTextColor: '#FF5A1F',
            arrowColor: '#524500',
            textSectionTitleColor: '#524500',
            monthTextColor: '#524500',
            textDayFontWeight: '500',
            textMonthFontWeight: '700',
            textDayHeaderFontWeight: '600',
          }}
        />
        {selectedDate && (
          <Text style={{ marginTop: 16, fontSize: 16, color: '#524500' }}>
            Selected: {selectedDate}
          </Text>
        )}

        {/* Year Picker Modal */}
        <Modal
          visible={showYearPicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowYearPicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Year</Text>
              <ScrollView style={styles.yearList}>
                {years.map((yearOption) => (
                  <TouchableOpacity
                    key={yearOption}
                    style={[
                      styles.yearOption,
                      year === yearOption && styles.selectedYearOption
                    ]}
                    onPress={() => handleYearSelect(yearOption)}
                  >
                    <Text style={[
                      styles.yearOptionText,
                      year === yearOption && styles.selectedYearOptionText
                    ]}>
                      {yearOption}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowYearPicker(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  datePickerContainer: {
    alignItems: 'center',
   
    marginTop: 40,
  },
  columnHeaders: {
    flexDirection: 'row',
    marginBottom: 20,
    backgroundColor: 'rgba(82, 69, 0, 0.1)',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 20,
  },
  columnHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: '#524500',
    textAlign: 'center',
  },
  pickerContainer: {
    position: 'relative',
    height: 120, // Exactly 3 items * 40px
    width: 280,
  },
  pickerColumns: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerColumn: {
    height: 120,
    position: 'relative',
    overflow: 'hidden',
  },
  selectionIndicator: {
    position: 'absolute',
    top: 40, // Start of center row
    left: 0,
    right: 0,
    height: 40, // Height of center row
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderTopColor: '#524500',
    borderBottomColor: '#524500',
    opacity: 0.3,
    zIndex: 1,
    pointerEvents: 'none',
  },
  pickerScroll: {
    height: 120,
  },
  pickerContent: {
    // Padding is added dynamically
  },
  pickerItem: {
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerItemText: {
    fontSize: 18,
    color: '#7D7562',
    fontWeight: '400',
  },
  selectedItemText: {
    fontSize: 20,
    color: '#524500',
    fontWeight: 'bold',
  },
  // Year picker styles
  yearButton: {
    backgroundColor: 'rgba(42, 157, 143, 0.1)', // Changed to teal with transparency
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2A9D8F', // Changed to teal
  },
  yearButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#002B20', // Changed to dark green
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    width: '80%',
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#002B20', // Changed to dark green
    textAlign: 'center',
    marginBottom: 20,
  },
  yearList: {
    maxHeight: 300,
  },
  yearOption: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0', // Changed to light gray
  },
  selectedYearOption: {
    backgroundColor: 'rgba(42, 157, 143, 0.1)', // Changed to teal with transparency
  },
  yearOptionText: {
    fontSize: 16,
    color: '#002B20', // Changed to dark green
    textAlign: 'center',
  },
  selectedYearOptionText: {
    fontWeight: 'bold',
    color: '#002B20', // Changed to dark green
  },
  cancelButton: {
    marginTop: 20,
    paddingVertical: 12,
    backgroundColor: '#2A9D8F', // Changed from orange to teal
    borderRadius: 25,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
});