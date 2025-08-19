import ComparisonResultScreen from '@/components/analysis-screen-components/ComparisonResultScreen';
import ImageAnalysisScreen from '@/components/analysis-screen-components/ImageAnalysisScreen';
import MultiItemAnalysisScreen from '@/components/analysis-screen-components/MultiItemAnalysisScreen';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { createStackNavigator, StackNavigationProp } from '@react-navigation/stack';
import LogScreen from './Log';

// Define the parameter types for each screen
export type LogStackParamList = {
  LogMain: undefined;
  ImageAnalysis: {
    imageUri: string;
    analysisResult: any;
    images?: string[];
    isFromMultiItem?: boolean;
  };
  ComparisonResult: {
    result: {
      analysis?: string;
      medicationAlert?: string;
      success?: boolean;
      [key: string]: any;
    };
    images?: string[];
  };
  MultiItemAnalysis: {
    items: any[];
    images: string[];
    analysisResult: any;
  };
};

const Stack = createStackNavigator<LogStackParamList>();

type LogNavigationProp = StackNavigationProp<LogStackParamList>;

// Wrapper component for ImageAnalysisScreen
function ImageAnalysisWrapper() {
  const route = useRoute<RouteProp<LogStackParamList, 'ImageAnalysis'>>();
  const navigation = useNavigation<LogNavigationProp>();
  
  return (
    <ImageAnalysisScreen
      imageUri={route.params.imageUri}
      analysisResult={route.params.analysisResult}
      images={route.params.images}
      onBack={() => navigation.goBack()}
      isFromLog={true} // Indicate this is opened from Log screen
      onEdit={route.params.isFromMultiItem ? undefined : (newDishName) => {
        console.log('🔄 ImageAnalysisScreen - Edit button pressed in LogStack');
        console.log('🔄 New dish name:', newDishName);
        // Handle edit functionality here
        // For now, just log the action
      }}
    />
  );
}

// Wrapper component for ComparisonResultScreen
function ComparisonResultWrapper() {
  const route = useRoute<RouteProp<LogStackParamList, 'ComparisonResult'>>();
  const navigation = useNavigation<LogNavigationProp>();
  
  return (
    <ComparisonResultScreen
      result={route.params.result}
      images={route.params.images}
      onBack={() => navigation.goBack()}
    />
  );
}

// Wrapper component for MultiItemAnalysisScreen
function MultiItemAnalysisWrapper() {
  const route = useRoute<RouteProp<LogStackParamList, 'MultiItemAnalysis'>>();
  const navigation = useNavigation<LogNavigationProp>();
  
  const handleSelectItem = (index: number | 'summary') => {
    if (index === 'summary') {
      // Navigate to ImageAnalysisScreen with the combined analysis
      // For summary, we need to pass the unifiedMeal data
      const unifiedMeal = route.params.analysisResult?.analysis?.unifiedMeal;
      if (unifiedMeal) {
        navigation.navigate('ImageAnalysis', {
          imageUri: route.params.images[0] || '',
          analysisResult: { 
            analysis: { unifiedMeal: unifiedMeal },
            medication_alert: unifiedMeal?.medicationAlert || unifiedMeal?.medication_alert
          },
          images: route.params.images,
          isFromMultiItem: true,
        });
      } else {
        // Fallback to the original analysis result
        navigation.navigate('ImageAnalysis', {
          imageUri: route.params.images[0] || '',
          analysisResult: route.params.analysisResult,
          images: route.params.images,
          isFromMultiItem: true,
        });
      }
    } else {
      // Navigate to ImageAnalysisScreen with the specific item
      const item = route.params.items[index];
      navigation.navigate('ImageAnalysis', {
        imageUri: route.params.images[index] || '',
        analysisResult: { 
          analysis: item,
          medication_alert: item?.medicationAlert || item?.medication_alert
        },
        images: [route.params.images[index]],
        isFromMultiItem: true,
      });
    }
  };
  
  return (
    <MultiItemAnalysisScreen
      items={route.params.items}
      images={route.params.images}
      onSelectItem={handleSelectItem}
      onBack={() => navigation.goBack()}
    />
  );
}

export default function LogStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="LogMain" component={LogScreen} />
      <Stack.Screen name="ImageAnalysis" component={ImageAnalysisWrapper} />
      <Stack.Screen name="ComparisonResult" component={ComparisonResultWrapper} />
      <Stack.Screen name="MultiItemAnalysis" component={MultiItemAnalysisWrapper} />
    </Stack.Navigator>
  );
} 