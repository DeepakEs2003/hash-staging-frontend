import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Pressable, Image, ScrollView, Dimensions, Animated, Easing, ActivityIndicator, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import Markdown from 'react-native-markdown-display';
import { Flame, Egg, Wheat, Droplet, Sprout, Zap, Check, AlertCircle, AlertTriangle, Info, CheckCircle, HelpCircle } from 'lucide-react-native';
import { compressImageIfTooLarge } from '../imageUtils';
import IngredientsModal from './IngredientsModal';

type HealthCategory = 'Clearly Healthy' | 'Clearly Unhealthy' | 'Mixed' | 'Borderline' | 'Unknown';

interface ImageAnalysisScreenProps {
  imageUri: string;
  analysisResult: any;
  images?: string[];
  onBack?: () => void;
  onCloseModal?: () => void;
  onEdit?: (newDishName?: string) => void;
  onIngredientsUpdate?: (newAnalysisResult: any) => void; // New prop for ingredients analysis updates
  isLoading?: boolean; // Add loading state
  isFromLog?: boolean; // New prop to indicate if opened from Log screen
}

const COLORS = {
  text: '#222',
  textSecondary: '#666',
  primary: '#FF5A1F',
  danger: '#FF5A5F',
  healthy: '#1DB954',
  background: '#fff',
  card: '#fff',
  border: '#eee',
};

const CATEGORY_STYLES: Record<HealthCategory, { color: string; icon: any; label: string }> = {
  'Clearly Unhealthy': {
    color: COLORS.danger,
    icon: AlertCircle,
    label: 'Clearly Unhealthy',
  },
  'Mixed': {
    color: '#FFA500',
    icon: AlertTriangle,
    label: 'Mixed',
  },
  'Borderline': {
    color: '#FFD600',
    icon: Info,
    label: 'Borderline',
  },
  'Clearly Healthy': {
    color: COLORS.healthy,
    icon: CheckCircle,
    label: 'Clearly Healthy',
  },
  'Unknown': {
    color: '#888',
    icon: HelpCircle,
    label: 'Unknown',
  },
};

const categoryDescriptions: Record<HealthCategory, string> = {
  'Clearly Healthy': 'Nutrient-dense foods with minimal processing and beneficial health properties',
  'Clearly Unhealthy': 'Highly processed foods with low nutritional value and potential negative health impacts',
  'Mixed': 'Foods containing both healthy and unhealthy components in significant amounts',
  'Borderline': 'Foods with some nutritional benefits but also some concerns or limitations.',
  'Unknown': 'Unable to determine the health category of this food item. This may be due to unclear image or unfamiliar food items.'
};

const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;
const imageHeight = screenHeight * 0.4;

const HealthCategoryBadge = ({ category, expanded, onPress }: { category: HealthCategory, expanded?: boolean, onPress?: () => void }) => {
  const style = CATEGORY_STYLES[category] || CATEGORY_STYLES['Unknown'];
  const Icon = style.icon;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-10)).current;
  const [shouldRender, setShouldRender] = useState(expanded);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    if (expanded) {
      setShouldRender(true);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        })
      ]).start();
    } else if (shouldRender) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
          easing: Easing.in(Easing.ease),
        }),
        Animated.timing(slideAnim, {
          toValue: -10,
          duration: 180,
          useNativeDriver: true,
          easing: Easing.in(Easing.ease),
        })
      ]).start();
      timeout = setTimeout(() => setShouldRender(false), 180);
    }
    return () => { if (timeout) clearTimeout(timeout); };
  }, [expanded]);

  if (expanded || shouldRender) {
    return (
      <View style={{ alignSelf: 'flex-start', maxWidth: 260 }}>
        {shouldRender && (
          <Pressable onPress={onPress} style={{ alignSelf: 'flex-start', marginBottom: 6 }}>
            <Animated.View style={{
              borderLeftWidth: 4,
              borderLeftColor: style.color,
              backgroundColor: '#fafbfc',
              borderRadius: 14,
              padding: 14,
              minWidth: 120,
              maxWidth: 260,
              marginBottom: 2,
              shadowColor: 'transparent',
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}>
              <Text style={{ color: COLORS.text, fontSize: 15 }}>{categoryDescriptions[category]}</Text>
            </Animated.View>
          </Pressable>
        )}
        <Pressable onPress={onPress} style={{ alignSelf: 'flex-start' }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1.5,
            borderColor: style.color,
            borderRadius: 20,
            paddingHorizontal: 12,
            paddingVertical: 4,
            alignSelf: 'flex-start',
            backgroundColor: '#fff',
            minWidth: 120,
            maxWidth: 260,
          }}>
            <Icon size={18} color={style.color} style={{ marginRight: 6 }} />
            <Text style={{ color: style.color, fontWeight: 'bold', fontSize: 15 }}>{style.label}</Text>
          </View>
        </Pressable>
      </View>
    );
  }
  return (
    <Pressable onPress={onPress} style={{ alignSelf: 'flex-start' }}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: style.color,
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 4,
        alignSelf: 'flex-start',
        backgroundColor: '#fff',
        minWidth: 120,
        maxWidth: 260,
      }}>
        <Icon size={18} color={style.color} style={{ marginRight: 6 }} />
        <Text style={{ color: style.color, fontWeight: 'bold', fontSize: 15 }}>{style.label}</Text>
      </View>
    </Pressable>
  );
};

function getFirstNumber(value: string | number | undefined): string {
  if (typeof value === 'number') return value.toString();
  if (!value) return '-';
  const match = value.match(/(\d+(\.\d+)?)/);
  return match ? match[1] : value;
}

