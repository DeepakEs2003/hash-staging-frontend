import { useAuth, useUser } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, Alert, TextInput } from 'react-native';
import OnboardingLayout from './components/OnboardingLayout';
import { useOnboarding } from './components/OnboardingContext';
import { Ionicons } from '@expo/vector-icons';

// Add validation errors interface
interface ValidationErrors {
  heightFt?: string;
  heightInches?: string;
  heightCm?: string;
  weightKg?: string;
  weightLb?: string;
}

export default function OnboardingScreen4() {
  const { user } = useUser();
  const {
    height_ft, height_inches, height_cm, weight_kg, weight_lb,
    setHeightFt, setHeightInches, setHeightCm, setWeightKg, setWeightLb
  } = useOnboarding();

  // Track original fetched values
  const [originalHeightFt, setOriginalHeightFt] = useState('');
  const [originalHeightInches, setOriginalHeightInches] = useState('');
  const [originalHeightCm, setOriginalHeightCm] = useState('');
  const [originalWeightKg, setOriginalWeightKg] = useState('');
  const [originalWeightLb, setOriginalWeightLb] = useState('');
  // Loading state for fetch
  const [loading, setLoading] = useState(false);

  // Add validation errors state
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});

  const [heightUnit, setHeightUnit] = useState('ft');
  const [weightUnit, setWeightUnit] = useState('kg');
  const [selectedHeightFeet, setSelectedHeightFeet] = useState(5);
  const [selectedHeightInches, setSelectedHeightInches] = useState(8);
  const [selectedHeightCm, setSelectedHeightCm] = useState(170);
  const [selectedWeight, setSelectedWeight] = useState(70);

  // Validation functions
  const validateHeight = useCallback((value: number, unit: 'ft' | 'in' | 'cm'): string | undefined => {
    switch (unit) {
      case 'ft':
        if (value < 1 || value > 8) return 'Height must be between 1-8 feet';
        break;
      case 'in':
        if (value < 0 || value > 11) return 'Inches must be between 0-11';
        break;
      case 'cm':
        if (value < 30 || value > 272) return 'Height must be between 30-272 cm';
        break;
    }
    
    return undefined;
  }, []);

  const validateWeight = useCallback((value: number, unit: 'kg' | 'lb'): string | undefined => {
    switch (unit) {
      case 'kg':
        if (value < 2 || value > 635) return 'Weight must be between 2-635 kg';
        break;
      case 'lb':
        if (value < 4.4 || value > 1400) return 'Weight must be between 4.4-1400 lbs';
        break;
    }
    
    return undefined;
  }, []);

  // Enhanced handlers with validation
  const handleHeightFeetChange = useCallback((value: number) => {
    setSelectedHeightFeet(value);
    const error = validateHeight(value, 'ft');
    setValidationErrors(prev => ({
      ...prev,
      heightFt: error
    }));
  }, [validateHeight]);

  const handleHeightInchesChange = useCallback((value: number) => {
    setSelectedHeightInches(value);
    const error = validateHeight(value, 'in');
    setValidationErrors(prev => ({
      ...prev,
      heightInches: error
    }));
  }, [validateHeight]);

  const handleHeightCmChange = useCallback((value: number) => {
    setSelectedHeightCm(value);
    const error = validateHeight(value, 'cm');
    setValidationErrors(prev => ({
      ...prev,
      heightCm: error
    }));
  }, [validateHeight]);

  const handleWeightChange = useCallback((value: number) => {
    setSelectedWeight(value);
    const error = validateWeight(value, weightUnit as 'kg' | 'lb');
    setValidationErrors(prev => ({
      ...prev,
      [weightUnit === 'kg' ? 'weightKg' : 'weightLb']: error
    }));
  }, [validateWeight, weightUnit]);

  // Add handler for direct text input
  const handleWeightTextChange = useCallback((text: string) => {
    // Allow empty string for better UX
    if (text === '') {
      setSelectedWeight(0);
      setValidationErrors(prev => ({
        ...prev,
        [weightUnit === 'kg' ? 'weightKg' : 'weightLb']: undefined
      }));
      return;
    }
    
    const value = parseFloat(text);
    if (!isNaN(value)) {
      setSelectedWeight(value);
      const error = validateWeight(value, weightUnit as 'kg' | 'lb');
      setValidationErrors(prev => ({
        ...prev,
        [weightUnit === 'kg' ? 'weightKg' : 'weightLb']: error
      }));
    }
  }, [validateWeight, weightUnit]);

  const handleHeightFeetTextChange = useCallback((text: string) => {
    // Allow empty string for better UX
    if (text === '') {
      setSelectedHeightFeet(0);
      setValidationErrors(prev => ({
        ...prev,
        heightFt: undefined
      }));
      return;
    }
    
    const value = parseInt(text);
    if (!isNaN(value)) {
      setSelectedHeightFeet(value);
      const error = validateHeight(value, 'ft');
      setValidationErrors(prev => ({
        ...prev,
        heightFt: error
      }));
    }
  }, [validateHeight]);

  const handleHeightInchesTextChange = useCallback((text: string) => {
    // Allow empty string for better UX
    if (text === '') {
      setSelectedHeightInches(0);
      setValidationErrors(prev => ({
        ...prev,
        heightInches: undefined
      }));
      return;
    }
    
    const value = parseInt(text);
    if (!isNaN(value)) {
      setSelectedHeightInches(value);
      const error = validateHeight(value, 'in');
      setValidationErrors(prev => ({
        ...prev,
        heightInches: error
      }));
    }
  }, [validateHeight]);

  const handleHeightCmTextChange = useCallback((text: string) => {
    // Allow empty string for better UX
    if (text === '') {
      setSelectedHeightCm(0);
      setValidationErrors(prev => ({
        ...prev,
        heightCm: undefined
      }));
      return;
    }
    
    const value = parseInt(text);
    if (!isNaN(value)) {
      setSelectedHeightCm(value);
      const error = validateHeight(value, 'cm');
      setValidationErrors(prev => ({
        ...prev,
        heightCm: error
      }));
    }
  }, [validateHeight]);

  // Initialize local state from context when returning to this screen
  useEffect(() => {
    // Height
    if (height_ft && height_inches) {
      setHeightUnit('ft');
      setSelectedHeightFeet(Number(height_ft) || 5);
      setSelectedHeightInches(Number(height_inches) || 0);
    } else if (height_cm) {
      setHeightUnit('cm');
      setSelectedHeightCm(Number(height_cm) || 170);
    }
    // Weight
    if (weight_kg) {
      setWeightUnit('kg');
      setSelectedWeight(Number(weight_kg) || 70);
    } else if (weight_lb) {
      setWeightUnit('lb');
      setSelectedWeight(Number(weight_lb) || 150);
    }
  }, [height_ft, height_inches, height_cm, weight_kg, weight_lb]);

  // Fetch user data on mount only if context is empty
  useEffect(() => {
    if (height_ft || height_inches || height_cm || weight_kg || weight_lb) return;
    const fetchUserData = async () => {
      setLoading(true);
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) { setLoading(false); return; }
      try {
        const response = await fetch(`https://hash-backend-eight.vercel.app/api/screen4?user_id=${encodeURIComponent(userEmail)}`);
        if (response.ok) {
          const data = await response.json();
          if (data && data.length > 0) {
            setHeightFt(data[0].height_ft || '');
            setHeightInches(data[0].height_inches || '');
            setHeightCm(data[0].height_cm || '');
            setWeightKg(data[0].weight_kg || '');
            setWeightLb(data[0].weight_lb || '');
            setOriginalHeightFt(data[0].height_ft || '');
            setOriginalHeightInches(data[0].height_inches || '');
            setOriginalHeightCm(data[0].height_cm || '');
            setOriginalWeightKg(data[0].weight_kg || '');
            setOriginalWeightLb(data[0].weight_lb || '');
          }
        }
      } catch (error) {
        // Optionally handle error
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [user, height_ft, height_inches, height_cm, weight_kg, weight_lb, setHeightFt, setHeightInches, setHeightCm, setWeightKg, setWeightLb]);

  const handleNext = useCallback(async () => {
    // Check for validation errors
    const hasErrors = Object.values(validationErrors).some(error => error);
    if (hasErrors) {
      Alert.alert('Validation Error', 'Please fix the validation errors before continuing. Check that measurement values are within valid ranges.');
      return;
    }

    // If no change, skip POST and navigate immediately
    const newHeightFt = heightUnit === 'ft' ? String(selectedHeightFeet) : '';
    const newHeightInches = heightUnit === 'ft' ? String(selectedHeightInches) : '';
    const newHeightCm = heightUnit === 'cm' ? String(selectedHeightCm) : '';
    const newWeightKg = weightUnit === 'kg' ? String(selectedWeight) : '';
    const newWeightLb = weightUnit === 'lb' ? String(selectedWeight) : '';
    if (
      newHeightFt === originalHeightFt &&
      newHeightInches === originalHeightInches &&
      newHeightCm === originalHeightCm &&
      newWeightKg === originalWeightKg &&
      newWeightLb === originalWeightLb
    ) {
      router.push('/(onboarding)/screen5');
      return;
    }
    const userEmail = user?.primaryEmailAddress?.emailAddress;
    if (!userEmail) {
      alert('User email not found');
      return;
    }
    // Save to context
    if (heightUnit === 'ft') {
      setHeightFt(String(selectedHeightFeet));
      setHeightInches(String(selectedHeightInches));
      setHeightCm('');
    } else {
      setHeightFt('');
      setHeightInches('');
      setHeightCm(String(selectedHeightCm));
    }
    if (weightUnit === 'kg') {
      setWeightKg(String(selectedWeight));
      setWeightLb('');
    } else {
      setWeightKg('');
      setWeightLb(String(selectedWeight));
    }
    // Save to backend
    try {
      const response = await fetch('https://hash-backend-eight.vercel.app/api/screen4', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userEmail,
          height_ft: newHeightFt,
          height_inches: newHeightInches,
          height_cm: newHeightCm,
          weight_kg: newWeightKg,
          weight_lb: newWeightLb,
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to save data');
      }
      router.push('/(onboarding)/screen5');
    } catch (error: any) {
      alert('Error saving data: ' + error.message);
    }
  }, [user, heightUnit, weightUnit, selectedHeightFeet, selectedHeightInches, selectedHeightCm, selectedWeight, setHeightFt, setHeightInches, setHeightCm, setWeightKg, setWeightLb, originalHeightFt, originalHeightInches, originalHeightCm, originalWeightKg, originalWeightLb, validationErrors]);

  const handleBack = useCallback(() => {
    router.push('/(onboarding)/screen3');
  }, []);

  const handleHeightUnitChange = useCallback((value: string) => {
    setHeightUnit(value);
    // Clear validation errors when switching units
    setValidationErrors(prev => ({
      ...prev,
      heightFt: undefined,
      heightInches: undefined,
      heightCm: undefined
    }));
  }, []);

  const handleWeightUnitChange = useCallback((value: string) => {
    setWeightUnit(value);
    // Clear validation errors when switching units
    setValidationErrors(prev => ({
      ...prev,
      weightKg: undefined,
      weightLb: undefined
    }));
  }, []);

  // Generate arrays for picker data
  const feet = Array.from({ length: 8 }, (_, i) => i + 1);
  const inches = Array.from({ length: 12 }, (_, i) => i);
  const cmData = Array.from({ length: 200 }, (_, i) => i + 50);
  const weightKg = Array.from({ length: 200 }, (_, i) => i + 1);
  const weightLb = Array.from({ length: 440 }, (_, i) => i + 1);

  const UnitToggle = ({ 
    options, 
    selectedValue, 
    onValueChange 
  }: {
    options: string[];
    selectedValue: string;
    onValueChange: (value: string) => void;
  }) => {
    return (
      <View style={styles.unitToggle}>
        {options.map((option) => (
          <TouchableOpacity
            key={option}
            style={[
              styles.unitOption,
              selectedValue === option && styles.unitOptionSelected
            ]}
            onPress={() => onValueChange(option)}
          >
            <Text style={[
              styles.unitText,
              selectedValue === option && styles.unitTextSelected
            ]}>
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const PickerColumn = ({ 
    data, 
    selectedValue, 
    onValueChange, 
    width = 80,
    suffix = ''
  }: {
    data: number[];
    selectedValue: number;
    onValueChange: (value: number) => void;
    width?: number;
    suffix?: string;
  }) => {
    const scrollViewRef = useRef<ScrollView>(null);
    const ITEM_HEIGHT = 40;

    // Function to get the correct index for the selected value
    const getSelectedIndex = () => {
      return data.findIndex(item => item === selectedValue);
    };

    // Function to scroll to the selected item
    const scrollToSelected = (index: number) => {
      if (scrollViewRef.current && index >= 0) {
        scrollViewRef.current.scrollTo({
          y: index * ITEM_HEIGHT,
          animated: true,
        });
      }
    };

    // Handle scroll end - snap to nearest item and update selection
    const handleScrollEnd = (event: any) => {
      const yOffset = event.nativeEvent.contentOffset.y;
      const index = Math.round(yOffset / ITEM_HEIGHT);
      const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
      
      // Update selected value
      const newValue = data[clampedIndex];
      onValueChange(newValue);
      
      // Snap to exact position
      scrollToSelected(clampedIndex);
    };

    // Handle item press
    const handleItemPress = (item: number) => {
      const index = data.findIndex(dataItem => dataItem === item);
      onValueChange(item);
      scrollToSelected(index);
    };

    // Scroll to selected item when component mounts or selectedValue changes
    useEffect(() => {
      const index = getSelectedIndex();
      if (index >= 0) {
        // Use requestAnimationFrame for minimal delay
        requestAnimationFrame(() => scrollToSelected(index));
      }
    }, [selectedValue]);

    // Create padded data to ensure we always have items above and below
    const paddedData = [
      ...data.slice(-1), // Add last item at the beginning
      ...data,
      ...data.slice(0, 1), // Add first item at the end
    ];

    return (
      <View style={[styles.pickerColumn, { width }]}>
        {/* Selection indicator */}
        <View style={styles.selectionIndicator} />
        
        <ScrollView
          ref={scrollViewRef}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          style={styles.pickerScroll}
          contentContainerStyle={[styles.pickerContent, { paddingVertical: ITEM_HEIGHT }]}
          onMomentumScrollEnd={handleScrollEnd}
          scrollEventThrottle={16}
          bounces={false}
          overScrollMode="never"
        >
          {paddedData.map((item, paddedIndex) => {
            // Calculate the original index (accounting for padding)
            const originalIndex = paddedIndex === 0 ? data.length - 1 : 
                                 paddedIndex === paddedData.length - 1 ? 0 : 
                                 paddedIndex - 1;
            // For numbers, find the index and shift by -1
            const idx = data.findIndex(d => d === selectedValue);
            const isSelected = (originalIndex === ((idx - 1 + data.length) % data.length));
            return (
              <TouchableOpacity
                key={`${item}-${paddedIndex}`}
                style={styles.pickerItem}
                onPress={() => handleItemPress(item)}
                activeOpacity={0.7}
              >
                <Text style={[
                  styles.pickerItemText,
                  isSelected && styles.selectedItemText
                ]}>
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        
        {/* Fixed center suffix indicator */}
        {suffix && (
          <View style={styles.centerSuffix}>
            <Text style={styles.centerSuffixText}>{suffix}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <OnboardingLayout
      title="Add Your height & weight"
      subtitle="We'll use this to personalize your experience"
      screenNumber={4}
      buttonText="Next"
      isButtonActive={true && !loading}
      onButtonPress={handleNext}
      onBackPress={handleBack}
      loading={loading}
    >
      {/* Height and Weight Container */}
      <View style={styles2.cardsContainer}>
        {/* Height Card */}
        <View style={styles2.card}>
          <Ionicons name="resize" size={32} color="#2A9D8F" style={styles2.icon} />
          <Text style={styles2.cardLabel}>Height</Text>
          <UnitToggle
            options={['ft', 'cm']}
            selectedValue={heightUnit}
            onValueChange={handleHeightUnitChange}
          />
          <View style={styles2.pickerRow}>
            {heightUnit === 'ft' ? (
              <>
                <View style={styles2.pickerCol}>
                  <TextInput
                    style={styles2.textInput}
                    value={String(selectedHeightFeet)}
                    onChangeText={handleHeightFeetTextChange}
                    keyboardType="numeric"
                    textAlign="center"
                    maxLength={1}
                    selectTextOnFocus={true}
                    onFocus={(e) => e.target.setNativeProps({ selection: { start: 0, end: String(selectedHeightFeet).length } })}
                  />
                  <Text style={styles2.pickerSuffix}>ft</Text>
                  <View style={styles2.pickerButtons}>
                    <TouchableOpacity onPress={() => handleHeightFeetChange(Math.max(1, selectedHeightFeet - 1))} style={styles2.pickerBtn}><Ionicons name="remove" size={20} color="#2A9D8F" /></TouchableOpacity>
                    <TouchableOpacity onPress={() => handleHeightFeetChange(Math.min(8, selectedHeightFeet + 1))} style={styles2.pickerBtn}><Ionicons name="add" size={20} color="#2A9D8F" /></TouchableOpacity>
                  </View>
                </View>
                <View style={styles2.pickerCol}>
                  <TextInput
                    style={styles2.textInput}
                    value={String(selectedHeightInches)}
                    onChangeText={handleHeightInchesTextChange}
                    keyboardType="numeric"
                    textAlign="center"
                    maxLength={2}
                    selectTextOnFocus={true}
                    onFocus={(e) => e.target.setNativeProps({ selection: { start: 0, end: String(selectedHeightInches).length } })}
                  />
                  <Text style={styles2.pickerSuffix}>in</Text>
                  <View style={styles2.pickerButtons}>
                    <TouchableOpacity onPress={() => handleHeightInchesChange(Math.max(0, selectedHeightInches - 1))} style={styles2.pickerBtn}><Ionicons name="remove" size={20} color="#2A9D8F" /></TouchableOpacity>
                    <TouchableOpacity onPress={() => handleHeightInchesChange(Math.min(11, selectedHeightInches + 1))} style={styles2.pickerBtn}><Ionicons name="add" size={20} color="#2A9D8F" /></TouchableOpacity>
                  </View>
                </View>
              </>
            ) : (
                              <View style={styles2.pickerColWide}>
                  <TextInput
                    style={styles2.textInput}
                    value={String(selectedHeightCm)}
                    onChangeText={handleHeightCmTextChange}
                    keyboardType="numeric"
                    textAlign="center"
                    maxLength={3}
                    selectTextOnFocus={true}
                    onFocus={(e) => e.target.setNativeProps({ selection: { start: 0, end: String(selectedHeightCm).length } })}
                  />
                  <Text style={styles2.pickerSuffix}>cm</Text>
                  <View style={styles2.pickerButtons}>
                    <TouchableOpacity onPress={() => handleHeightCmChange(Math.max(50, selectedHeightCm - 1))} style={styles2.pickerBtn}><Ionicons name="remove" size={20} color="#2A9D8F" /></TouchableOpacity>
                    <TouchableOpacity onPress={() => handleHeightCmChange(Math.min(249, selectedHeightCm + 1))} style={styles2.pickerBtn}><Ionicons name="add" size={20} color="#2A9D8F" /></TouchableOpacity>
                  </View>
                </View>
            )}
          </View>
          {/* Height error at bottom center */}
          {(validationErrors.heightFt || validationErrors.heightInches || validationErrors.heightCm) && (
            <View style={styles2.cardErrorContainer}>
              <Text style={styles2.cardErrorText}>
                {validationErrors.heightFt || validationErrors.heightInches || validationErrors.heightCm}
              </Text>
            </View>
          )}
        </View>
        {/* Weight Card */}
        <View style={styles2.card}>
          <Ionicons name="barbell" size={32} color="#2A9D8F" style={styles2.icon} />
          <Text style={styles2.cardLabel}>Weight</Text>
          <UnitToggle
            options={['kg', 'lb']}
            selectedValue={weightUnit}
            onValueChange={handleWeightUnitChange}
          />
          <View style={styles2.pickerRowCenter}>
            <View style={styles2.pickerColWide}>
              <TextInput
                style={styles2.textInput}
                value={String(selectedWeight)}
                onChangeText={handleWeightTextChange}
                keyboardType="numeric"
                textAlign="center"
                maxLength={4}
                selectTextOnFocus={true}
                onFocus={(e) => e.target.setNativeProps({ selection: { start: 0, end: String(selectedWeight).length } })}
              />
              <Text style={styles2.pickerSuffix}>{weightUnit}</Text>
              <View style={styles2.pickerButtons}>
                <TouchableOpacity onPress={() => handleWeightChange(Math.max(weightUnit === 'kg' ? 2 : 4.4, selectedWeight - 1))} style={styles2.pickerBtn}><Ionicons name="remove" size={20} color="#2A9D8F" /></TouchableOpacity>
                <TouchableOpacity onPress={() => handleWeightChange(Math.min(weightUnit === 'kg' ? 635 : 1400, selectedWeight + 1))} style={styles2.pickerBtn}><Ionicons name="add" size={20} color="#2A9D8F" /></TouchableOpacity>
              </View>
            </View>
          </View>
          {/* Weight error at bottom center */}
          {(validationErrors.weightKg || validationErrors.weightLb) && (
            <View style={styles2.cardErrorContainer}>
              <Text style={styles2.cardErrorText}>
                {validationErrors.weightKg || validationErrors.weightLb}
              </Text>
            </View>
          )}
        </View>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 20,
  },
  section: {
    width: '45%',
  },
  sectionLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#524500',
    marginBottom: 16,
    textAlign: 'center',
  },
  unitToggle: {
    flexDirection: 'row',
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    padding: 4,
    marginBottom: 20,
  },
  unitOption: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  unitOptionSelected: {
    backgroundColor: '#2A9D8F',
    borderRadius: 20,
  },
  unitText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#7D7562',
  },
  unitTextSelected: {
    color: '#FFFFFF',
  },
  pickerContainer: {
    position: 'relative',
    height: 120, // Exactly 3 items * 40px
    width: '100%',
  },
  pickerColumns: {
    flexDirection: 'row',
    justifyContent: 'center',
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
    fontSize: 16,
    color: '#002B20',
    fontWeight: '400',
  },
  selectedItemText: {
    fontSize: 18,
    color: '#000',
    fontWeight: 'bold',
  },
  centerSuffix: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
    zIndex: 2,
    paddingRight: 8,
    pointerEvents: 'none',
  },
  centerSuffixText: {
    fontSize: 16,
    color: '#524500',
    fontWeight: '500',
  },
});

// Add new styles for the beautiful card UI
const styles2 = StyleSheet.create({
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 16,
    gap: 16,
  },
  card: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  icon: {
    marginBottom: 8,
  },
  cardLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#002B20',
    marginBottom: 12,
  },
  pickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 12,
    paddingHorizontal: 20,
  },
  pickerRowCenter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginTop: 12,
  },
  pickerCol: {
    alignItems: 'center',
    flex: 1,
    maxWidth: 80,
  },
  pickerColWide: {
    alignItems: 'center',
    minWidth: 80,
  },
  textInput: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2A9D8F',
    marginBottom: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    borderRadius: 8,
    backgroundColor: '#FAFAFA',
    minWidth: 60,
    textAlign: 'center',
  },
  pickerValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2A9D8F',
    marginBottom: 2,
  },
  pickerSuffix: {
    fontSize: 16,
    color: '#002B20',
    marginBottom: 8,
  },
  pickerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  pickerBtn: {
    backgroundColor: '#F0F0F0',
    borderRadius: 16,
    padding: 4,
    marginHorizontal: 2,
  },
  errorContainer: {
    height: 20,
    justifyContent: 'center',
    marginTop: 4,
  },
  errorText: {
    color: '#2A9D8F',
    fontSize: 12,
    textAlign: 'center',
    height: 16,
    lineHeight: 16,
  },
  cardErrorContainer: {
    marginTop: 12,
    paddingHorizontal: 8,
  },
  cardErrorText: {
    color: '#2A9D8F',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 18,
  },
});