import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

const { width, height } = Dimensions.get('window');
const ORANGE = '#FF5A1F';
const LIGHT_ORANGE = '#FF8F6D';
const isSmallDevice = width < 375;

const FOOD_IMAGES = [
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1000',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1000',
  'https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1000',
  'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?q=80&w=1000',
];

const WelcomeAnimation = () => {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const scanAnim = useRef(new Animated.Value(0)).current;
  const scanProgressAnim = useRef(new Animated.Value(0)).current;
  const scanOpacityAnim = useRef(new Animated.Value(0)).current;
  const cornerAnim1 = useRef(new Animated.Value(0)).current;
  const cornerAnim2 = useRef(new Animated.Value(0)).current;
  const cornerAnim3 = useRef(new Animated.Value(0)).current;
  const cornerAnim4 = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const wave1Anim = useRef(new Animated.Value(0)).current;
  const wave2Anim = useRef(new Animated.Value(0)).current;
  const [scanPercent, setScanPercent] = useState("0.0%");
  
  // Memoize insets to prevent unnecessary re-renders
  const topPadding = React.useMemo(() => {
    return isSmallDevice ? 10 : (insets.top > 0 ? 20 : 40);
  }, [insets.top]);

  useEffect(() => {
    const cycleImages = () => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }).start(() => {
        setCurrentImageIndex((prevIndex) => (prevIndex + 1) % FOOD_IMAGES.length);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }).start();
      });
    };
    const runScanAnimation = () => {
      scanAnim.setValue(0);
      scanProgressAnim.setValue(0);
      setScanPercent("0.0%");
      Animated.timing(scanOpacityAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
      Animated.timing(scanAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      }).start();
      scanProgressAnim.addListener(({ value }) => {
        const percent = (value * 100).toFixed(1);
        setScanPercent(`${percent}%`);
      });
      Animated.timing(scanProgressAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: false,
      }).start(() => {
        Animated.timing(scanOpacityAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
          delay: 1000
        }).start(() => {
          scanProgressAnim.removeAllListeners();
        });
      });
    };
    const animateCorners = () => {
      Animated.stagger(150, [
        Animated.timing(cornerAnim1, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(cornerAnim2, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(cornerAnim3, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(cornerAnim4, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setTimeout(() => {
          cornerAnim1.setValue(0);
          cornerAnim2.setValue(0);
          cornerAnim3.setValue(0);
          cornerAnim4.setValue(0);
        }, 2000);
      });
    };
    const pulsateDataPoints = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };
    const animateWaves = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(wave1Anim, {
            toValue: 1,
            duration: 12000,
            useNativeDriver: true,
          }),
          Animated.timing(wave1Anim, {
            toValue: 0,
            duration: 12000,
            useNativeDriver: true,
          }),
        ])
      ).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(wave2Anim, {
            toValue: 1,
            duration: 8000,
            useNativeDriver: true,
          }),
          Animated.timing(wave2Anim, {
            toValue: 0,
            duration: 8000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };
    const imageInterval = setInterval(cycleImages, 5000);
    pulsateDataPoints();
    animateWaves();
    const scanInterval = setInterval(() => {
      runScanAnimation();
      setTimeout(() => {
        animateCorners();
      }, 1000);
    }, 5000);
    setTimeout(() => {
      runScanAnimation();
      setTimeout(() => {
        animateCorners();
      }, 1000);
    }, 1000);
    return () => {
      clearInterval(imageInterval);
      clearInterval(scanInterval);
      scanProgressAnim.removeAllListeners();
    };
  }, []);

  const getPlateSize = () => {
    if (height < 700) return width * 0.45;
    if (width > 400) return width * 0.55;
    return width * 0.5;
  };
  const plateSize = getPlateSize();
  const horizontalPadding = isSmallDevice ? 16 : 24;
  const headingSize = isSmallDevice ? 24 : 28;
  const subtitleSize = isSmallDevice ? 14 : 15;
  const scanLineY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, plateSize]
  });
  const cornerScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.3]
  });
  const wave1Transform = {
    translateX: wave1Anim.interpolate({
      inputRange: [0, 1],
      outputRange: [-width * 0.2, width * 0.2]
    })
  };
  const wave2Transform = {
    translateX: wave2Anim.interpolate({
      inputRange: [0, 1],
      outputRange: [width * 0.2, -width * 0.2]
    })
  };

  return (
    <View style={styles.topSection}>
      {/* Background waves */}
      <View style={styles.backgroundWaves} pointerEvents="none">
        {/* First wave */}
        <Animated.View 
          style={[
            styles.wave, 
            styles.wave1, 
            { transform: [wave1Transform] }
          ]}
        >
          <Svg height={height * 0.6} width={width * 1.4} viewBox={`0 0 ${width * 1.4} ${height * 0.6}`}>
            <Defs>
              <LinearGradient id="waveGradient1" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={LIGHT_ORANGE} stopOpacity="0.4" />
                <Stop offset="0.5" stopColor={LIGHT_ORANGE} stopOpacity="0.2" />
                <Stop offset="1" stopColor={LIGHT_ORANGE} stopOpacity="0.4" />
              </LinearGradient>
            </Defs>
            <Path
              d={`
                M0,${height * 0.2} 
                C${width * 0.3},${height * 0.1} ${width * 0.6},${height * 0.3} ${width},${height * 0.15}
                C${width * 1.2},${height * 0.05} ${width * 1.3},${height * 0.2} ${width * 1.4},${height * 0.1}
                L${width * 1.4},${height * 0.6} 
                L0,${height * 0.6} 
                Z
              `}
              fill="url(#waveGradient1)"
            />
          </Svg>
        </Animated.View>
        {/* Second wave */}
        <Animated.View 
          style={[
            styles.wave, 
            styles.wave2, 
            { transform: [wave2Transform] }
          ]}
        >
          <Svg height={height * 0.6} width={width * 1.4} viewBox={`0 0 ${width * 1.4} ${height * 0.6}`}>
            <Defs>
              <LinearGradient id="waveGradient2" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.05" />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.1" />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.05" />
              </LinearGradient>
            </Defs>
            <Path
              d={`
                M0,${height * 0.3} 
                C${width * 0.4},${height * 0.4} ${width * 0.7},${height * 0.2} ${width * 0.9},${height * 0.35}
                C${width * 1.1},${height * 0.45} ${width * 1.3},${height * 0.3} ${width * 1.4},${height * 0.4}
                L${width * 1.4},${height * 0.6} 
                L0,${height * 0.6} 
                Z
              `}
              fill="url(#waveGradient2)"
            />
          </Svg>
        </Animated.View>
      </View>
      <View style={{ paddingTop: topPadding, paddingHorizontal: horizontalPadding }}>
        <View style={styles.illustrationContainer}>
          <View style={styles.imageContainer}>
            <Text style={[styles.headline, { fontSize: headingSize }]}>Snap. Analyze. Eat Smarter</Text>
            <Text style={[styles.subtitle, { fontSize: subtitleSize }]}>AI-powered nutrition insights. Track nutrients, avoid risks, and stay medication-safe</Text>
            <View style={[styles.plateContainer, { height: plateSize * 1.2 }]}> 
              <View style={[styles.plate, { width: plateSize, height: plateSize }]}> 
                <Animated.Image
                  source={{ uri: FOOD_IMAGES[currentImageIndex] }}
                  style={[styles.foodImage, { opacity: fadeAnim }]}
                  resizeMode="cover"
                />
                {/* AI Scanning Overlay */}
                <Animated.View 
                  style={[
                    styles.scanOverlay, 
                    { 
                      opacity: scanOpacityAnim, 
                      width: '100%', 
                      height: '100%',
                      borderRadius: 14
                    }
                  ]}
                  pointerEvents="none"
                >
                  {/* Scanning line */}
                  <Animated.View style={[styles.scanLine, { transform: [{ translateY: scanLineY }] }]}> 
                    <View style={styles.scanLineInner} />
                  </Animated.View>
                  {/* Progress indicator */}
                  <View style={styles.scanProgress}>
                    <Text style={styles.scanPercentage}>{scanPercent}</Text>
                    <Text style={styles.scanLabel}>ANALYZING</Text>
                  </View>
                  {/* Targeting corners */}
                  <Animated.View 
                    style={[
                      styles.targetCorner, 
                      styles.topLeft, 
                      { opacity: cornerAnim1, transform: [{ scale: cornerAnim1 }] }
                    ]}
                  />
                  <Animated.View 
                    style={[
                      styles.targetCorner, 
                      styles.topRight, 
                      { opacity: cornerAnim2, transform: [{ scale: cornerAnim2 }] }
                    ]}
                  />
                  <Animated.View 
                    style={[
                      styles.targetCorner, 
                      styles.bottomLeft, 
                      { opacity: cornerAnim3, transform: [{ scale: cornerAnim3 }] }
                    ]}
                  />
                  <Animated.View 
                    style={[
                      styles.targetCorner, 
                      styles.bottomRight, 
                      { opacity: cornerAnim4, transform: [{ scale: cornerAnim4 }] }
                    ]}
                  />
                  {/* Data point indicators */}
                  {[...Array(6)].map((_, i) => {
                    const randomX = Math.random() * 0.8 + 0.1;
                    const randomY = Math.random() * 0.8 + 0.1;
                    return (
                      <Animated.View 
                        key={`data-point-${i}`} 
                        style={[
                          styles.dataPoint,
                          {
                            left: `${randomX * 100}%`,
                            top: `${randomY * 100}%`,
                            transform: [{ scale: cornerScale }],
                          }
                        ]}
                      >
                        <View style={styles.dataPointInner} />
                      </Animated.View>
                    );
                  })}
                </Animated.View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  topSection: {
    minHeight: height * 0.6,
    paddingBottom: 20,
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  backgroundWaves: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  wave: {
    position: 'absolute',
    width: width * 1.4,
    left: -width * 0.2,
  },
  wave1: {
    top: -height * 0.1,
  },
  wave2: {
    top: height * 0.15,
  },
  illustrationContainer: {
    flex: 1,
    zIndex: 2,
    justifyContent: 'center',
    paddingTop: Platform.OS === 'android' ? 40 : 0,
  },
  imageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Platform.OS === 'android' ? 40 : 20,
  },
  headline: {
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
    zIndex: 3,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
    paddingHorizontal: 20,
    marginTop: Platform.OS === 'android' ? 20 : 0,
  },
  subtitle: {
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 20,
    opacity: 0.95,
    lineHeight: 22,
    zIndex: 3,
    paddingHorizontal: 20,
    maxWidth: 500,
    alignSelf: 'center',
  },
  plateContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    zIndex: 3,
    paddingVertical: 20,
  },
  plate: {
    borderRadius: 20,
    borderWidth: 6,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 10,
    zIndex: 2,
    position: 'relative',
  },
  foodImage: {
    width: '100%',
    height: '100%',
  },
  scanOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    overflow: 'hidden',
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    zIndex: 10,
  },
  scanLineInner: {
    height: '100%',
    backgroundColor: ORANGE,
    opacity: 0.8,
    shadowColor: ORANGE,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  scanProgress: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 8,
    padding: 6,
    flexDirection: 'column',
    alignItems: 'center',
    zIndex: 12,
  },
  scanPercentage: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  scanLabel: {
    color: '#FFFFFF',
    fontSize: 8,
    opacity: 0.8,
    marginTop: 2,
  },
  targetCorner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderColor: '#FFFFFF',
    zIndex: 11,
  },
  topLeft: {
    top: 10,
    left: 10,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: 4,
  },
  topRight: {
    top: 10,
    right: 10,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 4,
  },
  bottomLeft: {
    bottom: 10,
    left: 10,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: 4,
  },
  bottomRight: {
    bottom: 10,
    right: 10,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: 4,
  },
  dataPoint: {
    position: 'absolute',
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 12,
  },
  dataPointInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#32FFD2',
    shadowColor: '#32FFD2',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
});

export default WelcomeAnimation; 