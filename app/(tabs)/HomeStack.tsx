import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import HomeScreen from './Home';
import ImageAnalysisScreen from '@/components/analysis-screen-components/ImageAnalysisScreen';
import ComparisonResultScreen from '@/components/analysis-screen-components/ComparisonResultScreen';
import MultiItemAnalysisScreen from '@/components/analysis-screen-components/MultiItemAnalysisScreen';

// Define the parameter types for each screen
export type HomeStackParamList = {
  HomeMain: undefined;
  ImageAnalysis: {
    imageUri: string;
    analysisResult: any;
    images?: string[];
  };
  ComparisonResult: {
    result: {
      analysis?: string;
      medicationAlert?: string;
      success?: boolean;
      [key: string]: any;
    };
  };
  MultiItemAnalysis: {
    items: any[];
    images: string[];
    analysisResult: any;
  };
};

const Stack = createStackNavigator<HomeStackParamList>();

type HomeNavigationProp = StackNavigationProp<HomeStackParamList>;

// Wrapper component for ImageAnalysisScreen
function ImageAnalysisWrapper() {
  const route = useRoute<RouteProp<HomeStackParamList, 'ImageAnalysis'>>();
  const navigation = useNavigation<HomeNavigationProp>();
  
  return (
    <ImageAnalysisScreen
      imageUri={route.params.imageUri}
      analysisResult={route.params.analysisResult}
      images={route.params.images}
      onBack={() => navigation.goBack()}
    />
  );
}

// Wrapper component for ComparisonResultScreen
function ComparisonResultWrapper() {
  const route = useRoute<RouteProp<HomeStackParamList, 'ComparisonResult'>>();
  const navigation = useNavigation<HomeNavigationProp>();
  
  return (
    <ComparisonResultScreen
      result={route.params.result}
      onBack={() => navigation.goBack()}
    />
  );
}

// Wrapper component for MultiItemAnalysisScreen
function MultiItemAnalysisWrapper() {
  const route = useRoute<RouteProp<HomeStackParamList, 'MultiItemAnalysis'>>();
  const navigation = useNavigation<HomeNavigationProp>();
  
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
        });
      } else {
        // Fallback to the original analysis result
        navigation.navigate('ImageAnalysis', {
          imageUri: route.params.images[0] || '',
          analysisResult: route.params.analysisResult,
          images: route.params.images,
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

export default function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="ImageAnalysis" component={ImageAnalysisWrapper} />
      <Stack.Screen name="ComparisonResult" component={ComparisonResultWrapper} />
      <Stack.Screen name="MultiItemAnalysis" component={MultiItemAnalysisWrapper} />
    </Stack.Navigator>
  );
} 