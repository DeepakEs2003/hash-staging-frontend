import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  SafeAreaView,
  ScrollView,
  Image,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboarding } from './components/OnboardingContext';
import { useAuth } from '@clerk/clerk-expo';

const { width: screenWidth } = Dimensions.get('window');

type ChoiceType = 'form' | 'llm-chat' | null;

export default function ChoiceScreen() {
  const { signOut } = useAuth();
  const { onboardingChoice, setOnboardingChoice } = useOnboarding();
  const [selectedChoice, setSelectedChoice] = useState<ChoiceType>(onboardingChoice);
  const insets = useSafeAreaInsets();
  
  // Enhanced animation values
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerTranslateY = useRef(new Animated.Value(-30)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const logoRotate = useRef(new Animated.Value(0)).current;
  
  // Card animations
  const formCardOpacity = useRef(new Animated.Value(0)).current;
  const formCardTranslateX = useRef(new Animated.Value(-50)).current;
  const formCardScale = useRef(new Animated.Value(0.95)).current;
  
  const llmCardOpacity = useRef(new Animated.Value(0)).current;
  const llmCardTranslateX = useRef(new Animated.Value(50)).current;
  const llmCardScale = useRef(new Animated.Value(0.95)).current;
  
  // Button animation
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(0.9)).current;
  const buttonTranslateY = useRef(new Animated.Value(20)).current;
  
  // Selection animation
  const selectionPulse = useRef(new Animated.Value(1)).current;

  // Sync local state with context when component mounts
  useEffect(() => {
    setSelectedChoice(onboardingChoice);
    
    // Staggered entrance animations
    const entranceSequence = Animated.sequence([
      // Header entrance
      Animated.parallel([
        Animated.timing(headerOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(headerTranslateY, {
          toValue: 0,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]),
      
      // Logo animation
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 120,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(logoRotate, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
      
      // Cards entrance with stagger
      Animated.parallel([
        Animated.sequence([
          Animated.delay(200),
          Animated.parallel([
            Animated.spring(formCardOpacity, {
              toValue: 1,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
            Animated.spring(formCardTranslateX, {
              toValue: 0,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
            Animated.spring(formCardScale, {
              toValue: 1,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
          ]),
        ]),
        Animated.sequence([
          Animated.delay(400),
          Animated.parallel([
            Animated.spring(llmCardOpacity, {
              toValue: 1,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
            Animated.spring(llmCardTranslateX, {
              toValue: 0,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
            Animated.spring(llmCardScale, {
              toValue: 1,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),
      
      // Button entrance
      Animated.sequence([
        Animated.delay(600),
        Animated.parallel([
          Animated.spring(buttonOpacity, {
            toValue: 1,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          }),
          Animated.spring(buttonScale, {
            toValue: 1,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          }),
          Animated.spring(buttonTranslateY, {
            toValue: 0,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]);
    
    entranceSequence.start();
  }, []);

  const handleChoiceSelect = (choice: ChoiceType) => {
    setSelectedChoice(choice);
    
    // Selection feedback animation
    Animated.sequence([
      Animated.timing(selectionPulse, {
        toValue: 1.05,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(selectionPulse, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleContinue = () => {
    if (selectedChoice) {
      // Exit animation before navigation
      const exitAnimation = Animated.parallel([
        Animated.timing(headerOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(formCardOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(llmCardOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(buttonOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]);
      
      exitAnimation.start(() => {
        // Store the choice in context
        setOnboardingChoice(selectedChoice);
        // Navigate based on choice
        if (selectedChoice === 'llm-chat') {
          router.push('/(onboarding)/chat-onboarding-llm');
        } else {
          router.push('/(onboarding)/screen1');
        }
      });
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      console.log('User signed out successfully');
      router.push('/(auth)/welcome');
    } catch (error) {
      console.error('Error signing out:', error);
      // Still redirect even if sign out fails
      router.push('/(auth)/welcome');
    }
  };

  // Logo rotation interpolation
  const logoRotation = logoRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.mainContainer}>
        {/* Enhanced Header */}
        <Animated.View 
          style={[
            styles.header, 
            { 
              paddingTop: insets.top - 20,
              opacity: headerOpacity,
              transform: [{ translateY: headerTranslateY }]
            }
          ]}
        >
          <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
            <Ionicons name="arrow-back-outline" size={20} color="#7D7562" />
          </TouchableOpacity>
          
          <Animated.View style={{
            transform: [
              { scale: logoScale },
              { rotate: logoRotation }
            ]
          }}>
            <Image 
              source={require('../../assets/header-logo.png')} 
              style={styles.logo}
              resizeMode="contain"
            />
          </Animated.View>
          
          <Text style={styles.headerTitle}>Welcome to HashHealth</Text>
          <Text style={styles.headerSubtitle}>Choose your onboarding experience</Text>
        </Animated.View>

        {/* Scrollable Content */}
        <ScrollView 
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Choice Cards */}
          <View style={styles.choiceContainer}>
            {/* Form Option */}
            <Animated.View
              style={{
                opacity: formCardOpacity,
                transform: [
                  { translateX: formCardTranslateX },
                  { scale: formCardScale }
                ],
              }}
            >
              <TouchableOpacity
                style={[
                  styles.choiceCard,
                  selectedChoice === 'form' && styles.choiceCardSelected
                ]}
                onPress={() => handleChoiceSelect('form')}
                activeOpacity={0.9}
              >
                <View style={styles.choiceHeader}>
                  <View style={[
                    styles.choiceIconContainer,
                    selectedChoice === 'form' && styles.choiceIconContainerSelected
                  ]}>
                    <Ionicons 
                      name="document-text" 
                      size={32} 
                      color={selectedChoice === 'form' ? '#2A9D8F' : '#7D7562'} 
                    />
                  </View>
                  <View style={styles.choiceTextContainer}>
                    <Text style={[
                      styles.choiceTitle,
                      selectedChoice === 'form' && styles.choiceTitleSelected
                    ]}>
                      Traditional Form
                    </Text>
                    <Text style={styles.choiceDescription}>
                      Step-by-step guided experience
                    </Text>
                  </View>
                  {selectedChoice === 'form' && (
                    <Animated.View 
                      style={[
                        styles.checkmarkContainer,
                        { transform: [{ scale: selectionPulse }] }
                      ]}
                    >
                      <Ionicons name="checkmark-circle" size={28} color="#2A9D8F" />
                    </Animated.View>
                  )}
                </View>
                
                <View style={styles.choiceFeatures}>
                  <View style={styles.featureItem}>
                    <View style={styles.featureIcon}>
                      <Ionicons name="checkmark" size={14} color="#4CAF50" />
                    </View>
                    <Text style={styles.featureText}>Structured questions</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <View style={styles.featureIcon}>
                      <Ionicons name="checkmark" size={14} color="#4CAF50" />
                    </View>
                    <Text style={styles.featureText}>Clear options</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <View style={styles.featureIcon}>
                      <Ionicons name="checkmark" size={14} color="#4CAF50" />
                    </View>
                    <Text style={styles.featureText}>Quick completion</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </Animated.View>

            {/* LLM Chat Option */}
            <Animated.View
              style={{
                opacity: llmCardOpacity,
                transform: [
                  { translateX: llmCardTranslateX },
                  { scale: llmCardScale }
                ],
              }}
            >
              <TouchableOpacity
                style={[
                  styles.choiceCard,
                  selectedChoice === 'llm-chat' && styles.choiceCardSelected
                ]}
                onPress={() => handleChoiceSelect('llm-chat')}
                activeOpacity={0.9}
              >
                <View style={styles.choiceHeader}>
                  <View style={[
                    styles.choiceIconContainer,
                    selectedChoice === 'llm-chat' && styles.choiceIconContainerSelected
                  ]}>
                    <Ionicons 
                      name="sparkles" 
                      size={32} 
                      color={selectedChoice === 'llm-chat' ? '#2A9D8F' : '#7D7562'} 
                    />
                  </View>
                  <View style={styles.choiceTextContainer}>
                    <Text style={[
                      styles.choiceTitle,
                      selectedChoice === 'llm-chat' && styles.choiceTitleSelected
                    ]}>
                      Smart AI Chat ✨
                    </Text>
                    <Text style={styles.choiceDescription}>
                      LLM-powered intelligent conversation
                    </Text>
                  </View>
                  {selectedChoice === 'llm-chat' && (
                    <Animated.View 
                      style={[
                        styles.checkmarkContainer,
                        { transform: [{ scale: selectionPulse }] }
                      ]}
                    >
                      <Ionicons name="checkmark-circle" size={28} color="#2A9D8F" />
                    </Animated.View>
                  )}
                </View>
                
                <View style={styles.choiceFeatures}>
                  <View style={styles.featureItem}>
                    <View style={styles.featureIcon}>
                      <Ionicons name="checkmark" size={14} color="#4CAF50" />
                    </View>
                    <Text style={styles.featureText}>Understands natural language</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <View style={styles.featureIcon}>
                      <Ionicons name="checkmark" size={14} color="#4CAF50" />
                    </View>
                    <Text style={styles.featureText}>Handles any format/response</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <View style={styles.featureIcon}>
                      <Ionicons name="checkmark" size={14} color="#4CAF50" />
                    </View>
                    <Text style={styles.featureText}>Real-time data validation</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </ScrollView>

        {/* Enhanced Bottom Button */}
        <Animated.View 
          style={[
            styles.bottomSection, 
            { 
              paddingBottom: Platform.OS === 'ios' ? insets.bottom - 10 : insets.bottom + 20,
              opacity: buttonOpacity,
              transform: [
                { scale: buttonScale },
                { translateY: buttonTranslateY }
              ]
            }
          ]}
        >
          <TouchableOpacity
            style={[
              styles.continueButton,
              selectedChoice ? styles.continueButtonActive : styles.continueButtonInactive
            ]}
            onPress={handleContinue}
            disabled={!selectedChoice}
            activeOpacity={0.8}
          >
            <Text style={styles.continueButtonText}>
              Continue
            </Text>
            {selectedChoice && (
              <Ionicons name="arrow-forward" size={20} color="#FFFFFF" style={styles.buttonIcon} />
            )}
          </TouchableOpacity>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  mainContainer: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  signOutButton: {
    position: 'absolute',
    top: 0,
    left: 24,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  logo: {
    width: 80,
    height: 40,
    marginBottom: 16,
    alignSelf: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 20,
  },
  question: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 32,
  },
  description: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  choiceContainer: {
    gap: 20,
  },
  choiceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    borderWidth: 2,
    borderColor: '#F0F0F0',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    minHeight: 160,
  },
  choiceCardSelected: {
    borderColor: '#2A9D8F',
    backgroundColor: '#FFFEFD',
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  choiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  choiceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  choiceIconContainerSelected: {
    backgroundColor: '#F0F0F0',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  choiceTextContainer: {
    flex: 1,
  },
  choiceTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  choiceTitleSelected: {
    color: '#2A9D8F',
  },
  choiceDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
  },
  checkmarkContainer: {
    marginLeft: 8,
  },
  choiceFeatures: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F0F8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureText: {
    fontSize: 15,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  bottomSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
    backgroundColor: '#FFFFFF',
  },
  continueButton: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    flexDirection: 'row',
    gap: 8,
  },
  continueButtonActive: {
    backgroundColor: '#2A9D8F',
  },
  continueButtonInactive: {
    backgroundColor: '#E0E0E0',
  },
  continueButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonIcon: {
    marginLeft: 4,
  },
}); 