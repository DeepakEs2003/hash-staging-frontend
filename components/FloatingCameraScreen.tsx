import { useOnboardingDataContext } from '@/app/(onboarding)/components/OnboardingDataContext';
import { useUser } from '@clerk/clerk-expo';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Dimensions, Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import SnapTrackHeader from './snap-track-tab/SnapTrackHeader';
import MealScannerHeader from './snap-track-tab/MealScannerHeader';
import { handleComparison as handleComparisonHandler } from './analysis-screen-components/comparisonHandlers';
import ComparisonResultScreen from './analysis-screen-components/ComparisonResultScreen';
import { handleSaveImages } from './analysis-screen-components/imageAnalysisHandlers';
import ImageAnalysisScreen from './analysis-screen-components/ImageAnalysisScreen';
import MultiItemAnalysisScreen from './analysis-screen-components/MultiItemAnalysisScreen';
import FamilyMemberSelector from './FamilyMemberSelector';
import { compressImageIfTooLarge } from './imageUtils';
import ModernLoader from './ModernLoader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const TIME_ORDER = ['morning', 'afternoon', 'evening', 'bedtime'];
function getCurrentTimeSlot() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'bedtime';
}

// Common medication fetching function
const fetchMedicationsForCurrentTime = async (userId: string) => {
  // 1. Fetch all medications for the user
  const medsRes = await fetch(`https://hash-backend-eight.vercel.app/api/medi-history?user_id=${encodeURIComponent(userId)}`);
  const allMedications: Array<{ time_of_day?: string[] | string; timeOfDay?: string[] | string; [key: string]: any }> = await medsRes.json();



  // 2. Get current time slot
  const currentSlot = getCurrentTimeSlot();

  // 3. Filter medications for current time slot (robust to field name and case)
  const medsForNow = allMedications.filter((med: any) => {
    const times = med.time_of_day || med.timeOfDay;
    if (Array.isArray(times)) {
      return times.some((t: string) => t.toLowerCase() === currentSlot);
    }
    if (typeof times === 'string') {
      return times.toLowerCase() === currentSlot;
    }
    return false;
  });

  // 4. Map medications to backend-expected structure
  const medsForNowMapped = medsForNow.map((med: any) => ({
    name: med.name,
    dosage: med.dosage,
    frequency: med.frequency,
    timeOfDay: Array.isArray(med.time_of_day)
      ? med.time_of_day.map((t: string) => t.charAt(0).toLowerCase() + t.slice(1))
      : (typeof med.time_of_day === 'string'
          ? [med.time_of_day.charAt(0).toLowerCase() + med.time_of_day.slice(1)]
          : []),
    notes: med.notes || ''
  }));

  return medsForNowMapped;
};

