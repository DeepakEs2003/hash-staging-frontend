import LoadingScreen from "@/components/LoadingScreen";
import { useAuth } from "@clerk/clerk-expo";
import { Redirect, useLocalSearchParams } from "expo-router";
import { StyleSheet } from "react-native";
import TabsNavigator from "./(tabs)/TabsNavigator";
import { useUser } from '@clerk/clerk-expo';
import { useOnboardingStatus } from '../app/(onboarding)/components/useOnboardingStatus';
// Removed MedicationProvider and useMedications

function MainApp() {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const { isOnboarded, loading } = useOnboardingStatus();
  const { tab } = useLocalSearchParams();

  // Show loading while Clerk is loading
  if (!isLoaded) {
    return <LoadingScreen message="Loading..." />;
  }

  // If not signed in, redirect to login immediately
  if (!isSignedIn) {
    return <Redirect href="/(auth)/welcome" />;
  }

  // If signed in but onboarding status is still loading, show loading
  if (loading) {
    return <LoadingScreen message="Loading..." />;
  }

  // If signed in but onboarding not completed, redirect to onboarding
  if (!isOnboarded) {
    return <Redirect href="/(onboarding)/choice-screen" />;
  }

  // If signed in and onboarding completed, show the tab navigator
  return <TabsNavigator initialTab={tab as string} />;
}

export default function Index() {
  return <MainApp />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    paddingHorizontal: 24,
  },
  loadingText: {
    fontSize: 18,
    color: "#6c757d",
  },
});

