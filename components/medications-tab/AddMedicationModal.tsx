import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState, useEffect, useRef } from 'react';
type MedicationSuggestion = { name: string; input?: string };
import {
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    ActivityIndicator,
    FlatList,
    Pressable,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';

interface AddMedicationModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (medication: {
    id?: string;
    name: string;
    dosage: string;
    frequency: string;
    timeOfDay: string[];
    notes: string;
  }) => void;
  medication?: {
    id: string;
    name: string;
    dosage: string;
    frequency: string;
    timeOfDay: string[];
    notes?: string;
  } | null;
}

const TIME_OPTIONS = ['Morning', 'Afternoon', 'Evening', 'Bedtime'];

const AddMedicationModal: React.FC<AddMedicationModalProps> = ({
  visible,
  onClose,
  onSave,
  medication,
}) => {
  const [medicationName, setMedicationName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [suggestions, setSuggestions] = useState<MedicationSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({
    medicationName: '',
    dosage: '',
    frequency: '',
    timeOfDay: '',
  });
  
  // Use ref to track if we're currently selecting a suggestion
  const isSelectingSuggestion = useRef(false);
  // Use the correct type for React Native (number for setTimeout/clearTimeout)
  const blurTimeoutRef = useRef<number | null>(null);
  const inputRef = useRef<TextInput>(null);
  // Track last selected suggestion to prevent double clicks
  const lastSelectedSuggestion = useRef<string | null>(null);

  // Fetch medication suggestions when user types
  useEffect(() => {
    console.log('useEffect triggered - isUserTyping:', isUserTyping, 'medicationName:', medicationName);
    
    if (!isUserTyping) return;

    const fetchSuggestions = async () => {
      if (medicationName.trim().length >= 2) {
        try {
          console.log('Fetching suggestions for:', medicationName.trim());
          setLoadingSuggestions(true);
          const data = await getMedicationSuggestions(medicationName.trim());
          console.log('Fetched suggestions:', data);
          
          // Filter suggestions to only include relevant ones
          const filteredSuggestions = data.filter(suggestion => {
            const query = medicationName.trim().toLowerCase();
            const suggestionName = suggestion.name.toLowerCase();
            
            // Check if the suggestion name contains the query or starts with it
            return suggestionName.includes(query) || suggestionName.startsWith(query);
          });
          
          console.log('Filtered suggestions:', filteredSuggestions);
          setSuggestions(filteredSuggestions);
          // Only show suggestions if we have relevant results
          setShowSuggestions(filteredSuggestions.length > 0);
        } catch (error) {
          console.error('Error fetching suggestions:', error);
          setSuggestions([]);
          setShowSuggestions(false);
        } finally {
          setLoadingSuggestions(false);
        }
      } else {
        console.log('Input too short, clearing suggestions');
        setSuggestions([]);
        setShowSuggestions(false);
      }
    };

    const timeoutId = setTimeout(fetchSuggestions, 500);
    return () => clearTimeout(timeoutId);
  }, [medicationName, isUserTyping]);

  useEffect(() => {
    if (visible && medication) {
      setMedicationName(medication.name || '');
      setDosage(medication.dosage || '');
      setFrequency(medication.frequency || '');
      setSelectedTimes(medication.timeOfDay || []);
      setNotes(medication.notes || '');
      setIsUserTyping(false);
    } else if (visible && !medication) {
      setMedicationName('');
      setDosage('');
      setFrequency('');
      setSelectedTimes([]);
      setNotes('');
      setIsUserTyping(false);
    }
  }, [visible, medication]);

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current !== null) {
        clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
    };
  }, []);

  const toggleTimeSelection = (time: string) => {
    console.log('Time chip clicked:', time);
    console.log('Current selected times before toggle:', selectedTimes);
    
    setSelectedTimes(prev => {
      const newTimes = prev.includes(time)
        ? prev.filter(t => t !== time)
        : [...prev, time];
      console.log('New selected times after toggle:', newTimes);
      return newTimes;
    });
  };

  const selectSuggestion = (suggestion: MedicationSuggestion) => {
    // Prevent double clicks on the same suggestion
    if (lastSelectedSuggestion.current === suggestion.name) {
      console.log('Preventing double click on same suggestion:', suggestion.name);
      return;
    }
    
    // Console log the clicked item
    console.log('Suggestion clicked:', suggestion);
    console.log('Suggestion name:', suggestion.name);
    console.log('Suggestion input:', suggestion.input);
    console.log('Current isUserTyping state before selection:', isUserTyping);
    
    // Set the selection flag immediately to prevent blur interference
    isSelectingSuggestion.current = true;
    
    // Track this suggestion as selected
    lastSelectedSuggestion.current = suggestion.name;
    
    // Clear any pending blur timeout first
    if (blurTimeoutRef.current !== null) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    
    // Immediately update the medication name and reset typing state
    setMedicationName(suggestion.name);
    setIsUserTyping(false);
    
    // Hide suggestions immediately
    setShowSuggestions(false);
    setSuggestions([]);
    
    // Reset the selection flag and clear last selected after a short delay
    setTimeout(() => {
      isSelectingSuggestion.current = false;
      lastSelectedSuggestion.current = null;
      console.log('Selection flag reset and last selected cleared');
    }, 150);
    
    console.log('Suggestion selection completed');
  };

  const handleInputBlur = () => {
    console.log('Input blur triggered, isSelectingSuggestion:', isSelectingSuggestion.current);
    console.log('Current showSuggestions state:', showSuggestions);
    console.log('Current isUserTyping state:', isUserTyping);
    
    // Don't hide suggestions if we're selecting one
    if (isSelectingSuggestion.current) {
      console.log('Skipping blur hide because selecting suggestion');
      return;
    }
    
    // Don't hide suggestions if they're currently visible and user might want to click
    if (showSuggestions && suggestions.length > 0) {
      console.log('Keeping suggestions visible despite blur - user might want to click');
      return;
    }
    
    // Don't hide suggestions if user is still typing
    if (isUserTyping) {
      console.log('Keeping suggestions visible because user is still typing');
      return;
    }
    
    // Clear any existing timeout
    if (blurTimeoutRef.current !== null) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    
    // Hide suggestions after a delay
    blurTimeoutRef.current = setTimeout(() => {
      if (!isSelectingSuggestion.current && !isUserTyping) {
        console.log('Hiding suggestions due to blur');
        setShowSuggestions(false);
      }
      blurTimeoutRef.current = null;
    }, 300) as unknown as number;
  };

  const handleInputFocus = () => {
    // Clear blur timeout when focusing
    if (blurTimeoutRef.current !== null) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    
    // Only show suggestions if we have results and input is long enough
    if (suggestions.length > 0 && medicationName.trim().length >= 2) {
      setShowSuggestions(true);
    }
  };

  const handleInputChange = (text: string) => {
    console.log('Input changed to:', text);
    console.log('Current isUserTyping state:', isUserTyping);
    
    setMedicationName(text);
    setIsUserTyping(true);
    
    // Reset the selection flag when user types manually
    isSelectingSuggestion.current = false;
    
    // Clear suggestions if input is empty or too short
    if (text.trim().length === 0 || text.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // Ensure the ID is passed correctly for updates
  const handleSave = async () => {
    let hasError = false;
    const newErrors = {
      medicationName: '',
      dosage: '',
      frequency: '',
      timeOfDay: '',
    };
    if (!medicationName.trim()) {
      newErrors.medicationName = 'Medication name is required.';
      hasError = true;
    }
    if (!dosage.trim()) {
      newErrors.dosage = 'Dosage is required.';
      hasError = true;
    }
    if (!frequency.trim()) {
      newErrors.frequency = 'Frequency is required.';
      hasError = true;
    }
    if (selectedTimes.length === 0) {
      newErrors.timeOfDay = 'Please select at least one time of day.';
      hasError = true;
    }
    setErrors(newErrors);
    if (hasError) return;
    setIsSaving(true);
    try {
      await onSave({
        id: medication?.id, // Ensure the ID is included for updates
        name: medicationName.trim(),
        dosage: dosage.trim(),
        frequency: frequency.trim(),
        timeOfDay: selectedTimes,
        notes: notes.trim(),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    // Clean up timeouts
    if (blurTimeoutRef.current !== null) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    
    setMedicationName('');
    setDosage('');
    setFrequency('');
    setSelectedTimes([]);
    setNotes('');
    setShowSuggestions(false);
    setSuggestions([]);
    isSelectingSuggestion.current = false;
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 55 : 0}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {medication ? 'Edit Medication' : 'Add Medication'}
          </Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={styles.content} 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1 }}
        >
          {/* Medication Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Medication Name <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.searchInputContainer}>
              <MaterialIcons name="search" size={20} color="#999" style={styles.searchIcon} />
              <TextInput
                ref={inputRef}
                style={styles.searchInput}
                placeholder="Search medication..."
                value={medicationName}
                onChangeText={handleInputChange}
                placeholderTextColor="#999"
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
              />
              {loadingSuggestions && (
                <ActivityIndicator size="small" color="#2A9D8F" />
              )}
            </View>
            {errors.medicationName ? (
              <Text style={styles.errorText}>{errors.medicationName}</Text>
            ) : null}
            {/* Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <View style={styles.suggestionsContainer}>
                <ScrollView 
                  style={{ maxHeight: 200 }}
                  nestedScrollEnabled={true}
                  keyboardShouldPersistTaps="always"  
                  showsVerticalScrollIndicator={false}
                >
                  {suggestions.slice(0, 10).map((suggestion, index) => (
                    <TouchableOpacity
                      key={`suggestion-${index}-${suggestion.name}`}
                      style={[
                        styles.suggestionItem,
                        index === suggestions.length - 1 && styles.lastSuggestionItem
                      ]}
                      onPress={() => {
                        console.log('TouchableOpacity pressed for suggestion:', suggestion.name, 'at index:', index);
                        selectSuggestion(suggestion);
                      }}
                      onPressIn={() => {
                        console.log('TouchableOpacity pressed IN for suggestion:', suggestion.name);
                        // Set selection flag immediately on press in to prevent blur interference
                        isSelectingSuggestion.current = true;
                      }}
                      onPressOut={() => {
                        console.log('TouchableOpacity pressed OUT for suggestion:', suggestion.name);
                      }}
                      activeOpacity={0.5}
                      delayPressIn={0}
                      delayPressOut={0}
                      hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                    >
                      <Text style={styles.suggestionText}>{suggestion.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>

          {/* Dosage */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Dosage <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 50mg"
              value={dosage}
              onChangeText={setDosage}
              placeholderTextColor="#999"
            />
            {errors.dosage ? (
              <Text style={styles.errorText}>{errors.dosage}</Text>
            ) : null}
          </View>

          {/* Frequency */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Frequency <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Once daily, Twice daily, etc."
              value={frequency}
              onChangeText={setFrequency}
              placeholderTextColor="#999"
            />
            {errors.frequency ? (
              <Text style={styles.errorText}>{errors.frequency}</Text>
            ) : null}
          </View>

          {/* Time of Day */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Time of Day <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.timeChipsContainer}>
              {TIME_OPTIONS.map((time) => (
                <TouchableOpacity
                  key={time}
                  style={[
                    styles.timeChip,
                    selectedTimes.includes(time) && styles.timeChipSelected,
                  ]}
                  onPress={() => toggleTimeSelection(time)}
                >
                  <Text
                    style={[
                      styles.timeChipText,
                      selectedTimes.includes(time) && styles.timeChipTextSelected,
                    ]}
                  >
                    {time}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {errors.timeOfDay ? (
              <Text style={styles.errorText}>{errors.timeOfDay}</Text>
            ) : null}
          </View>

          {/* Notes */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Notes (Optional)</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              placeholder="Add any special instructions"
              value={notes}
              onChangeText={setNotes}
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        </ScrollView>

        {/* Save Button */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.saveButtonContainer} onPress={handleSave} disabled={isSaving}>
            <LinearGradient
              colors={['#2A9D8F', '#1E8A7A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveButton}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#2A9D8F" style={{ marginRight: 8 }} />
              ) : (
                <Ionicons name="checkmark-circle" size={24} color="#fff" style={styles.saveIcon} />
              )}
              <Text style={styles.saveButtonText}>
                {medication ? 'Update Medication' : 'Save Medication'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const getMedicationSuggestions = async (query: string): Promise<MedicationSuggestion[]> => {
  const response = await fetch(`https://hash-backend-eight.vercel.app/api/meds?q=${encodeURIComponent(query)}`);
  if (!response.ok) return [];
  const data = await response.json();
  return data.suggestions || [];
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  inputGroup: {
    marginBottom: 24,
    position: 'relative',
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FAFAFA',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#FAFAFA',
  },
  notesInput: {
    height: 100,
    paddingTop: 12,
    paddingBottom: 12,
  },
  timeChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeChip: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  timeChipSelected: {
    backgroundColor: '#2A9D8F',
    borderColor: '#2A9D8F',
  },
  timeChipText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  timeChipTextSelected: {
    color: '#fff',
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    backgroundColor: '#fff',
  },
  saveButtonContainer: {
    borderRadius: 12,
    shadowColor: '#2A9D8F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  saveButton: {
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveIcon: {
    marginRight: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  suggestionsContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  suggestionItem: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  lastSuggestionItem: {
    borderBottomWidth: 0,
  },
  suggestionText: {
    fontSize: 16,
    color: '#333',
  },
  errorText: {
    color: '#FF3333',
    fontSize: 13,
    marginTop: 4,
    marginLeft: 2,
  },
  required: {
    color: '#FF3333',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default AddMedicationModal;