const ImageAnalysisScreen: React.FC<ImageAnalysisScreenProps> = ({ imageUri, analysisResult, images, onBack, onCloseModal, onEdit, onIngredientsUpdate, isLoading, isFromLog }) => {
  const [selectedTab, setSelectedTab] = useState<'Nutrition' | 'Insights'>('Nutrition');
  const [showScoreInfo, setShowScoreInfo] = useState(false);
  const [categoryExpanded, setCategoryExpanded] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [showNoFoodModal, setShowNoFoodModal] = useState(false);
  const [isEditingDishName, setIsEditingDishName] = useState(false);
  const [editedDishName, setEditedDishName] = useState('');
  const [dishNameError, setDishNameError] = useState<string | null>(null);
  const [showLimitMessage, setShowLimitMessage] = useState(false);
  // State for ingredients modal
  const [showIngredientsModal, setShowIngredientsModal] = useState(false);

  // Validation function for dish name
  const validateDishName = (name: string): string | null => {
    if (name.length > 50) {
      return 'Dish name must be 50 characters or less';
    }
    
    // Check for special characters (only allow letters, numbers, spaces, &, and parentheses)
    const validPattern = /^[a-zA-Z0-9\s&()]+$/;
    if (!validPattern.test(name)) {
      return 'Only letters, numbers, spaces, &, and parentheses () are allowed';
    }
    
    // Check for multiple consecutive spaces
    if (/\s{2,}/.test(name)) {
      return 'Multiple spaces are not allowed';
    }
    
    // Check for leading/trailing spaces
    if (name.trim() !== name) {
      return 'Leading and trailing spaces are not allowed';
    }
    
    return null;
  };

  // Handle dish name change with validation
  const handleDishNameChange = (text: string) => {
    // Only allow letters, numbers, spaces, &, and parentheses
    const cleanText = text.replace(/[^a-zA-Z0-9\s&()]/g, '');
    
    // Remove multiple consecutive spaces
    const singleSpaced = cleanText.replace(/\s+/g, ' ');
    
    // If the cleaned text would exceed 50 characters, don't update
    if (singleSpaced.length > 50) {
      setShowLimitMessage(true);
      // Hide the message after 2 seconds
      setTimeout(() => setShowLimitMessage(false), 2000);
      return; // Don't update the state, effectively blocking input
    }
    
    setShowLimitMessage(false); // Clear limit message if under limit
    setEditedDishName(singleSpaced);
    
    // Validate the cleaned text
    const error = validateDishName(singleSpaced);
    setDishNameError(error);
  };



  // Function to open ingredients modal
  const openIngredientsModal = () => {
    setShowIngredientsModal(true);
  };

  // Debug: Log the received data
  console.log('🔄 ImageAnalysisScreen - Component rendered with props:', {
    imageUri: !!imageUri,
    analysisResult: !!analysisResult,
    images: images?.length || 0,
    analysisResultType: typeof analysisResult,
    hasAnalysis: analysisResult?.analysis ? 'yes' : 'no',
    onBackFunction: typeof onBack,
    onBackExists: !!onBack
  });

  // Parse analysis JSON from backend response
  let parsedAnalysis: any = null;
  let error: string | null = null;
  let isNoFoodError = false;
  
  try {
    if (analysisResult && analysisResult.analysis) {
      parsedAnalysis = typeof analysisResult.analysis === 'string' ? JSON.parse(analysisResult.analysis) : analysisResult.analysis;
    } else if (analysisResult && typeof analysisResult === 'object') {
      // Try to use the analysisResult directly if it doesn't have an 'analysis' property
      // Check if it has the expected fields
      if (analysisResult.dishName || analysisResult.category || analysisResult.nutritionalInfo) {
        parsedAnalysis = analysisResult;
      } else {
        // Try to find analysis data in the object
        const keys = Object.keys(analysisResult);
        console.log('Available keys in analysisResult:', keys);
        
        // Look for common analysis field names
        const possibleAnalysisFields = ['analysis', 'data', 'result', 'nutrition', 'nutritionalInfo', 'combinedAnalysis', 'multiItemAnalysis'];
        for (const field of possibleAnalysisFields) {
          if (analysisResult[field]) {
            console.log(`Found analysis data in field: ${field}`);
            parsedAnalysis = typeof analysisResult[field] === 'string' 
              ? JSON.parse(analysisResult[field]) 
              : analysisResult[field];
            break;
          }
        }
        
        if (!parsedAnalysis) {
          // If we still don't have parsed analysis, use the whole object
          parsedAnalysis = analysisResult;
        }
      }
    }
  } catch (e) {
    console.error('Error parsing analysis:', e);
    error = 'Failed to parse analysis result.';
  }

  // Check if this is a "no food detected" error
  if (parsedAnalysis) {
    const errorMessage = parsedAnalysis.error || parsedAnalysis.analysis || '';
    const dishName = parsedAnalysis.dishName || '';
    const category = parsedAnalysis.category || '';
    
    isNoFoodError = (
      errorMessage.toLowerCase().includes('does not contain food') ||
      errorMessage.toLowerCase().includes('no food items') ||
      errorMessage.toLowerCase().includes('not contain food items') ||
      dishName === 'None' ||
      category === 'Error' ||
      (parsedAnalysis.nutritionalInfo && 
       Object.values(parsedAnalysis.nutritionalInfo).every(val => val === 'Unknown'))
    );
  }

  if (!parsedAnalysis && !error) {
    console.log('No parsed analysis found. AnalysisResult:', analysisResult);
    error = 'No analysis data available.';
  }

  console.log('Parsed analysis:', parsedAnalysis);
  console.log('Error:', error);
  console.log('Is no food error:', isNoFoodError);
  console.log('Images count in ImageAnalysisScreen:', images?.length || 0);

  // Show modal for no food detected
  useEffect(() => {
    if (isNoFoodError) {
      setShowNoFoodModal(true);
    }
  }, [isNoFoodError]);

  // Fallback UI for loading or error
  if (!analysisResult) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color={'#2A9D8F'} />
        <Text style={{ marginTop: 16, color: COLORS.textSecondary }}>Loading analysis...</Text>
      </View>
    );
  }
  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <Text style={{ color: COLORS.danger, fontWeight: 'bold', fontSize: 18 }}>{error}</Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginTop: 8, textAlign: 'center', paddingHorizontal: 20 }}>
          Raw data: {JSON.stringify(analysisResult, null, 2)}
        </Text>
        <TouchableOpacity onPress={onBack} style={{ marginTop: 24, padding: 12, backgroundColor: COLORS.primary, borderRadius: 8 }}>
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Extract fields from parsedAnalysis
  let dishName = parsedAnalysis?.dishName || 'Unknown Dish';
  let category = (parsedAnalysis?.category as HealthCategory) || 'Unknown';
  let confidence = parsedAnalysis?.confidence || 0;
  let nutritionalInfo = parsedAnalysis?.nutritionalInfo || {};
  let itemsIdentified = parsedAnalysis?.detailedBreakdown?.itemsIdentified || '';
  let nutritionalProfile = parsedAnalysis?.detailedBreakdown?.nutritionalProfile || '';
  let caloricContent = parsedAnalysis?.detailedBreakdown?.caloricContent || '';
  let macronutrients = parsedAnalysis?.detailedBreakdown?.macronutrients || '';
  let processingLevel = parsedAnalysis?.detailedBreakdown?.processingLevel || '';
  let healthImplications = parsedAnalysis?.detailedBreakdown?.healthImplications || '';

  // Special handling for multi-image unified meal data
  if (parsedAnalysis?.unifiedMeal) {
    console.log('Found unifiedMeal, extracting from that structure');
    const unifiedMeal = parsedAnalysis.unifiedMeal;
    dishName = unifiedMeal.dishName || dishName;
    category = (unifiedMeal.category as HealthCategory) || category;
    confidence = unifiedMeal.confidence || confidence;
    nutritionalInfo = unifiedMeal.nutritionalInfo || nutritionalInfo;
    itemsIdentified = unifiedMeal.detailedBreakdown?.itemsIdentified || itemsIdentified;
    nutritionalProfile = unifiedMeal.detailedBreakdown?.nutritionalProfile || nutritionalProfile;
    caloricContent = unifiedMeal.detailedBreakdown?.caloricContent || caloricContent;
    macronutrients = unifiedMeal.detailedBreakdown?.macronutrients || macronutrients;
    processingLevel = unifiedMeal.detailedBreakdown?.processingLevel || processingLevel;
    healthImplications = unifiedMeal.detailedBreakdown?.healthImplications || healthImplications;
  }

  // Initialize edited dish name
  useEffect(() => {
    setEditedDishName(dishName);
  }, [dishName]);



  const fiber = nutritionalInfo.fiber_g;
  const sugar = nutritionalInfo.sugar_g;
  const proteins = nutritionalInfo.proteins_g;
  const carbs = nutritionalInfo.carbohydrates_g;
  const fats = nutritionalInfo.fats_g;
  const calories = nutritionalInfo.calories_kcal;

  // Debug: Log the extracted fields
  console.log('Extracted fields:', {
    dishName,
    category,
    confidence,
    hasNutritionalInfo: !!nutritionalInfo,
    itemsIdentified: itemsIdentified ? 'yes' : 'no',
    nutritionalProfile: nutritionalProfile ? 'yes' : 'no',
    caloricContent: caloricContent ? 'yes' : 'no',
    macronutrients: macronutrients ? 'yes' : 'no',
    processingLevel: processingLevel ? 'yes' : 'no',
    healthImplications: healthImplications ? 'yes' : 'no',
    calories,
    proteins,
    carbs,
    fats,
    fiber,
    sugar
  });
  // Medication alerts: if string, show as markdown; if array, show as list

  let medicationAlertMarkdown: string | null = null;
  try {
    // Debug: Log the analysisResult structure
    console.log('🔍 ImageAnalysisScreen - analysisResult keys:', Object.keys(analysisResult || {}));
    console.log('🔍 ImageAnalysisScreen - analysisResult.medication_alert:', analysisResult?.medication_alert);
    console.log('🔍 ImageAnalysisScreen - analysisResult.medicationAlert:', analysisResult?.medicationAlert);
    
    // Check if this is a multi-item analysis (has items array or synthesis)
    const isMultiItem = analysisResult?.analysis?.items || analysisResult?.synthesis || analysisResult?.analysis?.synthesis;
    
    // Check if this is a unified meal (has unifiedMeal structure)
    const isUnifiedMeal = analysisResult?.analysis?.unifiedMeal || parsedAnalysis?.unifiedMeal;
    
    if (isUnifiedMeal) {
      // Unified meal: check unifiedMeal structure
      console.log('🔍 ImageAnalysisScreen - Unified meal analysis structure');
      const unifiedMeal = analysisResult?.analysis?.unifiedMeal || parsedAnalysis?.unifiedMeal;
      const medAlert = unifiedMeal?.medicationAlert ?? unifiedMeal?.medication_alert ?? analysisResult?.medication_alert;
      console.log('🔍 ImageAnalysisScreen - Unified meal medAlert:', medAlert);
      if (medAlert && typeof medAlert === 'string' && medAlert.trim()) {
        medicationAlertMarkdown = medAlert;
      }
    } else if (isMultiItem) {
      // Multi-item: use nested
      console.log('🔍 ImageAnalysisScreen - Multi-item analysis structure');
      const medAlert = analysisResult.analysis?.medicationAlert ?? analysisResult.analysis?.medication_alert;
      console.log('🔍 ImageAnalysisScreen - Multi-item medAlert:', medAlert);
      if (medAlert && typeof medAlert === 'string' && medAlert.trim()) {
        medicationAlertMarkdown = medAlert;
      }
    } else {
      // Single image: use top-level
      console.log('🔍 ImageAnalysisScreen - Single image analysis structure');
      const medAlert = analysisResult?.medicationAlert ?? analysisResult?.medication_alert;
      console.log('🔍 ImageAnalysisScreen - Single image medAlert:', medAlert);
      if (medAlert && typeof medAlert === 'string' && medAlert.trim()) {
        medicationAlertMarkdown = medAlert;
      }
    }
    
    console.log('🔍 ImageAnalysisScreen - Final medicationAlertMarkdown:', medicationAlertMarkdown);
  } catch (e) {
    console.error('🔍 ImageAnalysisScreen - Error parsing medication alert:', e);
    error = 'Failed to parse analysis result.';
  }

  const percent = Math.round(confidence);
  const radius = 38;
  const stroke = 8;
  const circumference = 2 * Math.PI * radius;
  const gap = circumference * 0.10;

  // Get confidence ring color based on health category
  const getConfidenceRingColor = (): string => {
    switch (category?.toLowerCase()) {
      case 'clearly healthy':
        return COLORS.healthy; // #1DB954
      case 'clearly unhealthy':
        return COLORS.danger; // #FF5A5F
      case 'borderline':
        return '#FFD600'; // Yellow
      case 'mixed':
        return '#FFA500'; // Orange
      case 'unknown':
      default:
        return COLORS.primary; // #FF5A1F (current orange)
    }
  };

  const confidenceRingColor = getConfidenceRingColor();

  return (
    <View style={{ flex: 1 }}>
      {/* Loading Overlay */}
      {isLoading && (
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
        }}>
          <View style={{
            backgroundColor: '#fff',
            borderRadius: 16,
            padding: 24,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOpacity: 0.25,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 10 },
            elevation: 10,
          }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={{
              marginTop: 16,
              fontSize: 16,
              fontWeight: '600',
              color: COLORS.text,
              textAlign: 'center',
            }}>
              Updating analysis...
            </Text>
            <Text style={{
              marginTop: 8,
              fontSize: 14,
              color: COLORS.textSecondary,
              textAlign: 'center',
            }}>
              Please wait while we re-analyze with the new dish name
            </Text>
          </View>
        </View>
      )}
      
      {/* No Food Detected Modal */}
      <Modal
        visible={showNoFoodModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowNoFoodModal(false)}
        statusBarTranslucent={true}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.6)',
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: 20,
        }}>
          <View style={{
            backgroundColor: '#fff',
            borderRadius: 24,
            padding: 32,
            alignItems: 'center',
            maxWidth: 320,
            width: '100%',
            shadowColor: '#000',
            shadowOpacity: 0.25,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 10 },
            elevation: 10,
          }}>
            {/* Icon */}
            <View style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: '#FFF5F5',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
            }}>
              <AlertCircle size={40} color={COLORS.danger} />
            </View>
            
            {/* Title */}
            <Text style={{
              fontSize: 24,
              fontWeight: 'bold',
              color: COLORS.text,
              textAlign: 'center',
              marginBottom: 12,
            }}>
              No Food Detected
            </Text>
            
            {/* Message */}
            <Text style={{
              fontSize: 16,
              color: COLORS.textSecondary,
              textAlign: 'center',
              lineHeight: 24,
              marginBottom: 32,
            }}>
              {isFromLog 
                ? "This analysis couldn't identify any food items in the image. The photo may have been unclear or didn't contain recognizable food."
                : "We couldn't identify any food items in your image. Please upload a clear photo of your meal for nutritional analysis."
              }
            </Text>
            
            {/* Tips */}
            <View style={{
              backgroundColor: '#F8F9FA',
              borderRadius: 16,
              padding: 20,
              marginBottom: 32,
              width: '100%',
            }}>
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: COLORS.text,
                marginBottom: 12,
              }}>
                📸 Tips for better results:
              </Text>
              <Text style={{
                fontSize: 14,
                color: COLORS.textSecondary,
                lineHeight: 20,
              }}>
                • Ensure good lighting{'\n'}
                • Focus on the food items{'\n'}
                • Avoid blurry or dark images{'\n'}
                • Include the entire meal in frame
              </Text>
            </View>
            
            {/* Buttons */}
            {isFromLog ? (
              // Single button for Log context
              <TouchableOpacity
                onPress={() => {
                  console.log('🔄 ImageAnalysisScreen - Go Back button pressed from Log');
                  // Close modal first for smooth transition
                  setShowNoFoodModal(false);
                  
                  // Add a small delay for smooth modal fade out, then navigate back
                  setTimeout(() => {
                    if (onBack) {
                      onBack();
                    }
                  }, 200); // 200ms delay for smooth modal fade out
                }}
                style={{
                  backgroundColor: COLORS.primary,
                  borderRadius: 12,
                  paddingVertical: 16,
                  alignItems: 'center',
                  width: '100%',
                }}
                activeOpacity={0.8}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: '#fff',
                }}>
                  Go Back
                </Text>
              </TouchableOpacity>
            ) : (
              // Two buttons for camera context
              <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
                <TouchableOpacity
                  onPress={() => {
                    console.log('🔄 ImageAnalysisScreen - OK button pressed');
                    setShowNoFoodModal(false);
                    if (onCloseModal) {
                      console.log('🔄 ImageAnalysisScreen - OK button: Calling onCloseModal');
                      onCloseModal();
                    } else {
                      console.log('🔄 ImageAnalysisScreen - OK button: No onCloseModal function available');
                    }
                  }}
                  style={{
                    flex: 1,
                    backgroundColor: '#F8F9FA',
                    borderRadius: 12,
                    paddingVertical: 16,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: COLORS.textSecondary,
                  }}>
                    OK
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  onPress={() => {
                    console.log('🔄 ImageAnalysisScreen - Try Again button pressed');
                    setShowNoFoodModal(false);
                    if (onBack) {
                      console.log('🔄 ImageAnalysisScreen - Try Again: Calling onBack to reset state');
                      onBack();
                      console.log('🔄 ImageAnalysisScreen - Try Again: onBack called successfully');
                    } else {
                      console.log('🔄 ImageAnalysisScreen - Try Again: No onBack function available');
                    }
                  }}
                  style={{
                    flex: 1,
                    backgroundColor: '#2A9D8F',
                    borderRadius: 12,
                    paddingVertical: 16,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: '#fff',
                  }}>
                    Try Again
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Image Preview Modal */}
      {showImagePreview && (
        <>
          <Pressable
            onPress={() => setShowImagePreview(false)}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.8)',
              zIndex: 200,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image
              source={{ uri: imageUri }}
              style={{ width: '90%', height: '60%', borderRadius: 18, resizeMode: 'contain' }}
            />
            <Pressable onPress={() => setShowImagePreview(false)} style={{ position: 'absolute', top: 40, right: 30, padding: 10 }}>
              <Text style={{ color: '#fff', fontSize: 22, fontWeight: 'bold' }}>✕</Text>
            </Pressable>
          </Pressable>
        </>
      )}

      {/* Ingredients Modal */}
      <IngredientsModal
        visible={showIngredientsModal}
        onClose={() => setShowIngredientsModal(false)}
        itemsIdentified={itemsIdentified}
        imageUri={imageUri}
        dishName={dishName}
        analysisResult={analysisResult}
        onIngredientsUpdate={onIngredientsUpdate || (() => {})}
      />
      {/* Score Info Modal */}
      {showScoreInfo && (
        <>
          <Pressable
            onPress={() => setShowScoreInfo(false)}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.01)',
              zIndex: 99,
            }}
          />
          <View style={{
            position: 'absolute',
            top: Array.isArray(images) && images.length > 1 ? screenHeight * 0.15 : screenHeight * 0.16, // Responsive positioning
            right: screenWidth * 0.05, // Responsive right margin
            width: screenWidth * 0.85, // Responsive width (85% of screen width)
            maxWidth: 350, // Maximum width for larger screens
            backgroundColor: '#fff',
            borderRadius: 18,
            borderWidth: 2,
            borderColor: COLORS.primary,
            padding: 18, 
            shadowColor: '#000',
            shadowOpacity: 0.12,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 8,
            zIndex: 100,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <View style={{
                width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.primary,
                alignItems: 'center', justifyContent: 'center', marginRight: 10
              }}>
                <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 20 }}>?</Text>
              </View>
              <View>
                <Text style={{ fontWeight: 'bold', fontSize: 16 }}>Understanding Your Score</Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>How we calculate confidence</Text>
              </View>
            </View>
            <Text style={{ color: COLORS.text, fontSize: 15, marginBottom: 8 }}>
              This score represents our confidence in the accuracy of the nutritional analysis. Higher scores indicate more reliable results.
            </Text>
            <Pressable onPress={() => setShowScoreInfo(false)} style={{ alignSelf: 'flex-end', marginTop: 4 }}>
              <Text style={{ color: COLORS.primary, fontWeight: 'bold', fontSize: 15 }}>Close</Text>
            </Pressable>
          </View>
        </>
      )}
      

      

      
      {/* Only show the regular analysis UI if it's not a no food error */}
      {!isNoFoodError && (
        <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ paddingBottom: 32 }}>
          {/* Top Images (Summary: show all, Item: show one) */}
          {Array.isArray(images) && images.length > 1 ? (
            (() => {
              const imageCount = images.length;
              const margin = 10;
              const totalMargin = margin * (imageCount + 1);
              const imageWidth = (screenWidth - totalMargin) / imageCount;
              // Increase height for 5 images specifically
              const imgHeight = imageCount === 5 ? imageWidth * 1.2 : imageWidth * 0.75;
              return (
                <View style={{ position: 'relative', marginBottom: 8 }}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ width: '100%' }} contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
                    {images.map((img, idx) => (
                      <Pressable key={idx} onPress={() => setShowImagePreview(true)}>
                        <Image
                          source={{ uri: img }}
                          style={{ width: imageWidth, height: imgHeight, borderRadius: 14, marginLeft: margin, backgroundColor: '#eee' }}
                          resizeMode="cover"
                        />
                      </Pressable>
                    ))}
                  </ScrollView>
                  {/* Overlay Back Button on top left of images */}
                  <TouchableOpacity onPress={onBack} style={[styles.backButton, { position: 'absolute', top: 18, left: 16, zIndex: 10 }]}> 
                    <Ionicons name="arrow-back" size={28} color="#222" />
                  </TouchableOpacity>
                </View>
              );
            })()
          ) : (
            <View style={{ position: 'relative' }}>
              <Pressable onPress={() => setShowImagePreview(true)}>
                <Image
                  source={{ uri: imageUri }}
                  style={{
                    width: '100%',
                    height: imageHeight,
                    resizeMode: 'cover',
                  }}
                />
              </Pressable>
              {/* Overlay Back Button on top left of image */}
              <TouchableOpacity onPress={onBack} style={[styles.backButton, { position: 'absolute', top: 18, left: 16, zIndex: 10 }]}> 
                <Ionicons name="arrow-back" size={28} color="#222" />
              </TouchableOpacity>
            </View>
          )}
          {/* Card Content */}
          <View style={{
            backgroundColor: COLORS.card,
            borderTopLeftRadius: 40,
            borderTopRightRadius: 40,
            marginTop: Array.isArray(images) && images.length > 1 ? 10 : -40, // Position below images for summary, overlap for single
            padding: 20,
            shadowColor: '#000',
            shadowOpacity: 0.08,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}>
            <View style={{ flexDirection: 'row' }}>
              {/* Left: Meal Info */}
              <View style={{ flex: 1, paddingRight: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                  {isEditingDishName ? (
                    <View style={{ flex: 1 }}>
                      <TextInput
                        value={editedDishName}
                        onChangeText={handleDishNameChange}
                        style={{
                          fontSize: 22,
                          fontWeight: 'bold',
                          color: dishNameError ? COLORS.danger : COLORS.text,
                          flex: 1,
                          backgroundColor: 'transparent',
                          padding: 0,
                          margin: 0,
                          borderWidth: 0,
                        }}
                        autoFocus={true}
                        placeholder="Enter dish name..."
                        placeholderTextColor={COLORS.textSecondary}
                        onBlur={() => {
                          if (!dishNameError) {
                            setIsEditingDishName(false);
                            if (onEdit) {
                              onEdit(editedDishName);
                            }
                          }
                        }}
                        onSubmitEditing={() => {
                          if (!dishNameError) {
                            setIsEditingDishName(false);
                            if (onEdit) {
                              onEdit(editedDishName);
                            }
                          }
                        }}
                      />
                      {dishNameError && (
                        <Text style={{
                          fontSize: 12,
                          color: COLORS.danger,
                          marginTop: 4,
                          fontStyle: 'italic',
                        }}>
                          {dishNameError}
                        </Text>
                      )}
                      {showLimitMessage && (
                        <Text style={{
                          fontSize: 12,
                          color: COLORS.danger,
                          marginTop: 4,
                          fontStyle: 'italic',
                        }}>
                          Max limit reached
                        </Text>
                      )}
                    </View>
                  ) : (
                    <Text style={{
                      fontSize: 22,
                      fontWeight: 'bold',
                      color: COLORS.text,
                      flex: 1,
                    }}>{editedDishName}</Text>
                  )}
                  {onEdit && !isEditingDishName && (
                    <TouchableOpacity 
                      onPress={() => {
                        setIsEditingDishName(true);
                        setEditedDishName(dishName);
                        setDishNameError(null); // Clear any existing errors
                      }}
                      style={{
                        padding: 6,
                        marginLeft: 8,
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="create-outline" size={18} color={COLORS.primary} />
                    </TouchableOpacity>
                  )}
                  {isEditingDishName && (
                    <View style={{ flexDirection: 'row', marginLeft: 8 }}>
                      <TouchableOpacity 
                        onPress={() => {
                          if (!dishNameError) {
                            setIsEditingDishName(false);
                            if (onEdit) {
                              onEdit(editedDishName);
                            }
                          }
                        }}
                        style={{
                          padding: 6,
                          marginRight: 4,
                          opacity: dishNameError ? 0.5 : 1,
                        }}
                        activeOpacity={0.7}
                        disabled={!!dishNameError}
                      >
                        <Ionicons name="checkmark" size={18} color={dishNameError ? COLORS.textSecondary : COLORS.healthy} />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        onPress={() => {
                          setIsEditingDishName(false);
                          setEditedDishName(dishName); // Reset to original
                          setDishNameError(null); // Clear error
                        }}
                        style={{
                          padding: 6,
                        }}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="close" size={18} color={COLORS.danger} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
                <HealthCategoryBadge
                  category={category}
                  expanded={categoryExpanded}
                  onPress={() => setCategoryExpanded((prev) => !prev)}
                />
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <Flame size={18} color={'#FF9500'} style={{ marginRight: 6 }} />
                  <Text style={{
                    color: '#FF3B1F',
                    fontWeight: 'bold',
                    fontSize: 18,
                    textShadowColor: '#FF3B1F',
                    textShadowOffset: { width: 0, height: 0 },
                    textShadowRadius: 1,
                  }}>
                    {getFirstNumber(calories)} calories
                  </Text>
                </View>
              </View>
              {/* Right: Score */}
              <View style={{ alignItems: 'center', justifyContent: 'center', width: 100 }}>
                <Pressable onPress={() => setShowScoreInfo(true)} style={{ position: 'relative', width: 88, height: 88 }}>
                  <Svg width={88} height={88}>
                    {/* Background circle (solid, with gap) */}
                    <Circle
                      cx={44}
                      cy={44}
                      r={radius}
                      stroke="#fff"
                      strokeWidth={stroke}
                      fill="none"
                      strokeDasharray={circumference}
                      strokeDashoffset={0}
                      rotation="-90"
                      origin="44,44"
                    />
                    {/* Progress circle (dynamic color based on category, with gap) */}
                    <Circle
                      cx={44}
                      cy={44}
                      r={radius}
                      stroke={confidenceRingColor}
                      strokeWidth={stroke}
                      fill="none"
                      strokeDasharray={
                        percent === 100
                          ? circumference
                          : `${(circumference - gap) * (percent / 100)} ${(circumference - gap) * (1 - percent / 100) + gap}`
                      }
                      strokeDashoffset={percent === 100 ? 0 : gap / 2}
                      strokeLinecap="round"
                      rotation="-90"
                      origin="44,44"
                    />
                  </Svg>
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      color: confidenceRingColor,
                      textShadowColor: confidenceRingColor,
                      textShadowOffset: { width: 0.5, height: 0.5 },
                      textShadowRadius: 1,
                    }}>
                      {percent}
                      <Text style={{
                        fontSize: 14,
                        fontWeight: 'bold',
                        color: confidenceRingColor,
                        textShadowColor: confidenceRingColor,
                        textShadowOffset: { width: 0.5, height: 0.5 },
                        textShadowRadius: 1,
                      }}>%</Text>
                    </Text>
                  </View>
                </Pressable>
                <Text
                  style={{ fontSize: 15, color: COLORS.primary, textAlign: 'center', marginTop: 4, textDecorationLine: 'underline' }}
                  onPress={() => setShowScoreInfo(true)}
                >
                  Tap for info
                </Text>
              </View>
            </View>
          </View>

          {/* Toggle */}
          <View style={{ flexDirection: 'row', marginTop: 24, marginHorizontal: 16, backgroundColor: '#f5f5f7', borderRadius: 30, padding: 4, height: 44 }}>
            <Pressable
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 22, height: 36, backgroundColor: selectedTab === 'Nutrition' ? '#fff' : 'transparent' }}
              onPress={() => setSelectedTab('Nutrition')}
            >
              <Text style={{ fontSize: 16, color: selectedTab === 'Nutrition' ? COLORS.primary : COLORS.textSecondary, fontWeight: selectedTab === 'Nutrition' ? '600' : '500' }}>Nutrition</Text>
            </Pressable>
            <Pressable
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 22, height: 36, backgroundColor: selectedTab === 'Insights' ? '#fff' : 'transparent' }}
              onPress={() => setSelectedTab('Insights')}
            >
              <Text style={{ fontSize: 16, color: selectedTab === 'Insights' ? COLORS.primary : COLORS.textSecondary, fontWeight: selectedTab === 'Insights' ? '600' : '500' }}>Insights</Text>
            </Pressable>
          </View>

          {/* Content Container */}
          <View style={{ marginTop: 18, marginHorizontal: 12, backgroundColor: '#fff', borderRadius: 20, padding: 16, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 }}>
            {selectedTab === 'Nutrition' ? (
              <>
                <Text style={{
                  fontWeight: 'bold',
                  fontSize: 18,
                  marginBottom: 14,
                  color: COLORS.text,
                  textShadowColor: COLORS.text,
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 1,
                }}>Macronutrients</Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18, backgroundColor: '#fafbfc', borderRadius: 20, padding: 16, gap: 8, paddingLeft: 2, paddingRight: 2 }}>
                  {/* Protein */}
                  <View style={{ alignItems: 'center', width: 64 }}>
                    <View style={{ backgroundColor: '#ecebff', borderRadius: 24, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                      <Egg size={22} color={COLORS.primary} />
                    </View>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: 2 }}>Protein</Text>
                    <Text style={{
                      fontWeight: 'bold',
                      fontSize: 16,
                      textShadowColor: COLORS.text,
                      textShadowOffset: { width: 0, height: 0 },
                      textShadowRadius: 1,
                    }}>{getFirstNumber(proteins)}g</Text>
                  </View>
                  {/* Carbs */}
                  <View style={{ alignItems: 'center', width: 64 }}>
                    <View style={{ backgroundColor: '#ffeaea', borderRadius: 24, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                      <Wheat size={22} color={COLORS.danger} />
                    </View>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: 2 }}>Carbs</Text>
                    <Text style={{
                      fontWeight: 'bold',
                      fontSize: 16,
                      textShadowColor: COLORS.text,
                      textShadowOffset: { width: 0, height: 0 },
                      textShadowRadius: 1,
                    }}>{getFirstNumber(carbs)}g</Text>
                  </View>
                  {/* Fats */}
                  <View style={{ alignItems: 'center', width: 64 }}>
                    <View style={{ backgroundColor: '#fff6e6', borderRadius: 24, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                      <Droplet size={22} color="#FF9500" />
                    </View>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: 2 }}>Fats</Text>
                    <Text style={{
                      fontWeight: 'bold',
                      fontSize: 16,
                      textShadowColor: COLORS.text,
                      textShadowOffset: { width: 0, height: 0 },
                      textShadowRadius: 1,
                    }}>{getFirstNumber(fats)}g</Text>
                  </View>
                  {/* Fiber */}
                  <View style={{ alignItems: 'center', width: 64 }}>
                    <View style={{ backgroundColor: '#e6ffe6', borderRadius: 24, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                      <Sprout size={22} color="#4CD964" />
                    </View>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: 2 }}>Fiber</Text>
                    <Text style={{
                      fontWeight: 'bold',
                      fontSize: 16,
                      textShadowColor: COLORS.text,
                      textShadowOffset: { width: 0, height: 0 },
                      textShadowRadius: 1,
                    }}>{getFirstNumber(fiber)}g</Text>
                  </View>
                  {/* Sugar */}
                  <View style={{ alignItems: 'center', width: 64 }}>
                    <View style={{ backgroundColor: '#fff0f0', borderRadius: 24, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                      <Zap size={22} color="#FF6B6B" />
                    </View>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: 2 }}>Sugar</Text>
                    <Text style={{
                      fontWeight: 'bold',
                      fontSize: 16,
                      textShadowColor: COLORS.text,
                      textShadowOffset: { width: 0, height: 0 },
                      textShadowRadius: 1,
                    }}>{getFirstNumber(sugar)}g</Text>
                  </View>
                </View>
                {/* Items Identified */}
                <Text style={{
                  fontWeight: 'bold',
                  fontSize: 18,
                  marginBottom: 14,
                  color: COLORS.text,
                  textShadowColor: COLORS.text,
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 1,
                }}>Items Identified</Text>
                <View style={{ backgroundColor: '#fafbfc', borderRadius: 20, padding: 16, marginBottom: 18 }}>
                  <TouchableOpacity onPress={openIngredientsModal} activeOpacity={0.7}>
                    <Markdown style={{ body: { fontSize: 16 } }}>{itemsIdentified}</Markdown>
                    <View style={{ 
                      flexDirection: 'row', 
                      alignItems: 'center', 
                      marginTop: 8,
                      paddingTop: 8,
                      borderTopWidth: 1,
                      borderTopColor: '#eee'
                    }}>
                      <Ionicons name="list-outline" size={16} color={COLORS.primary} />
                      <Text style={{ 
                        color: COLORS.primary, 
                        fontSize: 14, 
                        marginLeft: 4,
                        fontStyle: 'italic'
                      }}>
                        Tap to customize ingredients
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
                {/* Nutritional Profile */}
                <Text style={{
                  fontWeight: 'bold',
                  fontSize: 16,
                  marginBottom: 12,
                  color: COLORS.text,
                  textShadowColor: COLORS.text,
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 1,
                }}>Nutritional Profile</Text>
                <View style={{ backgroundColor: '#fafbfc', borderRadius: 20, padding: 16, marginBottom: 18 }}>
                  <Markdown style={{ body: { fontSize: 16 } }}>{nutritionalProfile}</Markdown>
                </View>
                {/* Caloric Content */}
                <Text style={{
                  fontWeight: 'bold',
                  fontSize: 16,
                  marginBottom: 12,
                  color: COLORS.text,
                  textShadowColor: COLORS.text,
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 1,
                }}>Caloric Content</Text>
                <View style={{ backgroundColor: '#fafbfc', borderRadius: 20, padding: 16, marginBottom: 32 }}>
                  <Markdown style={{ body: { fontSize: 16 } }}>{caloricContent}</Markdown>
                </View>
              </>
            ) : (
              <>
                {/* Medication Warnings */}
                <Text style={{
                  fontWeight: 'bold',
                  fontSize: 16,
                  marginBottom: 12,
                  color: COLORS.text,
                  textShadowColor: COLORS.text,
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 1,
                }}>Medication Warnings</Text>
                {medicationAlertMarkdown && typeof medicationAlertMarkdown === 'string' && medicationAlertMarkdown.trim() ? (
                  <View style={{ backgroundColor: '#FFF8E7', borderWidth: 1, borderColor: '#FFE9B0', borderRadius: 10, padding: 16, marginBottom: 8 }}>
                    <Markdown>{medicationAlertMarkdown.trim()}</Markdown>
                  </View>
                ) : (
                  <View style={{ backgroundColor: '#F8F9FA', borderRadius: 16, padding: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E9ECEF', borderStyle: 'dashed', marginBottom: 16 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#E9ECEF', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                      <Check size={24} color="#6C757D" />
                    </View>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 8, textAlign: 'center' }}>
                      No Medication Interactions
                    </Text>
                    <Text style={{ fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 }}>
                      This meal appears to be safe with your current medications. No potential interactions were detected.
                    </Text>
                  </View>
                )}
                {/* Macronutrients Details */}
                <Text style={{
                  fontWeight: 'bold',
                  fontSize: 16,
                  marginBottom: 12,
                  color: COLORS.text,
                  textShadowColor: COLORS.text,
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 1,
                }}>Macronutrients Details</Text>
                <View style={{ backgroundColor: '#fafbfc', borderRadius: 20, padding: 16, marginBottom: 18 }}>
                  <Markdown style={{ body: { fontSize: 16 } }}>{macronutrients}</Markdown>
                </View>
                {/* Processing Level */}
                <Text style={{
                  fontWeight: 'bold',
                  fontSize: 16,
                  marginBottom: 12,
                  color: COLORS.text,
                  textShadowColor: COLORS.text,
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 1,
                }}>Processing Level</Text>
                <View style={{ backgroundColor: '#fafbfc', borderRadius: 20, padding: 16, marginBottom: 18 }}>
                  <Markdown style={{ body: { fontSize: 16 } }}>{processingLevel}</Markdown>
                </View>
                {/* Health Implications */}
                <Text style={{
                  fontWeight: 'bold',
                  fontSize: 16,
                  marginBottom: 12,
                  color: COLORS.text,
                  textShadowColor: COLORS.text,
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 1,
                }}>Health Implications</Text>
                <View style={{ backgroundColor: '#fafbfc', borderRadius: 20, padding: 16, marginBottom: 40 }}>
                  <Markdown style={{ body: { fontSize: 16 } }}>{healthImplications}</Markdown>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    padding: 10,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    zIndex: 10,
  },
});

export default ImageAnalysisScreen; 