const FloatingCameraScreen: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const [analysisImageUri, setAnalysisImageUri] = useState<string | null>(null);
  const [capturedImages, setCapturedImages] = useState<string[]>([]);
  const [isInCaptureMode, setIsInCaptureMode] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set());
  const [showFooterUI, setShowFooterUI] = useState(false);
  const [showSourceModal, setShowSourceModal] = useState(false); // <-- new state
  const [isCompressing, setIsCompressing] = useState(false); // <-- new state for compression loading
  const [loadingType, setLoadingType] = useState<'single-analysis' | 'comparison' | 'multi-analysis' | 'processing'>('processing');
  const footerAnim = useRef(new Animated.Value(0)).current;
  const modalScaleAnim = useRef(new Animated.Value(0.85)).current;
  const modalOpacityAnim = useRef(new Animated.Value(0)).current;
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  

  const [comparisonResult, setComparisonResult] = useState<any>(null);
  const [comparisonImages, setComparisonImages] = useState<string[]>([]);
  

  const [multiItemAnalysisResult, setMultiItemAnalysisResult] = useState<any>(null);
  const [multiItemImages, setMultiItemImages] = useState<string[]>([]);
  const [selectedMultiItem, setSelectedMultiItem] = useState<number | 'summary' | null>(null);
  const [showFamilyMemberSelector, setShowFamilyMemberSelector] = useState(false);
  const [selectedFamilyMember, setSelectedFamilyMember] = useState<any>(null);
  const [pendingAction, setPendingAction] = useState<'analysis' | 'comparison' | null>(null);

  useEffect(() => {
    Animated.timing(footerAnim, {
      toValue: showFooterUI ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [showFooterUI, footerAnim]);

  useEffect(() => {
    if (showSourceModal) {
      modalScaleAnim.setValue(0.85);
      modalOpacityAnim.setValue(0);
      Animated.parallel([
        Animated.spring(modalScaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          friction: 7,
        }),
        Animated.timing(modalOpacityAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(modalScaleAnim, {
          toValue: 0.85,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.timing(modalOpacityAnim, {
          toValue: 0,
          duration: 140,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showSourceModal]);

  const [loading, setLoading] = useState(false);
  const { onboardingData, loading: onboardingLoading } = useOnboardingDataContext();
  const firstName = onboardingData?.screen1?.FirstName;
  const { user } = useUser();

  // Check permissions on component mount
  useEffect(() => {
    const checkPermissions = async () => {
      try {
        const cameraStatus = await ImagePicker.getCameraPermissionsAsync();
        const mediaLibraryStatus = await ImagePicker.getMediaLibraryPermissionsAsync();
        

      } catch (error) {
        console.error('❌ Error checking permissions:', error);
      }
    };
    
    checkPermissions();
  }, []);

  // Show custom modal instead of opening camera directly
  const handleUploadPress = () => {
    setShowSourceModal(true);
  };

  // Refactored: set isInCaptureMode after first image is added
  const captureImage = async () => {
    setShowSourceModal(false); // <-- Close modal immediately
    try {
      // Request camera permissions first
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is required to take photos.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        
        setLoadingType('processing');
        setIsCompressing(true); // Show loader
        try {
          const { uri: processedUri } = await compressImageIfTooLarge(uri);
          setCapturedImages(prev => {
            if (prev.length === 0) setIsInCaptureMode(true);
            return [...prev, processedUri];
          });
        } catch (err) {
          console.error('❌ Error processing image:', err);
          Alert.alert('Error', 'Failed to process image. Please try again.');
        } finally {
          setIsCompressing(false); // Hide loader
        }
      }
    } catch (error) {
      console.error('❌ Camera error:', error);
      Alert.alert('Error', 'Could not access camera.');
    }
    // Removed setShowSourceModal(false) from finally
  };

  const addImageFromGallery = async () => {
    setShowSourceModal(false); // <-- Close modal immediately
    try {
      // Request photo library permissions first
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Photo library permission is required to select photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        
        setLoadingType('processing');
        setIsCompressing(true); // Show loader
        try {
          const { uri: processedUri } = await compressImageIfTooLarge(uri);
          setCapturedImages(prev => {
            if (prev.length === 0) setIsInCaptureMode(true);
            return [...prev, processedUri];
          });
        } catch (err) {
          console.error('❌ Error processing image:', err);
          Alert.alert('Error', 'Failed to process image. Please try again.');
        } finally {
          setIsCompressing(false); // Hide loader
        }
      }
    } catch (error) {
      console.error('❌ Gallery error:', error);
      Alert.alert('Error', 'Could not access gallery.');
    }
    // Removed setShowSourceModal(false) from finally
  };

  const handleKeepScanning = () => {
    captureImage();
  };

  const handleSaveImagesLocal = async () => {
    setShowFamilyMemberSelector(true);
    setPendingAction('analysis');
  };

  const handleComparison = async () => {
    setShowFamilyMemberSelector(true);
    setPendingAction('comparison');
  };

  const handleFamilyMemberSelected = async (member: any) => {
    setSelectedFamilyMember(member);
    setShowFamilyMemberSelector(false);
    
    const userId = user?.primaryEmailAddress?.emailAddress;
    if (!userId) {
      Alert.alert('Error', 'User not logged in');
      return;
    }

    // Fetch medications for current time
    const medsForNowMapped = await fetchMedicationsForCurrentTime(userId);

    if (pendingAction === 'analysis') {
      // Set loading type based on number of images
      if (capturedImages.length === 1) {
        setLoadingType('single-analysis');
      } else {
        setLoadingType('multi-analysis');
      }
      setLoading(true);
      
      await handleSaveImages(
        capturedImages,
        userId,
        medsForNowMapped,
        setLoading,
        setAnalysisResult,
        setAnalysisImageUri,
        setIsInCaptureMode,
        setCapturedImages,
        setMultiItemAnalysisResult,
        setMultiItemImages,
        setSelectedMultiItem,
        member // Pass selected family member
      );
      // Don't call onBack here - let the ImageAnalysisScreen handle it
    } else if (pendingAction === 'comparison') {
      // Store the images before they get cleared
      setComparisonImages([...capturedImages]);
      setLoadingType('comparison');
      setLoading(true);
      
      await handleComparisonHandler(
        capturedImages,
        userId,
        medsForNowMapped,
        setLoading,
        setComparisonResult,
        setIsInCaptureMode,
        setCapturedImages,
        member // Pass selected family member
      );
      // Don't call onBack here - let the ComparisonResultScreen handle it
    }
    
    setPendingAction(null);
  };

  

  const handleImagePress = (index: number) => {
    if (selectedImages.size > 0) {
      // If selection mode is active, toggle selection on press
      handleImageLongPress(index);
    } else {
      // Otherwise, open preview modal
      setSelectedImageIndex(index);
    }
  };

  const closeImageModal = () => {
    setSelectedImageIndex(null);
  };

  const handleImageLongPress = (index: number) => {
    const newSelectedImages = new Set(selectedImages);
    if (newSelectedImages.has(index)) {
      newSelectedImages.delete(index);
    } else {
      newSelectedImages.add(index);
    }
    setSelectedImages(newSelectedImages);
    setShowFooterUI(newSelectedImages.size > 0);
  };

  const clearSelection = () => {
    setSelectedImages(new Set());
    setShowFooterUI(false);
  };

  const handleRetakeSelected = async () => {
    if (selectedImages.size === 1) {
      // Replace single selected image with new capture
      const selectedIndex = Array.from(selectedImages)[0];
      try {
        // Request camera permissions first
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Camera permission is required to take photos.');
          return;
        }

        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: false,
          quality: 1,
        });
        
        if (!result.canceled && result.assets && result.assets.length > 0) {
          const uri = result.assets[0].uri;
          try {
            const { uri: processedUri } = await compressImageIfTooLarge(uri);
            const newImages = [...capturedImages];
            newImages[selectedIndex] = processedUri;
            setCapturedImages(newImages);
            clearSelection();
          } catch (err) {
            console.error('Error processing image:', err);
          }
        }
      } catch (error) {
        Alert.alert('Error', 'Could not access camera.');
      }
    } else {
      // Remove multiple selected images
      const newImages = capturedImages.filter((_, index) => !selectedImages.has(index));
      setCapturedImages(newImages);
      clearSelection();
    }
  };

  const handleDeleteSelected = () => {
    const newImages = capturedImages.filter((_, index) => !selectedImages.has(index));
    setCapturedImages(newImages);
    clearSelection();
  };

  // Loader UI
  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}> 
        <ModernLoader 
          visible={loading} 
          type={loadingType}
        />
      </View>
    );
  }

  if (analysisImageUri && analysisResult) {
    return (
      <ImageAnalysisScreen
        imageUri={analysisImageUri}
        analysisResult={analysisResult}
        onBack={() => {
          setAnalysisImageUri(null);
          setAnalysisResult(null);
          setIsInCaptureMode(false); // Reset capture mode to show camera interface
          setCapturedImages([]); // Clear captured images
          
          // For single image analysis, don't call parent onBack
          // This allows "Try Again" to show camera interface
        }}
        onCloseModal={() => {
          // Call parent onBack to close the entire modal
          if (onBack) {
            onBack();
          }
        }}
        onEdit={async (newDishName) => {
          console.log('🔄 ImageAnalysisScreen - Edit button pressed');
          console.log('🔄 New dish name:', newDishName);
          console.log('🔄 Edited dish name being sent to backend:', newDishName);
          
          if (!newDishName || !analysisImageUri || !user?.primaryEmailAddress?.emailAddress) {
            console.log('🔄 Missing required data for re-analysis');
            return;
          }

          try {
            setLoading(true);
            
            // Fetch medications for current time
            const userId = user.primaryEmailAddress.emailAddress;
            const medsForNowMapped = await fetchMedicationsForCurrentTime(userId);

            // Convert image to base64
            const { base64 } = await compressImageIfTooLarge(analysisImageUri);
            const base64Url = `data:image/jpeg;base64,${base64}`;

            // Prepare payload with new dish name
            const payload = {
              messages: [
                {
                  role: 'user',
                  content: JSON.stringify({
                    type: 'analysis_request',
                    step: 'analyze', // Use analyze step to consider the edited dish name
                    image: base64Url,
                    food_name: newDishName, // Include the new dish name
                    medications: medsForNowMapped,
                  }),
                },
              ],
            };

            console.log('🔄 FloatingCameraScreen - Payload with edited dish name sent (base64 image omitted)');

            // Send to food analysis API
            const response = await fetch('https://hash-backend-eight.vercel.app/api/food-analysis', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });

            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log('🔄 New analysis result with updated dish name:', data);
            console.log('🔄 Backend response food_name:', data.food_name);
            console.log('🔄 Backend response analysis contains dishName:', data.analysis ? JSON.parse(data.analysis).dishName : 'No analysis');
            
            // Update the analysis result with new data
            setAnalysisResult(data);

            // Store updated analysis in history
            try {
              const historyPayload = {
                user_id: userId,
                type: 'analysis',
                image_uri: base64Url,
                family_member: selectedFamilyMember ? (selectedFamilyMember.name || 'me') : 'me',
                ...data,
              };
              fetch('https://hash-backend-eight.vercel.app/api/history', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(historyPayload),
              })
                .then(res => res.json())
                .catch(err => console.error('Failed to store updated analysis history:', err));
            } catch (err) {
              console.error('Error preparing updated analysis history:', err);
            }

          } catch (error) {
            console.error('Error re-analyzing with new dish name:', error);
            Alert.alert('Error', 'Failed to update analysis. Please try again.');
          } finally {
            setLoading(false);
          }
        }}
        onIngredientsUpdate={async (newAnalysisResult) => {
          
                      if (!newAnalysisResult || !user?.primaryEmailAddress?.emailAddress) {
              return;
            }

          try {
            setLoading(true);
            
            // Update the analysis result with new data
            setAnalysisResult(newAnalysisResult);

            // Store updated analysis in history
            try {
              const userId = user.primaryEmailAddress.emailAddress;
              const { base64 } = await compressImageIfTooLarge(analysisImageUri);
              const base64Url = `data:image/jpeg;base64,${base64}`;
              
              const historyPayload = {
                user_id: userId,
                type: 'analysis',
                image_uri: base64Url,
                family_member: selectedFamilyMember ? (selectedFamilyMember.name || 'me') : 'me',
                ...newAnalysisResult,
              };
              fetch('https://hash-backend-eight.vercel.app/api/history', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(historyPayload),
              })
                .then(res => res.json())
                .catch(err => console.error('Failed to store updated analysis history:', err));
            } catch (err) {
              console.error('Error preparing updated analysis history:', err);
            }

          } catch (error) {
            console.error('Error updating analysis with new ingredients:', error);
            Alert.alert('Error', 'Failed to update analysis. Please try again.');
          } finally {
            setLoading(false);
          }
        }}
        isLoading={loading}
      />
    );
  }

  if (comparisonResult) {
    return (
      <ComparisonResultScreen
        result={comparisonResult}
        images={comparisonImages}
        onBack={() => {
          setComparisonResult(null);
          setComparisonImages([]);
          // Call parent onBack to close modal and trigger refresh
          if (onBack) {
            onBack();
          }
        }}
      />
    );
  }

  if (multiItemAnalysisResult && selectedMultiItem !== null) {
    if (selectedMultiItem === 'summary') {
      // Show ImageAnalysisScreen for unified meal summary
      return (
        <ImageAnalysisScreen
          imageUri={multiItemImages[0]} // or a stitched/representative image
          images={multiItemImages}
          analysisResult={{ 
            analysis: multiItemAnalysisResult.unifiedMeal,
            medication_alert: multiItemAnalysisResult.unifiedMeal?.medicationAlert || multiItemAnalysisResult.unifiedMeal?.medication_alert
          }}
          onBack={() => {
            setSelectedMultiItem(null);
            setIsInCaptureMode(false); // Reset capture mode to show camera interface
            setCapturedImages([]); // Clear captured images
            // Call parent onBack to close modal and trigger refresh
            if (onBack) {
              onBack();
            }
          }}
        />
      );
    } else {
      // Show ImageAnalysisScreen for selected item
      return (
        <ImageAnalysisScreen
          imageUri={multiItemImages[selectedMultiItem]}
          analysisResult={{ 
            analysis: multiItemAnalysisResult.items[selectedMultiItem],
            medication_alert: multiItemAnalysisResult.items[selectedMultiItem]?.medicationAlert || multiItemAnalysisResult.items[selectedMultiItem]?.medication_alert
          }}
          onBack={() => {
            setSelectedMultiItem(null);
            setIsInCaptureMode(false); // Reset capture mode to show camera interface
            setCapturedImages([]); // Clear captured images
            // Call parent onBack to close modal and trigger refresh
            if (onBack) {
              onBack();
            }
          }}
        />
      );
    }
  }
  if (multiItemAnalysisResult && selectedMultiItem === null) {
    // Show MultiItemAnalysisScreen for item selection
    return (
      <MultiItemAnalysisScreen
        items={multiItemAnalysisResult.items}
        images={multiItemImages}
        onSelectItem={setSelectedMultiItem}
        onBack={() => {
          setMultiItemAnalysisResult(null);
          setMultiItemImages([]);
          // Call parent onBack to close modal and trigger refresh
          if (onBack) {
            onBack();
          }
        }}
      />
    );
  }

  if (isInCaptureMode) {
    return (
      <View style={styles.container}>
        {/* Header */}
        <MealScannerHeader onBack={onBack} />

        {/* Captured Images Display */}
        <View style={styles.imagesContainer}>
          {capturedImages.length === 1 && (
            <TouchableOpacity 
              style={styles.singleImageWrapper}
              onPress={() => handleImagePress(0)}
              onLongPress={() => handleImageLongPress(0)}
              activeOpacity={0.8}
            >
              <Image 
                source={{ uri: capturedImages[0] }} 
                style={[
                  styles.singleImage,
                  selectedImages.has(0) && styles.selectedImage
                ]} 
              />
              <View style={styles.imageNumber}>
                <Text style={styles.imageNumberText}>1</Text>
              </View>
              {selectedImages.has(0) && (
                <View style={styles.selectionIndicator}>
                  <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                </View>
              )}
            </TouchableOpacity>
          )}
          
          {capturedImages.length === 2 && (
            <View style={styles.twoImageRow}>
              {capturedImages.map((imageUri, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={styles.twoImageWrapper}
                  onPress={() => handleImagePress(index)}
                  onLongPress={() => handleImageLongPress(index)}
                  activeOpacity={0.8}
                >
                  <Image 
                    source={{ uri: imageUri }} 
                    style={[
                      styles.twoImage,
                      selectedImages.has(index) && styles.selectedImage
                    ]} 
                  />
                  <View style={styles.imageNumber}>
                    <Text style={styles.imageNumberText}>{index + 1}</Text>
                  </View>
                  {selectedImages.has(index) && (
                    <View style={styles.selectionIndicator}>
                      <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
          
          {capturedImages.length === 3 && (
            <View style={styles.threeImageGridContainer}>
              <View style={styles.threeImageGridRow}>
                {[0, 1].map((index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.threeImageGridItem}
                    onPress={() => handleImagePress(index)}
                    onLongPress={() => handleImageLongPress(index)}
                    activeOpacity={0.8}
                  >
                    <Image
                      source={{ uri: capturedImages[index] }}
                      style={[
                        styles.threeImageGridImage,
                        selectedImages.has(index) && styles.selectedImage,
                      ]}
                    />
                    <View style={styles.imageNumber}>
                      <Text style={styles.imageNumberText}>{index + 1}</Text>
                    </View>
                    {selectedImages.has(index) && (
                      <View style={styles.selectionIndicator}>
                        <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
              <View style={[styles.threeImageGridRow, styles.threeImageGridRowBottom]}>
                <TouchableOpacity
                  style={styles.threeImageGridItem}
                  onPress={() => handleImagePress(2)}
                  onLongPress={() => handleImageLongPress(2)}
                  activeOpacity={0.8}
                >
                  <Image
                    source={{ uri: capturedImages[2] }}
                    style={[
                      styles.threeImageGridImage,
                      selectedImages.has(2) && styles.selectedImage,
                    ]}
                  />
                  <View style={styles.imageNumber}>
                    <Text style={styles.imageNumberText}>3</Text>
                  </View>
                  {selectedImages.has(2) && (
                    <View style={styles.selectionIndicator}>
                      <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                    </View>
                  )}
                </TouchableOpacity>
                <View style={[styles.threeImageGridItem, {opacity: 0, pointerEvents: 'none'}]} />
              </View>
            </View>
          )}
          
          {capturedImages.length === 4 && (
            <View style={styles.fourImageGrid}>
              {capturedImages.map((imageUri, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={styles.fourImageWrapper}
                  onPress={() => handleImagePress(index)}
                  onLongPress={() => handleImageLongPress(index)}
                  activeOpacity={0.8}
                >
                  <Image 
                    source={{ uri: imageUri }} 
                    style={[
                      styles.fourImage,
                      selectedImages.has(index) && styles.selectedImage
                    ]} 
                  />
                  <View style={styles.imageNumber}>
                    <Text style={styles.imageNumberText}>{index + 1}</Text>
                  </View>
                  {selectedImages.has(index) && (
                    <View style={styles.selectionIndicator}>
                      <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
          
          {capturedImages.length > 5 && (
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.manyImagesContainer}
            >
              {capturedImages.map((imageUri, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={styles.manyImageWrapper}
                  onPress={() => handleImagePress(index)}
                  onLongPress={() => handleImageLongPress(index)}
                  activeOpacity={0.8}
                >
                  <Image 
                    source={{ uri: imageUri }} 
                    style={[
                      styles.manyImage,
                      selectedImages.has(index) && styles.selectedImage
                    ]} 
                  />
                  <View style={styles.imageNumber}>
                    <Text style={styles.imageNumberText}>{index + 1}</Text>
                  </View>
                  {selectedImages.has(index) && (
                    <View style={styles.selectionIndicator}>
                      <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
          {capturedImages.length === 5 && (
            <View style={styles.fiveImageGridContainer}>
              <View style={styles.fiveImageRow}>
                {[0, 1].map((index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.fiveImageWrapper}
                    onPress={() => handleImagePress(index)}
                    onLongPress={() => handleImageLongPress(index)}
                    activeOpacity={0.8}
                  >
                    <Image
                      source={{ uri: capturedImages[index] }}
                      style={[
                        styles.fiveImage,
                        selectedImages.has(index) && styles.selectedImage,
                      ]}
                    />
                    <View style={styles.imageNumber}>
                      <Text style={styles.imageNumberText}>{index + 1}</Text>
                    </View>
                    {selectedImages.has(index) && (
                      <View style={styles.selectionIndicator}>
                        <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.fiveImageRow}>
                {[2, 3].map((index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.fiveImageWrapper}
                    onPress={() => handleImagePress(index)}
                    onLongPress={() => handleImageLongPress(index)}
                    activeOpacity={0.8}
                  >
                    <Image
                      source={{ uri: capturedImages[index] }}
                      style={[
                        styles.fiveImage,
                        selectedImages.has(index) && styles.selectedImage,
                      ]}
                    />
                    <View style={styles.imageNumber}>
                      <Text style={styles.imageNumberText}>{index + 1}</Text>
                    </View>
                    {selectedImages.has(index) && (
                      <View style={styles.selectionIndicator}>
                        <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.fiveImageRow}>
                <TouchableOpacity
                  style={styles.fiveImageWrapper}
                  onPress={() => handleImagePress(4)}
                  onLongPress={() => handleImageLongPress(4)}
                  activeOpacity={0.8}
                >
                  <Image
                    source={{ uri: capturedImages[4] }}
                    style={[
                      styles.fiveImage,
                      selectedImages.has(4) && styles.selectedImage,
                    ]}
                  />
                  <View style={styles.imageNumber}>
                    <Text style={styles.imageNumberText}>5</Text>
                  </View>
                  {selectedImages.has(4) && (
                    <View style={styles.selectionIndicator}>
                      <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                    </View>
                  )}
                </TouchableOpacity>
                <View style={[styles.fiveImageWrapper, {opacity: 0, pointerEvents: 'none'}]} />
              </View>
            </View>
          )}
        </View>

        {/* Spacer */}
        <View style={styles.spacer} />

        {/* Camera Controls */}
        {capturedImages.length < 5 && (
          <View style={styles.cameraControls}>
            <TouchableOpacity style={styles.controlButton} onPress={addImageFromGallery}>
              <Ionicons name="images-outline" size={24} color="#666" />
            </TouchableOpacity>
           
            <TouchableOpacity style={styles.shutterButton} onPress={captureImage}>
              <View style={styles.shutterInner} />
            </TouchableOpacity>
            
            <View style={styles.placeholderButton} />
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionButtonsContainer}>
          {capturedImages.length === 1 && (
            <View style={styles.threeButtonRow}>
              <TouchableOpacity style={styles.keepScanningButton} onPress={handleKeepScanning}>
                <Text style={styles.keepScanningText}>Keep scanning</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSaveImagesLocal}>
                <Text style={styles.saveButtonText}>Start Analysis</Text>
              </TouchableOpacity>
            </View>
          )}
          {capturedImages.length === 2 && (
            <View style={styles.threeButtonRow}>
              <TouchableOpacity style={styles.keepScanningButton} onPress={handleKeepScanning}>
                <Text style={styles.keepScanningText}>Keep scanning</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.comparisonButton} onPress={handleComparison}>
                <Text style={styles.comparisonText}>Comparison</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSaveImagesLocal}>
                <Text style={styles.saveButtonText}>Start Analysis</Text>
              </TouchableOpacity>
            </View>
          )}
          {capturedImages.length >= 3 && capturedImages.length < 5 && (
            <View style={styles.twoButtonRow}>
              <TouchableOpacity style={styles.keepScanningButton} onPress={handleKeepScanning}>
                <Text style={styles.keepScanningText}>Keep scanning</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSaveImagesLocal}>
                <Text style={styles.saveButtonText}>Start Analysis</Text>
              </TouchableOpacity>
            </View>
          )}
          {capturedImages.length >= 5 && (
            <View style={styles.singleButtonRow}>
              <TouchableOpacity style={styles.saveButtonFull} onPress={handleSaveImagesLocal}>
                <Text style={styles.saveButtonText}>Start Analysis</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Bottom Navigation - Hidden by default, shown when images are selected */}
        {/* Animated Footer */}
        <Animated.View
          style={[
            styles.bottomNav,
            {
              opacity: footerAnim,
              transform: [
                {
                  translateY: footerAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [40, 0],
                  }),
                },
              ],
              position: showFooterUI ? 'relative' : 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 10,
              pointerEvents: showFooterUI ? 'auto' : 'none',
            },
          ]}
        >
          {/* Always render the content for smooth closing animation */}
          <TouchableOpacity style={styles.navItem} onPress={handleRetakeSelected}>
            <Ionicons name="camera-reverse" size={20} color="#666" />
            <Text style={styles.navText}>Retake</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={handleDeleteSelected}>
            <Ionicons name="trash" size={20} color="#d32f2f" />
            <Text style={[styles.navText, { color: '#d32f2f' }]}>Delete</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={clearSelection}>
            <Ionicons name="close" size={20} color="#666" />
            <Text style={styles.navText}>Cancel</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Image Modal */}
        <Modal
          visible={selectedImageIndex !== null}
          transparent={true}
          animationType="fade"
          onRequestClose={closeImageModal}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity 
              style={styles.modalCloseButton}
              onPress={closeImageModal}
            >
              <Ionicons name="close" size={30} color="#fff" />
            </TouchableOpacity>
            {selectedImageIndex !== null && (
              <View style={{
                borderRadius: 18,
                overflow: 'hidden',
                backgroundColor: '#f0f0f0',
                width: SCREEN_WIDTH - 40, // 20px space on each side
                height: (SCREEN_WIDTH - 40) * 1.2,
                alignSelf: 'center',
                justifyContent: 'center',
                alignItems: 'center',
                marginHorizontal: 20, // ensures space on both sides
              }}>
                <Image 
                  source={{ uri: capturedImages[selectedImageIndex] }} 
                  style={{
                    width: '100%',
                    height: '100%',
                  }}
                  resizeMode="cover"
                />
              </View>
            )}
          </View>
        </Modal>

        {/* Family Member Selector Modal */}
        <FamilyMemberSelector
          visible={showFamilyMemberSelector}
          onClose={() => setShowFamilyMemberSelector(false)}
          onSelect={handleFamilyMemberSelected}
        />
      </View>
    );
  }


  return (
    <View style={styles.container}>
      {/* Header */}
      <SnapTrackHeader onBack={onBack} />

      {/* Greeting Card */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0F0F0',
        borderRadius: 18,
        marginHorizontal: 20,
        marginTop: 12,
        marginBottom: 10,
        paddingVertical: 18,
        paddingHorizontal: 20,
        shadowColor: '#2A9D8F',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.07,
        shadowRadius: 8,
        elevation: 2,
      }}>
        {/* Left: Emoji and Text */}
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
            <Text style={{ fontSize: 26, marginRight: 6 }}>👋</Text>
            <Text style={{
              color: '#2A9D8F',
              fontSize: 22,
              fontWeight: '700',
              marginRight: 2,
            }}>
              {onboardingLoading ? 'Hi ...' : `Hi ${firstName ? firstName : 'there'},`}
            </Text>
          </View>
          <Text style={{
            fontSize: 16,
            color: '#524500',
            fontWeight: '500',
            marginTop: 2,
          }}>
            Analyze Your Meal!
          </Text>
        </View>
        {/* Right: Avatar (optional) */}
        {onboardingData?.screen1?.AvatarUrl && (
          <Image
            source={{ uri: onboardingData.screen1.AvatarUrl }}
            style={{ width: 48, height: 48, borderRadius: 24, marginLeft: 12, borderWidth: 2, borderColor: '#2A9D8F', backgroundColor: '#fff' }}
            resizeMode="cover"
          />
        )}
      </View>
      <Text style={styles.description}>
        Take a snap or upload a photo of your meal to discover its nutritional value and health benefits
      </Text>

      {/* Photo Upload Area */}
      <TouchableOpacity style={styles.uploadArea} onPress={handleUploadPress} activeOpacity={0.8}>
        <Image 
          source={require('@/assets/images/float-camera-screen.png')} 
          style={styles.cameraIcon}
          resizeMode="contain"
        />
        <Text style={styles.uploadText}>Take a snap or upload photo</Text>
      </TouchableOpacity>

      {/* Custom Modal for Image Source Selection */}
      <Modal
        visible={showSourceModal}
        transparent
        animationType="none"
        onRequestClose={() => setShowSourceModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowSourceModal(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' }}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <Animated.View
                style={{
                  backgroundColor: '#fff',
                  borderRadius: 28,
                  paddingHorizontal: 28,
                  paddingVertical: 32,
                  width: 320,
                  alignItems: 'center',
                  elevation: 12,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.18,
                  shadowRadius: 16,
                  transform: [{ scale: modalScaleAnim }],
                  opacity: modalOpacityAnim,
                }}
              >
                {/* X Close Icon */}
                <TouchableOpacity
                  onPress={() => setShowSourceModal(false)}
                  style={{
                    position: 'absolute',
                    top: 16,
                    right: 16,
                    zIndex: 2,
                    padding: 8,
                  }}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityLabel="Close"
                  accessibilityRole="button"
                >
                  <Ionicons name="close" size={26} color="#888" />
                </TouchableOpacity>
                {/* Icon */}
                <View style={{ backgroundColor: '#F0F0F0', borderRadius: 32, padding: 14, marginBottom: 10 }}>
                  <Ionicons name="camera" size={38} color="#2A9D8F" />
                </View>
                {/* Title */}
                <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 4, color: '#002B20', textAlign: 'center' }}>Select Image Source</Text>
                {/* Subtitle */}
                <Text style={{ fontSize: 15, color: '#002B20', marginBottom: 22, textAlign: 'center' }}>
                  How would you like to add your meal photo?
                </Text>
                {/* Take Photo Button */}
                <TouchableOpacity
                  style={{
                    width: '100%',
                    paddingVertical: 16,
                    borderRadius: 10,
                    backgroundColor: '#2A9D8F',
                    marginBottom: 12,
                    alignItems: 'center',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    shadowColor: '#2A9D8F',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.12,
                    shadowRadius: 4,
                  }}
                  onPress={captureImage}
                  activeOpacity={0.85}
                >
                  <Ionicons name="camera-outline" size={22} color="#fff" style={{ marginRight: 10 }} />
                  <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Take Photo</Text>
                </TouchableOpacity>
                {/* Divider with 'or' */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 6, width: '100%' }}>
                  <View style={{ flex: 1, height: 1, backgroundColor: '#eee' }} />
                  <Text style={{ marginHorizontal: 10, color: '#bbb', fontWeight: '600', fontSize: 13 }}>or</Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: '#eee' }} />
                </View>
                {/* Choose from Gallery Button */}
                <TouchableOpacity
                  style={{
                    width: '100%',
                    paddingVertical: 16,
                    borderRadius: 10,
                    backgroundColor: '#F0F0F0',
                    marginBottom: 0,
                    alignItems: 'center',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    shadowColor: '#2A9D8F',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.08,
                    shadowRadius: 4,
                  }}
                  onPress={addImageFromGallery}
                  activeOpacity={0.85}
                >
                  <Ionicons name="images-outline" size={22} color="#2A9D8F" style={{ marginRight: 10 }} />
                  <Text style={{ color: '#2A9D8F', fontSize: 16, fontWeight: '700' }}>Choose from Gallery</Text>
                </TouchableOpacity>
              </Animated.View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Loading Overlay for Image Compression */}
      {isCompressing && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2A9D8F" />
            <Text style={styles.loadingText}>Processing image...</Text>
            <Text style={styles.loadingSubtext}>Please wait while we optimize your photo</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: 4,
    paddingHorizontal: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 10,
    paddingHorizontal: 22,
    marginBottom: 12,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#222',
  },
  avatarWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#2A9D8F',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  greeting: {
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 20,
    marginBottom: 2,
    marginTop: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#222',
    marginLeft: 20,
    marginBottom: 4,
  },
  description: {
    fontSize: 16, // was 14
    color: '#524500', // was #888, now matches the greeting card subtitle
    marginLeft: 20,
    marginRight: 20,
    marginBottom: 24,
    marginTop: 10,
    textAlign: 'center', // center the text
    fontWeight: '500', // slightly bolder
    lineHeight: 22, // more readable
  },
  uploadArea: {
    backgroundColor: '#444',
    borderRadius: 18,
    marginHorizontal: 20,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 0,
  },
  uploadText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 12,
    fontWeight: '500',
  },
  cameraIcon: {
    width: 40,
    height: 40,
  },
  // New styles for capture mode
  imagesContainer: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    flex: 1,
  },
  // Single image - full screen
  singleImageWrapper: {
    flex: 1,
    marginHorizontal: 20,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  singleImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  // Two images - side by side
  twoImageRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
  },
  twoImageWrapper: {
    flex: 1,
    position: 'relative',
  },
  twoImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  // Three images - horizontal row
  threeImageRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
  },
  threeImageWrapper: {
    flex: 1,
    position: 'relative',
  },
  threeImage: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  // Four images - 2x2 grid
  
  
  imageNumber: {
    position: 'absolute',
    top: 8, // moved inward from -5
    right: 8, // moved inward from -5
    backgroundColor: '#002B20',
    borderRadius: 11,
    width: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
    elevation: 2, // Android shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  imageNumberText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  spacer: {
    height: 20,
  },
  cameraControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 40,
    marginBottom: 30,
  },
  controlButton: {
    padding: 8,
  },
  shutterButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#2A9D8F', // changed from #007AFF
  },
  shutterInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#2A9D8F', // changed from #007AFF
  },
  placeholderButton: {
    width: 40,
    height: 40,
  },
  actionButtonsContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  threeButtonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  twoButtonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  singleButtonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  keepScanningButton: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2A9D8F',
  },
  keepScanningText: {
    color: '#2A9D8F',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  comparisonButton: {
    flex: 1,
    backgroundColor: '#E8F4F1',
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2A9D8F',
  },
  comparisonText: {
    color: '#2A9D8F',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#2A9D8F',
    paddingVertical: 14,
    borderRadius: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  saveButtonFull: {
    flex: 1,
    backgroundColor: '#2A9D8F',
    paddingVertical: 14,
    borderRadius: 8,
    marginHorizontal: 20,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  navItem: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  navItemActive: {
    // Active state styling
  },
  navText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  navTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1,
    padding: 10,
  },

  selectedImage: {
    borderWidth: 3,
    borderColor: '#007AFF',
    borderRadius: 8,
  },
  selectionIndicator: {
    position: 'absolute',
    top: 5,
    left: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 10,
  },
  // New styles for 3-image grid
  threeImageGridContainer: {
    width: '100%',
    paddingHorizontal: 20,
  },
  threeImageGridRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
  },
  threeImageGridItem: {
    flex: 1,
    minWidth: 0,
    position: 'relative',
  },
  threeImageGridImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  threeImageGridRowBottom: {
    marginTop: 18,
  },
  // New styles for 4-image grid
  fourImageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    gap: 8,
  },
  fourImageWrapper: {
    width: '48%',
    marginBottom: 12,
    position: 'relative',
  },
  fourImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  // Many images - horizontal scroll
  manyImagesContainer: {
    paddingHorizontal: 20,
  },
  manyImageWrapper: {
    marginRight: 12,
    position: 'relative',
  },
  manyImage: {
    width: 80,
    height: 100,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  // New styles for 5-image grid
  fiveImageGridContainer: {
    width: '100%',
    paddingHorizontal: 20,
  },
  fiveImageRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  fiveImageWrapper: {
    width: '48%',
    position: 'relative',
  },
  fiveImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  // Loading overlay styles for image compression
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
    minWidth: 200,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#524500',
    marginTop: 16,
    textAlign: 'center',
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#7D7562',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default FloatingCameraScreen; 