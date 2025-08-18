import Container from '@/components/Container';
import React from 'react';
import { Image, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { useOnboardingDataContext } from '@/app/(onboarding)/components/OnboardingDataContext';

const GreetingCard: React.FC = () => {
  const { onboardingData, loading } = useOnboardingDataContext();
  const firstName = onboardingData?.screen1?.FirstName ?? '';

  return (
    <Container style={styles.greetingCard}>
      <View style={styles.greetingContent}>
        <Text style={styles.greetingTitle}>
          Hi {loading ? (
            <ActivityIndicator size="small" color="#2A9D8F" />
          ) : (
            firstName
          )},
        </Text>
        <Text style={styles.greetingSubtitle}>here's your daily overview</Text>
      </View>
      <Image 
        source={require('../../assets/images/Illustration.png')} 
        style={styles.greetingIcon} 
        resizeMode="contain"
      />
    </Container>
  );
};

const styles = StyleSheet.create({
  greetingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 12,
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: 18,
    position: 'relative',
  },
  greetingContent: {
    flex: 1,
  },
  greetingTitle: { 
    fontSize: 22, 
    fontWeight: '700', 
    color: '#222', 
    marginRight: 8 
  },
  greetingSubtitle: { 
    fontSize: 15, 
    color: '#555', 
    marginTop: 2 
  },
  greetingIcon: { 
    position: 'absolute', 
    right: 18, 
    width: 90,
    height: 90,
  },
});

export default GreetingCard; 