import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ModernLoaderProps {
  visible: boolean;
  type: 'single-analysis' | 'comparison' | 'multi-analysis' | 'processing';
  message?: string;
}

const ModernLoader: React.FC<ModernLoaderProps> = ({ visible, type, message }) => {
  // Animation values
  const pulseValue = useSharedValue(0);
  const rotateValue = useSharedValue(0);
  const scaleValue = useSharedValue(1);
  const dotValues = [
    useSharedValue(0),
    useSharedValue(0),
    useSharedValue(0),
  ];

  // Get context-specific content
  const getLoaderContent = () => {
    switch (type) {
      case 'single-analysis':
        return {
          icon: 'food-fork-drink',
          title: 'Analyzing your meal...',
          subtitle: 'Detecting ingredients and nutritional values',
          color: '#2A9D8F',
        };
      case 'comparison':
        return {
          icon: 'compare',
          title: 'Comparing meals...',
          subtitle: 'Analyzing differences and similarities',
          color: '#FF6B35',
        };
      case 'multi-analysis':
        return {
          icon: 'layers',
          title: 'Stitching images...',
          subtitle: 'Combining multiple photos for analysis',
          color: '#4ECDC4',
        };
      case 'processing':
        return {
          icon: 'image',
          title: 'Optimizing image...',
          subtitle: 'Preparing your photo for analysis',
          color: '#45B7D1',
        };
      default:
        return {
          icon: 'cog',
          title: 'Processing...',
          subtitle: 'Please wait',
          color: '#2A9D8F',
        };
    }
  };

  const content = getLoaderContent();

  // Animated styles
  const pulseStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: interpolate(
            pulseValue.value,
            [0, 1],
            [1, 1.1],
            Extrapolate.CLAMP
          ),
        },
      ],
      opacity: interpolate(
        pulseValue.value,
        [0, 1],
        [0.7, 1],
        Extrapolate.CLAMP
      ),
    };
  });

  const rotateStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          rotate: `${rotateValue.value}deg`,
        },
      ],
    };
  });

  const scaleStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: scaleValue.value,
        },
      ],
    };
  });

  const dotStyles = dotValues.map((value, index) =>
    useAnimatedStyle(() => {
      return {
        transform: [
          {
            scale: interpolate(
              value.value,
              [0, 1],
              [0.5, 1.2],
              Extrapolate.CLAMP
            ),
          },
        ],
        opacity: interpolate(
          value.value,
          [0, 1],
          [0.3, 1],
          Extrapolate.CLAMP
        ),
      };
    })
  );

  // Start animations
  useEffect(() => {
    if (visible) {
      // Pulse animation
      pulseValue.value = withRepeat(
        withTiming(1, { duration: 1500 }),
        -1,
        true
      );

      // Rotate animation for comparison
      if (type === 'comparison') {
        rotateValue.value = withRepeat(
          withTiming(360, { duration: 2000 }),
          -1,
          false
        );
      }

      // Scale animation for multi-analysis
      if (type === 'multi-analysis') {
        scaleValue.value = withRepeat(
          withSequence(
            withTiming(1.1, { duration: 800 }),
            withTiming(1, { duration: 800 })
          ),
          -1,
          true
        );
      }

             // Dot animations for processing
       if (type === 'processing') {
         dotValues.forEach((value, index) => {
           setTimeout(() => {
             value.value = withRepeat(
               withTiming(1, { duration: 600 }),
               -1,
               true
             );
           }, index * 200);
         });
       }
    } else {
      // Reset animations
      pulseValue.value = 0;
      rotateValue.value = 0;
      scaleValue.value = 1;
      dotValues.forEach(value => (value.value = 0));
    }
  }, [visible, type]);

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.container}>
        {/* Background gradient effect */}
        <View style={[styles.gradientBg, { backgroundColor: content.color + '10' }]} />
        
        {/* Main content */}
        <View style={styles.content}>
          {/* Icon container with animation */}
          <Animated.View style={[styles.iconContainer, pulseStyle]}>
            <View style={[styles.iconBg, { backgroundColor: content.color + '20' }]}>
              {type === 'comparison' ? (
                <Animated.View style={rotateStyle}>
                  <Ionicons 
                    name="git-compare" 
                    size={32} 
                    color={content.color} 
                  />
                </Animated.View>
              ) : type === 'multi-analysis' ? (
                <Animated.View style={scaleStyle}>
                  <MaterialCommunityIcons 
                    name="layers" 
                    size={32} 
                    color={content.color} 
                  />
                </Animated.View>
              ) : type === 'single-analysis' ? (
                <MaterialCommunityIcons 
                  name="food-fork-drink" 
                  size={32} 
                  color={content.color} 
                />
              ) : type === 'processing' ? (
                <Ionicons 
                  name="image" 
                  size={32} 
                  color={content.color} 
                />
              ) : (
                <Ionicons 
                  name="cog" 
                  size={32} 
                  color={content.color} 
                />
              )}
            </View>
          </Animated.View>

          {/* Title */}
          <Text style={styles.title}>{message || content.title}</Text>
          
          {/* Subtitle */}
          <Text style={styles.subtitle}>{content.subtitle}</Text>

          {/* Animated dots for processing */}
          {type === 'processing' && (
            <View style={styles.dotsContainer}>
              {dotStyles.map((style, index) => (
                <Animated.View
                  key={index}
                  style={[
                    styles.dot,
                    { backgroundColor: content.color },
                    style,
                  ]}
                />
              ))}
            </View>
          )}

          {/* Progress bar for multi-analysis */}
          {type === 'multi-analysis' && (
            <View style={styles.progressContainer}>
              <View style={[styles.progressBar, { backgroundColor: content.color + '30' }]}>
                <Animated.View
                                     style={[
                     styles.progressFill,
                     { backgroundColor: content.color },
                     {
                       width: `${interpolate(
                         scaleValue.value,
                         [1, 1.1],
                         [60, 80],
                         Extrapolate.CLAMP
                       )}%`,
                     },
                   ]}
                />
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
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
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 12,
    minWidth: 280,
    maxWidth: SCREEN_WIDTH - 80,
    position: 'relative',
    overflow: 'hidden',
  },
  gradientBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 24,
  },
  content: {
    alignItems: 'center',
    zIndex: 1,
  },
  iconContainer: {
    marginBottom: 20,
  },
  iconBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#002B20',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#7D7562',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  progressContainer: {
    width: '100%',
    marginTop: 16,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});

export default ModernLoader; 