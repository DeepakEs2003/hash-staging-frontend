import React from 'react';
import { Image, StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import Container from '@/components/Container';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { LogStackParamList } from '@/app/(tabs)/LogStack';
import { MaterialIcons } from '@expo/vector-icons';

interface MealHistoryData {
  id: string;
  type: string;
  user_id: string;
  analysis: any;
  images: string[];
  created_at: string;
  medication_alert?: string;
  family_member?: string;
}

interface MealHistoryCardProps {
  meal: MealHistoryData;
  onPress?: () => void;
  onDelete?: (mealId: string) => void;
  style?: any;
}

type LogNavigationProp = StackNavigationProp<LogStackParamList>;

const MealHistoryCard: React.FC<MealHistoryCardProps> = ({ meal, onPress, onDelete, style }) => {
  const navigation = useNavigation<LogNavigationProp>();

  // Extract food name from analysis
  const getFoodName = () => {
    // For meal-stitch type, try to get dish name from unifiedMeal structure
    if (meal.type === 'meal-stitch' || meal.type === 'meal_stitch') {
      // Check for unifiedMeal structure
      if (meal.analysis?.unifiedMeal?.dishName) {
        return meal.analysis.unifiedMeal.dishName;
      }
      if (meal.analysis?.analysis?.unifiedMeal?.dishName) {
        return meal.analysis.analysis.unifiedMeal.dishName;
      }
    }
    
    // First try to get dishName from analysis
    if (meal.analysis?.dishName) return meal.analysis.dishName;
    
    // Try food_name field
    if (meal.analysis?.food_name) return meal.analysis.food_name;
    
    // Try name field
    if (meal.analysis?.name) return meal.analysis.name;
    
    // Try description field
    if (meal.analysis?.description) return meal.analysis.description;
    
    // If analysis is a string, try to parse it
    if (typeof meal.analysis === 'string') {
      try {
        const parsed = JSON.parse(meal.analysis);
        if (parsed.unifiedMeal?.dishName) return parsed.unifiedMeal.dishName;
        if (parsed.dishName) return parsed.dishName;
        if (parsed.food_name) return parsed.food_name;
        if (parsed.name) return parsed.name;
        if (parsed.description) return parsed.description;
      } catch (e) {
        // If parsing fails, return the string as is
        return meal.analysis;
      }
    }
    
    // If analysis has an 'analysis' property, check inside it
    if (meal.analysis?.analysis) {
      const innerAnalysis = meal.analysis.analysis;
      if (innerAnalysis.unifiedMeal?.dishName) return innerAnalysis.unifiedMeal.dishName;
      if (innerAnalysis.dishName) return innerAnalysis.dishName;
      if (innerAnalysis.food_name) return innerAnalysis.food_name;
      if (innerAnalysis.name) return innerAnalysis.name;
      if (innerAnalysis.description) return innerAnalysis.description;
    }
    
    // Fallback to meal type if no dish name found
    return meal.type || 'Meal';
  };

  // Extract category from analysis
  const getCategory = () => {
    if (meal.analysis?.category) return meal.analysis.category;
    if (meal.analysis?.dishName) return meal.analysis.dishName;
    if (meal.analysis?.type) return meal.analysis.type;
    return meal.type || 'Meal';
  };

  // Format time
  const getTime = () => {
    const date = new Date(meal.created_at);
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  // Get image source
  const getImageSource = () => {
    if (meal.images && meal.images.length > 0) {
      return { uri: meal.images[0] };
    }
    // Return a placeholder image or default
    return require('@/assets/images/icon.png');
  };

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }

    // Debug: Log the meal data structure
    console.log('Meal data:', {
      type: meal.type,
      analysis: meal.analysis,
      analysisType: typeof meal.analysis,
      images: meal.images,
      id: meal.id
    });

    // Navigate to appropriate detail screen based on meal type
    if (meal.type === 'comparison' || meal.type === 'beforeafter') {
      // Debug: Log the meal data for comparison
      console.log('🔍 Comparison meal data:', {
        type: meal.type,
        analysis: meal.analysis,
        images: meal.images,
        imagesLength: meal.images?.length,
        medication_alert: meal.medication_alert
      });
      
      // Navigate to comparison result screen
      navigation.navigate('ComparisonResult', {
        result: {
          analysis: meal.analysis?.analysis || meal.analysis,
          medicationAlert: meal.analysis?.medicationAlert || meal.analysis?.medication_alert || meal.medication_alert,
          success: true,
        },
        images: meal.images
      });
    } else if (meal.images && meal.images.length > 1) {
      // For multi-image meals, navigate to MultiItemAnalysisScreen
      console.log('Navigating to MultiItemAnalysisScreen for multi-image meal');
      
      // Extract individual items from the analysis
      let items: any[] = [];
      let analysisResult = meal.analysis;
      
      if (meal.analysis && typeof meal.analysis === 'object') {
        // Look for items array or individual item data
        if (meal.analysis.items && Array.isArray(meal.analysis.items)) {
          items = meal.analysis.items;
        } else if (meal.analysis.analysis && Array.isArray(meal.analysis.analysis)) {
          items = meal.analysis.analysis;
        } else {
          // Create individual items from the analysis
          items = [meal.analysis];
        }
      }
      
      navigation.navigate('MultiItemAnalysis', {
        items: items,
        images: meal.images,
        analysisResult: meal.analysis,
      });
    } else {
      // For single image meals, navigate to ImageAnalysisScreen
      // For regular analysis meals, we need to structure the data properly
      // The ImageAnalysisScreen expects analysisResult.analysis to contain the parsed JSON
      let analysisResult = meal.analysis;
      
      // If the analysis is already a string (JSON), parse it
      if (typeof meal.analysis === 'string') {
        try {
          analysisResult = { analysis: JSON.parse(meal.analysis) };
        } catch (e) {
          console.error('Failed to parse analysis string:', e);
          analysisResult = { analysis: meal.analysis };
        }
      } else if (meal.analysis && typeof meal.analysis === 'object') {
        // If it's already an object, check if it has the expected structure
        if (meal.analysis.dishName || meal.analysis.category || meal.analysis.nutritionalInfo) {
          // It's already in the expected format - pass it directly
          analysisResult = meal.analysis;
        } else if (meal.analysis.analysis) {
          // It has an 'analysis' property, use that
          analysisResult = meal.analysis;
        } else {
          // It might be nested differently, try to find the analysis data
          analysisResult = { analysis: meal.analysis };
        }
      }

      console.log('Processed analysisResult:', analysisResult);
      console.log('Images count:', meal.images?.length || 0);
      console.log('Meal medication_alert:', meal.medication_alert);
      console.log('AnalysisResult medication_alert:', analysisResult?.medication_alert);
      console.log('AnalysisResult medicationAlert:', analysisResult?.medicationAlert);

      // Create the final analysisResult with medication alert
      const finalAnalysisResult = {
        ...analysisResult,
        medication_alert: meal.medication_alert || analysisResult?.medication_alert || analysisResult?.medicationAlert,
      };
      
      console.log('🔍 MealHistoryCard - Final analysisResult being passed:', finalAnalysisResult);
      console.log('🔍 MealHistoryCard - Final medication_alert:', finalAnalysisResult.medication_alert);

      // Navigate to image analysis screen
      navigation.navigate('ImageAnalysis', {
        imageUri: meal.images?.[0] || '',
        analysisResult: finalAnalysisResult,
        images: meal.images,
      });
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(meal.id);
    }
  };

  const foodName = getFoodName();
  const category = getCategory();
  const time = getTime();
  const imageSource = getImageSource();
  
  // Function to capitalize the first letter of the type
  const getCapitalizedType = () => {
    if (!meal.type) return '';
    
    // Handle specific type mappings
    if (meal.type === 'analysis') return 'Analysis';
    if (meal.type === 'beforeafter') return 'Comparison';
    if (meal.type === 'meal-stitch') return 'Meal Stitch';
    if (meal.type === 'meal_stitch') return 'Meal Stitch';
    
    // For any other type, capitalize the first letter
    return meal.type.charAt(0).toUpperCase() + meal.type.slice(1);
  };

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.7}>
      <Container style={[styles.mealCard, style]}>
        {/* Delete button */}
        {onDelete && (
          <TouchableOpacity 
            onPress={handleDelete}
            style={styles.deleteButton}
            activeOpacity={0.7}
          >
            <MaterialIcons name="close" size={16} color="#FF6B6B" />
          </TouchableOpacity>
        )}
        
        <View style={styles.mealRow}>
          <Image source={imageSource} style={styles.mealImage} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.mealFood} numberOfLines={1} ellipsizeMode="tail">{foodName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
              <Text style={styles.mealTime}>{time}</Text>
              {meal.family_member && meal.family_member !== 'me' && (
                <View style={styles.familyMemberBadge}>
                  <Text style={styles.familyMemberText}>{meal.family_member}</Text>
                </View>
              )}
            </View>
          </View>
          <View style={styles.typeContainer}>
            <Text style={styles.analysisType}>{getCapitalizedType()}</Text>
          </View>
        </View>
      </Container>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  mealCard: { 
    marginHorizontal: 4, 
    paddingVertical: 10, 
    paddingHorizontal: 12,
    marginBottom: 8,
    position: 'relative',
    backgroundColor: '#FFFEFD',
    borderColor: "#F2F2F2",
    borderWidth: 1,
    borderRadius: 16,
  },
  mealRow: { 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  mealImage: { 
    width: 56, 
    height: 56, 
    borderRadius: 12, 
    backgroundColor: '#eee' 
  },
  mealFood: { 
    fontSize: 16, 
    fontWeight: '600', 
    color: '#222',
    marginBottom: 2,
  },
  mealCategory: { 
    fontSize: 14, 
    color: '#666', 
    marginBottom: 2
  },
  mealTime: { 
    fontSize: 12, 
    color: '#888'
  },
  typeContainer: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginLeft: 10,
  },
  analysisType: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
  },
  familyMemberBadge: {
    backgroundColor: '#10AC84',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  familyMemberText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#fff',
  },
  deleteButton: {
    position: 'absolute',
    top: -10,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    zIndex: 1,
  },
});

export default MealHistoryCard; 