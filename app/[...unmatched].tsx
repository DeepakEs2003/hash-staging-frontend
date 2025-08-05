import { AntDesign } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';

const { width: screenWidth } = Dimensions.get('window');

// Responsive font size helper
const scaleFont = (size: number) => {
  if (screenWidth <= 350) return size * 0.85; // iPhone SE and similar
  if (screenWidth <= 390) return size * 0.93; // iPhone 12/13 mini
  return size;
};

export default function NotFoundScreen() {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const loaderRotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Pulse animation
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );

    // Rotation animation
    const rotateAnimation = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      })
    );

    // Loader rotation animation
    const loaderAnimation = Animated.loop(
      Animated.timing(loaderRotateAnim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: true,
      })
    );

    pulseAnimation.start();
    rotateAnimation.start();
    loaderAnimation.start();

    return () => {
      pulseAnimation.stop();
      rotateAnimation.stop();
      loaderAnimation.stop();
    };
  }, []);

  const handleGoHome = () => {
    router.replace('/');
  };

  const handleGoBack = () => {
    router.back();
  };

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const loaderRotateInterpolate = loaderRotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        

        {/* Loader */}
        <Animated.View 
          style={[
            styles.loaderContainer,
            {
              transform: [{ rotate: loaderRotateInterpolate }]
            }
          ]}
        >
          <AntDesign name="loading1" size={40} color="#FF4B2B" />
        </Animated.View>

        {/* Loading Text */}
        <Text style={styles.loadingText}>Loading...</Text>
        
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  content: {
    alignItems: 'center',
    maxWidth: 400,
    width: '100%',
  },
  iconContainer: {
    marginBottom: 24,
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  loaderContainer: {
    marginBottom: 16,
  },
  loadingText: {
    fontSize: scaleFont(18),
    fontWeight: '600',
    color: '#6c757d',
    textAlign: 'center',
  },
}); 