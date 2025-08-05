import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { RefObject } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface OnboardingLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  screenNumber: number; // Current screen number (1-9)
  buttonText: string;
  isButtonActive: boolean;
  onButtonPress: () => void;
  onBackPress?: () => void;
  showBackButton?: boolean;
  scrollViewRef?: RefObject<ScrollView | null>;
  loading?: boolean;
}

export default function OnboardingLayout({
  children,
  title,
  subtitle,
  screenNumber,
  buttonText,
  isButtonActive,
  onButtonPress,
  onBackPress,
  showBackButton = true,
  scrollViewRef,
  loading = false
}: OnboardingLayoutProps) {
  const insets = useSafeAreaInsets();

  // Calculate progress width based on screen number (1-9)
  const totalScreens = 9;
  const maxProgressWidth = 300; // Maximum width in pixels
  const progressWidth = (screenNumber / totalScreens) * maxProgressWidth;

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.mainContainer}>
        {/* Fixed Navigation Bar */}
        <View style={[styles.navigationBar, { paddingTop: insets.top }]}>
          {showBackButton && (
            <TouchableOpacity 
              style={styles.backButton}
              onPress={handleBack}
            >
              <Ionicons name="arrow-back" size={24} color="#8B4513" />
            </TouchableOpacity>
          )}
          <View style={styles.progressIndicator}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressLine, { width: progressWidth }]} />
            </View>
          </View>
        </View>

        {/* Fixed Title Section */}
        <View style={styles.titleSection}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {/* Scrollable Content Section */}
        <View style={styles.scrollableContainer}>
          <ScrollView 
            ref={scrollViewRef}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {children}
          </ScrollView>
        </View>

        {/* Fixed Bottom Button */}
        <View style={[styles.bottomSection, { paddingBottom: insets.bottom + 20 }]}>
          <TouchableOpacity 
            style={[
              styles.nextButton, 
              isButtonActive ? styles.nextButtonActive : styles.nextButtonInactive
            ]}
            onPress={onButtonPress}
            disabled={!isButtonActive || loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={styles.nextButtonText}>{buttonText}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F6EF', // Light off-white background
  },
  mainContainer: {
    flex: 1,
  },
  navigationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'transparent',
  },
  backButton: {
    padding: 8,
    backgroundColor: '#F5F5DC',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressIndicator: {
    flex: 1,
    marginLeft: 16,
  },
  progressTrack: {
    height: 5,
    backgroundColor: '#E0E0E0', // Light gray background
    borderRadius: 10,
  },
  progressLine: {
    height: 5,
    backgroundColor: '#FF5A1F',
    borderRadius: 10,
  },
  titleSection: {
    paddingHorizontal: 24,
    marginTop: 40,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#524500', // Dark brown color
    textAlign: 'left',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#7D7562', // Light gray color
    textAlign: 'left',
    lineHeight: 22,
  },
  scrollableContainer: {
    flex: 1,
    paddingHorizontal: 24,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  bottomSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
  },
  nextButton: {
    width: '100%',
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  nextButtonActive: {
    backgroundColor: '#FF5A1F', // Vibrant orange
  },
  nextButtonInactive: {
    backgroundColor: '#CCCCCC', // Gray when inactive
  },
  nextButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
}); 