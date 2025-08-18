import ConfirmationDialog from '@/components/ConfirmationDialog';
import {
  addFamilyMember,
  fetchFamilyMembers,
  removeFamilyMember,
  saveScreen1Data,
  saveScreen2Data,
  saveScreen3Data,
  saveScreen4Data,
  saveScreen6Data
} from '@/services/onboardingService';
import { useUser } from '@clerk/clerk-expo';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboardingDataContext } from '../../app/(onboarding)/components/OnboardingDataContext';

interface FamilyMember {
  id: string;
  name: string;
  relationship: string;
  age?: string;
}

interface FormData {
  firstName: string;
  lastName: string;
  gender: string;
  activityLevel: string;
  age: string;
  dateOfBirth: string;
  phoneNumber: string;
  heightFt: string;
  heightInches: string;
  heightCm: string;
  weightKg: string;
  weightLb: string;
  nutritionGoal: string;
  customGoal: string;
  customNote: string;
  heightUseMetric: boolean;
  weightUseMetric: boolean;
}

// Add validation errors interface
interface ValidationErrors {
  heightFt?: string;
  heightInches?: string;
  heightCm?: string;
  weightKg?: string;
  weightLb?: string;
}

interface ProfileEditScreenProps {
  onClose?: () => void;
}

export default function ProfileEditScreen({ onClose }: ProfileEditScreenProps) {
  const { user } = useUser();
  const insets = useSafeAreaInsets();
  const { onboardingData, loading: contextLoading, refetch, isInitialized, forceRefresh } = useOnboardingDataContext();
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // Consolidated form state
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    gender: '',
    activityLevel: '',
    age: '',
    dateOfBirth: '',
    phoneNumber: '',
    heightFt: '',
    heightInches: '',
    heightCm: '',
    weightKg: '',
    weightLb: '',
    nutritionGoal: '',
    customGoal: '',
    customNote: '',
    heightUseMetric: false,
    weightUseMetric: false,
  });

  // Add validation errors state
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [familyNotes, setFamilyNotes] = useState('');
  
  // Family member form state
  const [newMember, setNewMember] = useState({
    name: '',
    relationship: '',
    customRelationship: '',
    age: ''
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [showNutritionModal, setShowNutritionModal] = useState(false);
  const [showRelationshipModal, setShowRelationshipModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false);
  
  // Image picker dialog states
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const [showImageErrorDialog, setShowImageErrorDialog] = useState(false);
  const [showImageSuccessDialog, setShowImageSuccessDialog] = useState(false);
  const [showImageProcessErrorDialog, setShowImageProcessErrorDialog] = useState(false);

  const [selectedNutritionGoal, setSelectedNutritionGoal] = useState('maintain');
  const [customNutritionGoal, setCustomNutritionGoal] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Memoized constants
  const nutritionGoals = useMemo(() => [
    { id: 'maintain', title: 'Maintain weight', icon: 'scale' as any },
    { id: 'lose', title: 'Lose weight', icon: 'flame' as any },
    { id: 'gain', title: 'Gain weight', icon: 'fitness' as any },
    { id: 'improve', title: 'Improve overall nutrition', icon: 'heart' as any },
    { id: 'custom', title: 'Custom Goal', icon: 'refresh' as any }
  ], []);

  const relationshipOptions = useMemo(() => [
    'Spouse', 'Daughter', 'Son', 'Father', 'Mother', 
    'Sister', 'Brother', 'Partner', 'Friend', 'Custom'
  ], []);

  // Calculate age from date of birth
  const calculateAge = useCallback((dateOfBirth: string): string => {
    if (!dateOfBirth || !dateOfBirth.includes('/')) return '';
    
    const [month, day, year] = dateOfBirth.split('/').map(Number);
    if (!month || !day || !year) return '';
    
    const birthDate = new Date(year, month - 1, day);
    const today = new Date();
    
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age.toString();
  }, []);

  // Update form data from context
  useEffect(() => {
    if (onboardingData) {
      const day = onboardingData?.screen3?.Day;
      const month = onboardingData?.screen3?.Month;
      const year = onboardingData?.screen3?.Year;
      const formattedDate = day && month && year ? `${month}/${day}/${year}` : '';
      
      // Calculate current age from date of birth
      const calculatedAge = formattedDate ? calculateAge(formattedDate) : '';
      
      setFormData({
        firstName: onboardingData?.screen1?.FirstName || '',
        lastName: onboardingData?.screen1?.LastName || '',
        gender: onboardingData?.screen2?.Gender || '',
        activityLevel: onboardingData?.screen5?.activitylevel || '',
        age: calculatedAge,
        dateOfBirth: formattedDate,
        phoneNumber: onboardingData?.screen1?.PhoneNumber || '',
        heightFt: onboardingData?.screen4?.height_ft?.toString() || '',
        heightInches: onboardingData?.screen4?.height_inches?.toString() || '',
        heightCm: onboardingData?.screen4?.height_cm?.toString() || '',
        weightKg: onboardingData?.screen4?.weight_kg?.toString() || '',
        weightLb: onboardingData?.screen4?.weight_lb?.toString() || '',
        nutritionGoal: onboardingData?.screen6?.nutrition_goal || '',
        customGoal: onboardingData?.screen6?.custom_goal || '',
        customNote: onboardingData?.screen6?.custom_note || '',
        heightUseMetric: !!onboardingData?.screen4?.height_cm,
        weightUseMetric: !!onboardingData?.screen4?.weight_kg,
      });

      // Set selected nutrition goal based on current data
      if (onboardingData?.screen6?.nutrition_goal) {
        const goal = nutritionGoals.find(g => g.title === onboardingData.screen6.nutrition_goal);
        if (goal) {
          setSelectedNutritionGoal(goal.id);
        } else if (onboardingData.screen6.custom_goal === 'yes') {
          setSelectedNutritionGoal('custom');
          setCustomNutritionGoal(onboardingData.screen6.custom_note || '');
        }
      }
      
      setFamilyNotes(onboardingData?.screen8?.family_notes || '');
    }
  }, [onboardingData, nutritionGoals]);

  // Additional effect to refetch data when context is initialized but data is still loading
  useEffect(() => {
    if (isInitialized && !contextLoading && !onboardingData && user?.emailAddresses?.[0]?.emailAddress) {
      console.log('[ProfileEdit] Context initialized but no data, attempting to refetch...');
      forceRefresh();
    }
  }, [isInitialized, contextLoading, onboardingData, user?.emailAddresses?.[0]?.emailAddress, forceRefresh]);

  // Fetch family members when component mounts
  useEffect(() => {
    const loadFamilyMembers = async () => {
      if (!user?.emailAddresses?.[0]?.emailAddress) return;
      
      try {
        const members = await fetchFamilyMembers(user.emailAddresses[0].emailAddress);
        setFamilyMembers(members);
      } catch (error) {
        console.error('[ProfileEdit] Error fetching family members:', error);
      }
    };

    loadFamilyMembers();
  }, [user?.emailAddresses?.[0]?.emailAddress]);

  // Validation functions
  const validateHeight = useCallback((value: string, unit: 'ft' | 'in' | 'cm'): string | undefined => {
    if (!value.trim()) return undefined;
    
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return `Please enter a valid number`;
    
    switch (unit) {
      case 'ft':
        if (numValue < 1 || numValue > 8) return 'Height must be between 1 and 8 feet';
        break;
      case 'in':
        if (numValue < 0 || numValue > 11) return 'Inches must be between 0 and 11';
        break;
      case 'cm':
        if (numValue < 30 || numValue > 272) return 'Height must be between 30 and 272 cm';
        break;
    }
    
    return undefined;
  }, []);

  const validateWeight = useCallback((value: string, unit: 'kg' | 'lb'): string | undefined => {
    if (!value.trim()) return undefined;
    
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return `Please enter a valid number`;
    
    switch (unit) {
      case 'kg':
        if (numValue < 2 || numValue > 635) return 'Weight must be between 2 and 635 kg';
        break;
      case 'lb':
        if (numValue < 4.4 || numValue > 1400) return 'Weight must be between 4.4 and 1400 lbs';
        break;
    }
    
    return undefined;
  }, []);

  // Enhanced form update function with validation
  const updateFormField = useCallback((field: keyof FormData, value: string | boolean) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value };
      
      // Auto-calculate age when date of birth changes
      if (field === 'dateOfBirth' && typeof value === 'string') {
        const calculatedAge = calculateAge(value);
        newData.age = calculatedAge;
      }
      
      return newData;
    });

    // Validate the field if it's a measurement field
    if (typeof value === 'string') {
      let error: string | undefined;
      
      switch (field) {
        case 'heightFt':
          error = validateHeight(value, 'ft');
          break;
        case 'heightInches':
          error = validateHeight(value, 'in');
          break;
        case 'heightCm':
          error = validateHeight(value, 'cm');
          break;
        case 'weightKg':
          error = validateWeight(value, 'kg');
          break;
        case 'weightLb':
          error = validateWeight(value, 'lb');
          break;
      }
      
      setValidationErrors(prev => ({
        ...prev,
        [field]: error
      }));
    }
  }, [calculateAge, validateHeight, validateWeight]);

  // Enhanced save function with validation check
  const handleSave = useCallback(async () => {
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setShowValidationModal(true);
      return;
    }

    // Check for validation errors
    const hasErrors = Object.values(validationErrors).some(error => error);
    if (hasErrors) {
      setShowValidationModal(true);
      return;
    }

    setSaving(true);
    try {
      const userEmail = user?.emailAddresses?.[0]?.emailAddress;
      if (!userEmail) {
        Alert.alert('Error', 'No email address found for this user.');
        return;
      }

      // Parse date of birth back to Day, Month, Year format for API
      let day = null, month = null, year = null;
      if (formData.dateOfBirth.trim()) {
        const dateParts = formData.dateOfBirth.trim().split('/');
        if (dateParts.length === 3) {
          month = parseInt(dateParts[0]);
          day = parseInt(dateParts[1]);
          year = parseInt(dateParts[2]);
        }
      }

      // Save data using service functions
      await Promise.all([
        saveScreen1Data(userEmail, {
          FirstName: formData.firstName.trim(),
          LastName: formData.lastName.trim(),
          PhoneNumber: formData.phoneNumber.trim(),
        }),
        saveScreen2Data(userEmail, {
          gender: formData.gender.trim(),
          activity_level: formData.activityLevel.trim(),
        }),
        saveScreen3Data(userEmail, {
          age: formData.age.trim(),
          Day: day,
          Month: month,
          Year: year,
        }),
        saveScreen4Data(userEmail, {
          height_ft: formData.heightUseMetric ? '' : formData.heightFt.trim(),
          height_inches: formData.heightUseMetric ? '' : formData.heightInches.trim(),
          height_cm: formData.heightUseMetric ? formData.heightCm.trim() : '',
          weight_kg: formData.weightUseMetric ? formData.weightKg.trim() : '',
          weight_lb: formData.weightUseMetric ? '' : formData.weightLb.trim(),
        }),
        saveScreen6Data(userEmail, {
          nutrition_goal: formData.nutritionGoal.trim(),
          custom_goal: formData.customGoal.trim(),
          custom_note: formData.customNote.trim(),
        }),
      ]);
      
      // Force refresh the context to get updated data
      console.log('[ProfileEdit] Data saved successfully, refreshing context...');
      
      // Add a small delay to ensure backend has processed the changes
      await new Promise(resolve => setTimeout(resolve, 500));
      await refetch();
      
      setSaving(false);
      
      // Show modal immediately after saving
      setShowSaveModal(true);
      
    } catch (error) {
      console.error('[ProfileEdit] Error saving profile data:', error);
      Alert.alert('Error', 'Failed to save profile data. Please try again.');
      setSaving(false);
    }
  }, [formData, validationErrors, user?.emailAddresses?.[0]?.emailAddress, refetch]);

  // Enhanced input field renderer with validation
  const renderInputField = useCallback((
    label: string,
    field: keyof FormData,
    placeholder: string,
    keyboardType: 'default' | 'numeric' | 'email-address' = 'default',
    multiline: boolean = false,
    error?: string
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={[
          styles.textInput, 
          multiline && styles.textArea,
          error && styles.textInputError
        ]}
        value={formData[field] as string}
        onChangeText={(text) => updateFormField(field, text)}
        placeholder={placeholder}
        placeholderTextColor="#999"
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
      {error && (
        <Text style={styles.errorText}>{error}</Text>
      )}
    </View>
  ), [formData, updateFormField]);



  // Memoized relationship icon and color functions
  const getRelationshipIcon = useCallback((relationship: string) => {
    const iconMap: Record<string, any> = {
      'spouse': 'heart', 'daughter': 'female', 'son': 'male', 'father': 'male',
      'mother': 'female', 'sister': 'female', 'brother': 'male', 'partner': 'heart',
      'friend': 'people', 'custom': 'create'
    };
    return iconMap[relationship.toLowerCase()] || 'person';
  }, []);

  const getRelationshipColor = useCallback((relationship: string) => {
    const colorMap: Record<string, string> = {
      'spouse': '#FF6B9D', 'daughter': '#FF9F43', 'son': '#54A0FF', 'father': '#5F27CD',
      'mother': '#FF6B6B', 'sister': '#FF9F43', 'brother': '#54A0FF', 'partner': '#FF6B9D',
      'friend': '#10AC84', 'custom': '#FF5A1F'
    };
    return colorMap[relationship.toLowerCase()] || '#FF5A1F';
  }, []);

  // Memoized family member handlers
  const handleRemoveMember = useCallback(async (id: string) => {
    Alert.alert(
      'Remove Family Member',
      'Are you sure you want to remove this family member?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            try {
              const userEmail = user?.emailAddresses?.[0]?.emailAddress;
              if (!userEmail) {
                Alert.alert('Error', 'User email not found');
                return;
              }

              await removeFamilyMember(userEmail, id);
              setFamilyMembers(prev => prev.filter(member => member.id !== id));
              console.log('Family member removed successfully');
              
              // Add a small delay to ensure backend has processed the changes
              await new Promise(resolve => setTimeout(resolve, 500));
              // Refresh context to ensure UI is updated
              await refetch();
            } catch (error) {
              console.error('Error removing family member:', error);
              Alert.alert('Error', 'Failed to remove family member');
            }
          }
        }
      ]
    );
  }, [user?.emailAddresses?.[0]?.emailAddress, refetch]);

  const handleAddMember = useCallback(async () => {
    const hasValidRelationship = newMember.relationship === 'Custom' 
      ? newMember.name.trim() && newMember.relationship.trim() && newMember.customRelationship.trim()
      : newMember.name.trim() && newMember.relationship.trim();
      
    if (hasValidRelationship) {
      try {
        const userEmail = user?.emailAddresses?.[0]?.emailAddress;
        if (!userEmail) {
          Alert.alert('Error', 'User email not found');
          return;
        }

        const relationshipToSave = newMember.relationship === 'Custom' 
          ? newMember.customRelationship.trim() 
          : newMember.relationship.trim();
          
        const newFamilyMember = await addFamilyMember(userEmail, {
          name: newMember.name.trim(),
          relationship: relationshipToSave,
          age: newMember.age ? parseInt(newMember.age) : undefined
        });
        
        setFamilyMembers(prev => [...prev, newFamilyMember]);
        setNewMember({ name: '', relationship: '', customRelationship: '', age: '' });
        setShowAddForm(false);
        console.log('Family member added successfully');
        
        // Add a small delay to ensure backend has processed the changes
        await new Promise(resolve => setTimeout(resolve, 500));
        // Refresh context to ensure UI is updated
        await refetch();
      } catch (error) {
        console.error('Error adding family member:', error);
        Alert.alert('Error', 'Failed to add family member');
      }
    } else {
      Alert.alert('Missing Information', 'Please enter at least a name and relationship.');
    }
  }, [newMember, user?.emailAddresses?.[0]?.emailAddress, refetch]);

  const handleNutritionGoalSelect = useCallback((goalId: string) => {
    setSelectedNutritionGoal(goalId);
    if (goalId !== 'custom') {
      setCustomNutritionGoal('');
    }
  }, []);

  const handleImagePicker = useCallback(async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        setShowPermissionDialog(true);
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        await updateProfileImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      setShowImageErrorDialog(true);
    }
  }, []);

  const updateProfileImage = useCallback(async (imageUri: string) => {
    if (!user) return;
    
    setUploadingImage(true);
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      
      reader.onload = async () => {
        try {
          const base64Data = reader.result as string;
          await user.setProfileImage({ file: base64Data });
          setShowImageSuccessDialog(true);
        } catch (base64Error: any) {
          console.error('Error with base64 approach:', base64Error);
          setShowImageProcessErrorDialog(true);
        } finally {
          setUploadingImage(false);
        }
      };
      
      reader.onerror = () => {
        console.error('Error reading file as base64');
        setShowImageProcessErrorDialog(true);
        setUploadingImage(false);
      };
      
    } catch (error: any) {
      console.error('Error updating profile image:', error);
      setShowImageProcessErrorDialog(true);
      setUploadingImage(false);
    }
  }, [user]);

  const handleSaveNutritionGoal = useCallback(async () => {
    const isButtonActive = selectedNutritionGoal !== 'custom' || (selectedNutritionGoal === 'custom' && customNutritionGoal.trim().length > 0);
    
    if (!isButtonActive) {
      Alert.alert('Error', 'Please enter a custom goal description.');
      return;
    }

    try {
      const userEmail = user?.emailAddresses?.[0]?.emailAddress;
      if (!userEmail) {
        Alert.alert('Error', 'User email not found');
        return;
      }

      const selectedGoalObj = nutritionGoals.find(goal => goal.id === selectedNutritionGoal);
      const nutritionGoalLabel = selectedGoalObj ? selectedGoalObj.title : selectedNutritionGoal;

      await saveScreen6Data(userEmail, {
        nutrition_goal: nutritionGoalLabel,
        custom_goal: selectedNutritionGoal === 'custom' ? 'yes' : 'no',
        custom_note: selectedNutritionGoal === 'custom' ? customNutritionGoal : '',
      });

      // Force refresh the context to get updated data
      console.log('[ProfileEdit] Nutrition goal saved successfully, refreshing context...');
      
      // Add a small delay to ensure backend has processed the changes
      await new Promise(resolve => setTimeout(resolve, 500));
      await refetch();

      updateFormField('nutritionGoal', nutritionGoalLabel);
      updateFormField('customGoal', selectedNutritionGoal === 'custom' ? 'yes' : 'no');
      updateFormField('customNote', selectedNutritionGoal === 'custom' ? customNutritionGoal : '');
      setShowNutritionModal(false);
      
      Alert.alert('Success', 'Nutrition goal updated successfully!');
    } catch (error) {
      console.error('Error saving nutrition goal:', error);
      Alert.alert('Error', 'Failed to save nutrition goal');
    }
  }, [selectedNutritionGoal, customNutritionGoal, nutritionGoals, user?.emailAddresses?.[0]?.emailAddress, refetch, updateFormField]);

  const renderCard = useCallback((title: string, icon: string, children: React.ReactNode) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconContainer}>
          <FontAwesome5 name={icon} size={18} color="#2A9D8F" />
        </View>
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      {children}
    </View>
  ), []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      console.log('[ProfileEdit] Manual refresh triggered...');
      await refetch();
      // Also refresh family members
      if (user?.emailAddresses?.[0]?.emailAddress) {
        const members = await fetchFamilyMembers(user.emailAddresses[0].emailAddress);
        setFamilyMembers(members);
      }
      console.log('[ProfileEdit] Manual refresh completed successfully');
    } catch (error) {
      console.error('[ProfileEdit] Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Focus effect to refresh data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      console.log('[ProfileEdit] Screen focused, checking if data needs refresh...');
      
      // If we don't have data and onboarding is completed, try to fetch
      if (!onboardingData && !contextLoading && user?.emailAddresses?.[0]?.emailAddress) {
        console.log('[ProfileEdit] No data available on focus, attempting to fetch...');
        forceRefresh();
      }
    }, [onboardingData, contextLoading, user?.emailAddresses?.[0]?.emailAddress, forceRefresh])
  );

  if (contextLoading && !isInitialized) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#B6A16A" />
        <Text style={styles.loadingText}>Loading profile data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => onClose ? onClose() : router.push('/?tab=Settings')}
            >
              <Ionicons name="arrow-back" size={24} color="#2A9D8F" />
            </TouchableOpacity>
            <View style={styles.titleContainer}>
              <Text style={styles.title}>Edit Profile</Text>
              <View style={styles.titleUnderline} />
            </View>
          </View>
          <TouchableOpacity 
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#2A9D8F" />
            ) : (
              <Text style={styles.saveButtonText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#FF5A1F']}
            tintColor="#FF5A1F"
          />
        }
      >
        {/* Profile Picture Section */}
        <View style={styles.profileSection}>
          <TouchableOpacity 
            style={styles.profileImageContainer}
            onPress={handleImagePicker}
            disabled={uploadingImage}
            activeOpacity={0.7}
          >
            <Image
              source={{ uri: user?.imageUrl }}
              style={styles.profileImage}
            />
            {uploadingImage && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="small" color="#fff" />
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.changePhotoButton, uploadingImage && styles.changePhotoButtonDisabled]}
            onPress={handleImagePicker}
            disabled={uploadingImage}
            activeOpacity={0.7}
          >
            {uploadingImage ? (
              <ActivityIndicator size="small" color="#FF5A1F" />
            ) : (
              <Text style={styles.changePhotoText}>Change Photo</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Personal Information */}
        {renderCard('Personal Information', 'user', (
          <>
            {renderInputField('First Name *', 'firstName', 'Enter first name')}
            {renderInputField('Last Name *', 'lastName', 'Enter last name')}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Age</Text>
              <View style={styles.readOnlyField}>
                <Text style={styles.readOnlyText}>{formData.age || 'Not specified'}</Text>
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Date of Birth</Text>
              <TextInput
                style={styles.textInput}
                value={formData.dateOfBirth}
                onChangeText={(text) => updateFormField('dateOfBirth', text)}
                placeholder="MM/DD/YYYY"
                placeholderTextColor="#999"
                keyboardType="default"
              />
              {formData.dateOfBirth ? (
                <Text style={styles.currentValueText}>Current: {formData.dateOfBirth}</Text>
              ) : null}
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput
                style={styles.textInput}
                value={formData.phoneNumber}
                onChangeText={(text) => updateFormField('phoneNumber', text)}
                placeholder="Enter phone number"
                placeholderTextColor="#999"
                keyboardType="phone-pad"
              />
              {formData.phoneNumber ? (
                <Text style={styles.currentValueText}>Current: {formData.phoneNumber}</Text>
              ) : null}
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Gender</Text>
              <View style={styles.radioGroup}>
                {['Male', 'Female', 'Other'].map((option) => {
                  const isSelected = formData.gender.toLowerCase() === option.toLowerCase();
                  return (
                    <TouchableOpacity
                      key={option}
                      style={[styles.radioButton, isSelected && styles.radioButtonActive]}
                      onPress={() => updateFormField('gender', option)}
                    >
                      <Text style={[styles.radioButtonText, isSelected && styles.radioButtonTextActive]}>
                        {option}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Activity Level</Text>
              <View style={styles.radioGroup}>
                {['Sedentary', 'Lightly Active', 'Moderately Active', 'Very Active', 'Extremely Active'].map((option) => {
                  const isSelected = formData.activityLevel.toLowerCase() === option.toLowerCase();
                  return (
                    <TouchableOpacity
                      key={option}
                      style={[styles.radioButton, isSelected && styles.radioButtonActive]}
                      onPress={() => updateFormField('activityLevel', option)}
                    >
                      <Text style={[styles.radioButtonText, isSelected && styles.radioButtonTextActive]}>
                        {option}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </>
        ))}

        {/* Physical Measurements */}
        {renderCard('Physical Measurements', 'ruler', (
          <>
            <View style={styles.measurementCardsContainer}>
              {/* Height Card */}
              <View style={styles.measurementCard}>
                <Ionicons name="resize" size={32} color="#2A9D8F" style={styles.measurementIcon} />
                <Text style={styles.measurementCardLabel}>Height</Text>
                
                {/* Height Unit Toggle */}
                <View style={styles.unitToggle}>
                  <TouchableOpacity
                    style={[styles.unitOption, !formData.heightUseMetric && styles.unitOptionSelected]}
                    onPress={() => updateFormField('heightUseMetric', false)}
                  >
                    <Text style={[styles.unitText, !formData.heightUseMetric && styles.unitTextSelected]}>
                      ft
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.unitOption, formData.heightUseMetric && styles.unitOptionSelected]}
                    onPress={() => updateFormField('heightUseMetric', true)}
                  >
                    <Text style={[styles.unitText, formData.heightUseMetric && styles.unitTextSelected]}>
                      cm
                    </Text>
                  </TouchableOpacity>
                </View>
                
                {/* Height Input */}
                <View style={styles.measurementInputRow}>
                  {!formData.heightUseMetric ? (
                    <>
                      <View style={styles.measurementInputCol}>
                        <Text style={styles.measurementInputLabel}>ft</Text>
                        <TextInput
                          style={[
                            styles.measurementInput,
                            validationErrors.heightFt && styles.measurementInputError
                          ]}
                          value={formData.heightFt}
                          onChangeText={(text) => updateFormField('heightFt', text)}
                          placeholder="5"
                          placeholderTextColor="#999"
                          keyboardType="numeric"
                        />
                        {validationErrors.heightFt && (
                          <Text style={styles.measurementErrorText}>{validationErrors.heightFt}</Text>
                        )}
                      </View>
                      <View style={styles.measurementInputCol}>
                        <Text style={styles.measurementInputLabel}>in</Text>
                        <TextInput
                          style={[
                            styles.measurementInput,
                            validationErrors.heightInches && styles.measurementInputError
                          ]}
                          value={formData.heightInches}
                          onChangeText={(text) => updateFormField('heightInches', text)}
                          placeholder="8"
                          placeholderTextColor="#999"
                          keyboardType="numeric"
                        />
                        {validationErrors.heightInches && (
                          <Text style={styles.measurementErrorText}>{validationErrors.heightInches}</Text>
                        )}
                      </View>
                    </>
                  ) : (
                    <View style={styles.measurementInputColWide}>
                      <Text style={styles.measurementInputLabel}>cm</Text>
                      <TextInput
                        style={[
                          styles.measurementInput,
                          validationErrors.heightCm && styles.measurementInputError
                        ]}
                        value={formData.heightCm}
                        onChangeText={(text) => updateFormField('heightCm', text)}
                        placeholder="175"
                        placeholderTextColor="#999"
                        keyboardType="numeric"
                      />
                      {validationErrors.heightCm && (
                        <Text style={styles.measurementErrorText}>{validationErrors.heightCm}</Text>
                      )}
                    </View>
                  )}
                </View>
              </View>

              {/* Weight Card */}
              <View style={styles.measurementCard}>
                <Ionicons name="barbell" size={32} color="#2A9D8F" style={styles.measurementIcon} />
                <Text style={styles.measurementCardLabel}>Weight</Text>
                
                {/* Weight Unit Toggle */}
                <View style={styles.unitToggle}>
                  <TouchableOpacity
                    style={[styles.unitOption, !formData.weightUseMetric && styles.unitOptionSelected]}
                    onPress={() => updateFormField('weightUseMetric', false)}
                  >
                    <Text style={[styles.unitText, !formData.weightUseMetric && styles.unitTextSelected]}>
                      lb
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.unitOption, formData.weightUseMetric && styles.unitOptionSelected]}
                    onPress={() => updateFormField('weightUseMetric', true)}
                  >
                    <Text style={[styles.unitText, formData.weightUseMetric && styles.unitTextSelected]}>
                      kg
                    </Text>
                  </TouchableOpacity>
                </View>
                
                {/* Weight Input */}
                <View style={styles.measurementInputRow}>
                  <View style={styles.measurementInputColWide}>
                    <Text style={styles.measurementInputLabel}>
                      {formData.weightUseMetric ? 'kg' : 'lb'}
                    </Text>
                    <TextInput
                      style={[
                        styles.measurementInput,
                        (formData.weightUseMetric ? validationErrors.weightKg : validationErrors.weightLb) && styles.measurementInputError
                      ]}
                      value={formData.weightUseMetric ? formData.weightKg : formData.weightLb}
                      onChangeText={(text) => updateFormField(formData.weightUseMetric ? 'weightKg' : 'weightLb', text)}
                      placeholder={formData.weightUseMetric ? '70' : '150'}
                      placeholderTextColor="#999"
                      keyboardType="numeric"
                    />
                    {(formData.weightUseMetric ? validationErrors.weightKg : validationErrors.weightLb) && (
                      <Text style={styles.measurementErrorText}>
                        {formData.weightUseMetric ? validationErrors.weightKg : validationErrors.weightLb}
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            </View>
          </>
        ))}

        {/* Nutrition Goals */}
        {renderCard('Nutrition Goals', 'apple-alt', (
          <>
            <View style={styles.nutritionSection}>
              <View style={styles.nutritionHeader}>
                <Text style={styles.nutritionTitle}>Current Goal</Text>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => setShowNutritionModal(true)}
                >
                  <Ionicons name="create-outline" size={20} color="#FF5A1F" />
                </TouchableOpacity>
              </View>
              
              <View style={styles.currentGoalCard}>
                <View style={styles.goalContent}>
                  <View style={styles.nutritionIconContainer}>
                    <View style={styles.iconBackground}>
                      <Ionicons 
                        name={'heart' as any} 
                        size={24} 
                        color="#524500" 
                      />
                    </View>
                  </View>
                  <View style={styles.goalText}>
                    <Text style={styles.goalTitle}>
                      {selectedNutritionGoal === 'custom' && formData.customNote 
                        ? formData.customNote 
                        : nutritionGoals.find(g => g.id === selectedNutritionGoal)?.title || 'Improve overall nutrition'
                      }
                    </Text>
                    {selectedNutritionGoal === 'custom' && (
                      <Text style={styles.customGoalSubtitle}>Custom Goal</Text>
                    )}
                  </View>
                </View>
              </View>
            </View>
          </>
        ))}

        {/* Family Information */}
        {renderCard('Family Information', 'users', (
          <>
            {/* Family Members Grid */}
            {familyMembers.length > 0 && (
              <View style={styles.membersSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Family Members</Text>
                  <Text style={styles.memberCount}>{familyMembers.length} members</Text>
                </View>
                
                <View style={styles.membersGrid}>
                  {familyMembers.map((member) => (
                    <View key={member.id} style={styles.memberCard}>
                      <View style={styles.memberHeader}>
                        <View style={[styles.avatar, { backgroundColor: getRelationshipColor(member.relationship) }]}>
                          <Ionicons 
                            name={getRelationshipIcon(member.relationship)} 
                            size={20} 
                            color="#FFFFFF" 
                          />
                        </View>
                        <TouchableOpacity
                          onPress={() => handleRemoveMember(member.id)}
                          style={styles.removeButton}
                        >
                          <Ionicons name="close-circle" size={18} color="#FF5A1F" />
                        </TouchableOpacity>
                      </View>
                      
                      <Text style={styles.memberName}>{member.name}</Text>
                      <Text style={[styles.memberRelationship, { color: getRelationshipColor(member.relationship) }]}>
                        {member.relationship}
                      </Text>
                      
                      {member.age && (
                        <View style={styles.memberDetail}>
                          <Ionicons name="calendar" size={14} color="#7D7562" />
                          <Text style={styles.memberDetailText}>{member.age} years</Text>
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Add Member Section */}
            <View style={styles.addMemberSection}>
              {!showAddForm ? (
                <TouchableOpacity
                  style={styles.addCard}
                  onPress={() => setShowAddForm(true)}
                  activeOpacity={0.8}
                >
                  <View style={styles.addCardContent}>
                    <View style={styles.addIcon}>
                      <Ionicons name="add" size={24} color="#FFFFFF" />
                    </View>
                    <Text style={styles.addCardTitle}>Add Family Member</Text>
                    <Text style={styles.addCardSubtitle}>Include everyone in your nutrition journey</Text>
                  </View>
                </TouchableOpacity>
              ) : (
                <View style={styles.formCard}>
                  <View style={styles.formHeader}>
                    <Text style={styles.formTitle}>New Family Member</Text>
                    <TouchableOpacity
                      onPress={() => {
                        setShowAddForm(false);
                        setNewMember({
                          name: '',
                          relationship: '',
                          customRelationship: '',
                          age: ''
                        });
                      }}
                    >
                      <Ionicons name="close" size={24} color="#7D7562" />
                    </TouchableOpacity>
                  </View>
                  
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Name</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter name"
                      placeholderTextColor="#7D7562"
                      value={newMember.name}
                      onChangeText={(text) => setNewMember(prev => ({ ...prev, name: text }))}
                    />
                  </View>
                  
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Relationship</Text>
                    <TouchableOpacity
                      style={styles.relationshipButton}
                      onPress={() => setShowRelationshipModal(true)}
                    >
                      <Text style={[styles.relationshipText, !newMember.relationship && styles.placeholderText]}>
                        {newMember.relationship || 'Select relationship'}
                      </Text>
                      <Ionicons name="chevron-down" size={20} color="#524500" />
                    </TouchableOpacity>
                  </View>
                  
                  {/* Custom Relationship Input */}
                  {newMember.relationship === 'Custom' && (
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>Custom Relationship</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Enter custom relationship"
                        placeholderTextColor="#7D7562"
                        value={newMember.customRelationship}
                        onChangeText={(text) => setNewMember(prev => ({ ...prev, customRelationship: text }))}
                      />
                    </View>
                  )}
                  
                  <View style={styles.inputRow}>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={styles.inputLabel}>Age (optional)</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Age"
                        placeholderTextColor="#7D7562"
                        value={newMember.age}
                        onChangeText={(text) => setNewMember(prev => ({ ...prev, age: text }))}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                  
                  <TouchableOpacity
                    style={styles.addMemberButton}
                    onPress={handleAddMember}
                  >
                    <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                    <Text style={styles.addMemberButtonText}>Add Member</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </>
        ))}
      </ScrollView>

      {/* Nutrition Goals Modal */}
      <Modal
        visible={showNutritionModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowNutritionModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Set your nutrition goals</Text>
              <TouchableOpacity
                onPress={() => setShowNutritionModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#7D7562" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.goalsContainer}>
                {nutritionGoals.map((goal) => (
                  <TouchableOpacity
                    key={goal.id}
                    style={[styles.modalGoalCard, selectedNutritionGoal === goal.id && styles.modalSelectedCard]}
                    onPress={() => handleNutritionGoalSelect(goal.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.goalContent}>
                      <View style={styles.nutritionIconContainer}>
                        <View style={[styles.iconBackground, selectedNutritionGoal === goal.id && styles.selectedIconBackground]}>
                          <Ionicons 
                            name={goal.icon as any} 
                            size={24} 
                            color={selectedNutritionGoal === goal.id ? '#F5F5DC' : '#524500'} 
                          />
                        </View>
                      </View>
                      <View style={styles.goalText}>
                        <Text style={[styles.goalTitle, selectedNutritionGoal === goal.id && styles.selectedText]}>
                          {goal.title}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
                
                {/* Custom Goal Text Input */}
                {selectedNutritionGoal === 'custom' && (
                  <View style={styles.customGoalContainer}>
                    <Text style={styles.customGoalLabel}>Describe your custom goal:</Text>
                    <TextInput
                      style={styles.customGoalInput}
                      value={customNutritionGoal}
                      onChangeText={setCustomNutritionGoal}
                      placeholder="e.g., Build muscle while losing fat, Follow keto diet..."
                      placeholderTextColor="#7D7562"
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                    />
                  </View>
                )}
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowNutritionModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.modalSaveButton,
                  (selectedNutritionGoal !== 'custom' || (selectedNutritionGoal === 'custom' && customNutritionGoal.trim().length > 0)) && styles.modalSaveButtonActive
                ]}
                onPress={handleSaveNutritionGoal}
                disabled={selectedNutritionGoal === 'custom' && customNutritionGoal.trim().length === 0}
              >
                <Text style={styles.modalSaveText}>Save Goal</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Relationship Selection Modal */}
      <Modal
        visible={showRelationshipModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowRelationshipModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Relationship</Text>
              <TouchableOpacity
                onPress={() => setShowRelationshipModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#7D7562" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.relationshipOptionsContainer}>
                {relationshipOptions.map((relationship) => (
                  <TouchableOpacity
                    key={relationship}
                    style={[
                      styles.relationshipOption,
                      newMember.relationship === relationship && styles.relationshipOptionSelected
                    ]}
                                         onPress={() => {
                       if (relationship === 'Custom') {
                         setNewMember(prev => ({ ...prev, relationship, customRelationship: '' }));
                       } else {
                         setNewMember(prev => ({ ...prev, relationship, customRelationship: '' }));
                       }
                       setShowRelationshipModal(false);
                     }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.relationshipOptionContent}>
                      <View style={[styles.relationshipIcon, { backgroundColor: getRelationshipColor(relationship) }]}>
                        <Ionicons 
                          name={getRelationshipIcon(relationship)} 
                          size={20} 
                          color="#FFFFFF" 
                        />
                      </View>
                      <Text style={[
                        styles.relationshipOptionText,
                        newMember.relationship === relationship && styles.relationshipOptionTextSelected
                      ]}>
                        {relationship}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Validation Error Dialog */}
      <ConfirmationDialog
        visible={showValidationModal}
        title="Validation Error"
        message="Please fix the validation errors before saving. Check that all required fields are filled and measurement values are within valid ranges."
        confirmText="OK"
        cancelText=""
        onConfirm={() => setShowValidationModal(false)}
        onCancel={() => setShowValidationModal(false)}
        confirmType="danger"
      />

      {/* Save Success Dialog */}
      <ConfirmationDialog
        visible={showSaveModal}
        title="Success!"
        message="Your profile has been updated successfully."
        confirmText="Continue"
        cancelText="Cancel"
        onConfirm={() => {
          setShowSaveModal(false);
          onClose ? onClose() : router.push('/?tab=Settings');
        }}
        onCancel={() => setShowSaveModal(false)}
        confirmType="success"
      />

      {/* Permission Required Dialog */}
      <ConfirmationDialog
        visible={showPermissionDialog}
        title="Permission Required"
        message="Please grant permission to access your photo library to change your profile picture."
        confirmText="OK"
        cancelText=""
        onConfirm={() => setShowPermissionDialog(false)}
        onCancel={() => setShowPermissionDialog(false)}
        confirmType="default"
      />

      {/* Image Picker Error Dialog */}
      <ConfirmationDialog
        visible={showImageErrorDialog}
        title="Error"
        message="Failed to pick image. Please try again."
        confirmText="OK"
        cancelText=""
        onConfirm={() => setShowImageErrorDialog(false)}
        onCancel={() => setShowImageErrorDialog(false)}
        confirmType="danger"
      />

      {/* Image Success Dialog */}
      <ConfirmationDialog
        visible={showImageSuccessDialog}
        title="Success"
        message="Profile picture updated successfully!"
        confirmText="OK"
        cancelText=""
        onConfirm={() => setShowImageSuccessDialog(false)}
        onCancel={() => setShowImageSuccessDialog(false)}
        confirmType="success"
      />

      {/* Image Process Error Dialog */}
      <ConfirmationDialog
        visible={showImageProcessErrorDialog}
        title="Error"
        message="Failed to update profile picture. Please try again."
        confirmText="OK"
        cancelText=""
        onConfirm={() => setShowImageProcessErrorDialog(false)}
        onCancel={() => setShowImageProcessErrorDialog(false)}
        confirmType="danger"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  headerContainer: {
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  titleContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2A9D8F',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  titleUnderline: {
    width: 40,
    height: 3,
    backgroundColor: '#2A9D8F',
    borderRadius: 2,
  },
  saveButton: {
    backgroundColor: '#E8F4F1',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2A9D8F',
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
    borderColor: '#ccc',
  },
  saveButtonText: {
    color: '#2A9D8F',
    fontSize: 16,
    fontWeight: '500',
  },
  addMemberButton: {
    backgroundColor: '#2A9D8F',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addMemberButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Platform.OS === 'ios' ? 100 : 80,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 24,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    backgroundColor: '#FFFEFD',
    borderWidth: 1,
    borderColor: '#F2F2F2',
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  changePhotoButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: '#E8F4F1',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2A9D8F',
  },
  changePhotoText: {
    color: '#2A9D8F',
    fontSize: 14,
    fontWeight: '500',
  },
  changePhotoButtonDisabled: {
    opacity: 0.6,
  },
  card: {
    backgroundColor: '#FFFEFD',
    borderRadius: 15,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F2F2F2',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E8F4F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  textArea: {
    height: 80,
    paddingTop: 14,
  },
  textInputError: {
    borderColor: '#FF5A1F',
    borderWidth: 2,
  },
  errorText: {
    color: '#FF5A1F',
    fontSize: 12,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
  },
  measurementToggleContainer: {
    marginBottom: 20,
  },
  measurementLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  measurementToggle: {
    flexDirection: 'row',
    gap: 12,
  },
  toggleButton: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  toggleButtonContent: {
    alignItems: 'center',
    gap: 8,
  },
  toggleButtonActive: {
    backgroundColor: '#FF5A1F',
    shadowColor: '#FF5A1F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  toggleButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  toggleButtonTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  toggleButtonSubtext: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  toggleButtonSubtextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  radioGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  radioButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  radioButtonActive: {
    backgroundColor: '#2A9D8F',
    borderColor: '#2A9D8F',
  },
  radioButtonText: {
    fontSize: 14,
    color: '#666',
  },
  radioButtonTextActive: {
    color: '#fff',
  },
  readOnlyField: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  readOnlyText: {
    fontSize: 16,
    color: '#666',
  },
  currentValueText: {
    fontSize: 12,
    color: '#FF5A1F',
    marginTop: 4,
    fontStyle: 'italic',
  },
  // Family member styles
  membersSection: {
    width: '100%',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  memberCount: {
    fontSize: 14,
    color: '#7D7562',
    fontWeight: '500',
  },
  membersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    width: '48%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  memberHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButton: {
    padding: 2,
  },
  memberName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  memberRelationship: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  memberDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  memberDetailText: {
    fontSize: 12,
    color: '#7D7562',
  },
  addMemberSection: {
    marginTop: 24,
  },
  addCard: {
    backgroundColor: '#E8F4F1',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#2A9D8F',
    borderStyle: 'dashed',
    padding: 24,
  },
  addCardContent: {
    alignItems: 'center',
    gap: 12,
  },
  addIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2A9D8F',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  addCardSubtitle: {
    fontSize: 14,
    color: '#7D7562',
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  input: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  relationshipButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  relationshipText: {
    fontSize: 16,
    color: '#333',
  },
  placeholderText: {
    color: '#7D7562',
  },
  // Nutrition styles
  nutritionSection: {
    width: '100%',
  },
  nutritionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  nutritionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  editButton: {
    padding: 8,
  },
  currentGoalCard: {
    backgroundColor: '#E8F4F1',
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
  goalContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nutritionIconContainer: {
    marginRight: 16,
  },
  iconBackground: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8F4F1',
    borderWidth: 2,
    borderColor: '#2A9D8F',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedIconBackground: {
    backgroundColor: '#2A9D8F',
    borderColor: '#2A9D8F',
  },
  goalText: {
    flex: 1,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  selectedText: {
    color: '#333',
  },
  customGoalSubtitle: {
    fontSize: 12,
    color: '#7D7562',
    marginTop: 4,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  modalScroll: {
    paddingHorizontal: 20,
  },
  goalsContainer: {
    width: '100%',
    gap: 16,
    paddingVertical: 20,
  },
  modalGoalCard: {
    backgroundColor: '#E8F4F1',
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
  modalSelectedCard: {
    backgroundColor: '#E8F4F1',
    borderWidth: 2,
    borderColor: '#2A9D8F',
  },
  customGoalContainer: {
    marginTop: 8,
  },
  customGoalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  customGoalInput: {
    backgroundColor: '#E8F4F1',
    borderWidth: 2,
    borderColor: '#2A9D8F',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#6C757D',
    fontWeight: '500',
  },
  modalSaveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#E5E5E5',
    alignItems: 'center',
  },
  modalSaveButtonActive: {
    backgroundColor: '#2A9D8F',
  },
  modalSaveText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  // Measurement styles
  measurementCardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  measurementCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    minWidth: 0, // Allow flex shrinking
  },
  measurementIcon: {
    marginBottom: 8,
  },
  measurementCardLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2A9D8F',
    marginBottom: 12,
  },
  unitToggle: {
    flexDirection: 'row',
    backgroundColor: '#E8F4F1',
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
  measurementInputRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginTop: 12,
    gap: 8,
    width: '100%',
  },
  measurementInputCol: {
    alignItems: 'center',
    flex: 1,
    maxWidth: 60,
  },
  measurementInputColWide: {
    alignItems: 'center',
    flex: 1,
    maxWidth: 80,
  },
  measurementInputLabel: {
    fontSize: 16,
    color: '#7D7562',
    marginBottom: 8,
    fontWeight: '500',
  },
  measurementInput: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 14,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    textAlign: 'center',
    width: '100%',
    maxWidth: 70,
  },
  measurementInputError: {
    borderColor: '#FF5A1F',
    borderWidth: 2,
  },
  measurementErrorText: {
    color: '#FF5A1F',
    fontSize: 12,
    marginTop: 4,
  },
  // Relationship modal styles
  relationshipOptionsContainer: {
    width: '100%',
    gap: 12,
    paddingVertical: 20,
  },
  relationshipOption: {
    backgroundColor: '#E8F4F1',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  relationshipOptionSelected: {
    backgroundColor: '#E8F4F1',
    borderWidth: 2,
    borderColor: '#2A9D8F',
  },
  relationshipOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  relationshipIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  relationshipOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  relationshipOptionTextSelected: {
    color: '#333',
  },
}); 