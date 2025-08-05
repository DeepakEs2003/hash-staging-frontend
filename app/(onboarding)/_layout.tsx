import { Slot } from 'expo-router';
import { OnboardingProvider } from './components/OnboardingContext';

export default function OnboardingLayout() {
  return (
    <OnboardingProvider>
      <Slot />
    </OnboardingProvider>
  );
} 