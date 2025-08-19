import ConfirmationDialog from '@/components/ConfirmationDialog';
import SettingsHeader from '@/components/settings-tab/SettingsHeader';
import ProfileEditScreen from '@/components/settings-tab/profile-edit';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import React, { useState, useEffect } from 'react';
import { Alert, Image, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, ActivityIndicator, RefreshControl } from 'react-native';
import { useOnboardingDataContext } from '@/app/(onboarding)/components/OnboardingDataContext';
import { useFocusEffect } from '@react-navigation/native';
import { deleteAccountService } from '@/services/deleteAccountService';

// Utility function to clear onboarding status
const clearOnboardingStatus = async (userId: string) => {
  try {
    const onboardingKey = `onboarding_completed_${userId}`;
    await SecureStore.deleteItemAsync(onboardingKey);
    console.log('[Settings] Onboarding status cleared for user:', userId);
  } catch (error) {
    console.error('[Settings] Error clearing onboarding status:', error);
  }
};

// Utility function to fetch onboarding data
const fetchOnboardingData = async (userEmail: string) => {
  try {
    console.log('[Settings] Fetching onboarding data for user:', userEmail);
    
    // Replace with your actual API endpoint
    const response = await fetch(`https://hash-backend-eight.vercel.app/api/onboarding-data?user_id=${encodeURIComponent(userEmail)}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('[Settings] Onboarding data fetched successfully:', data);
    return data;
  } catch (error) {
    console.error('[Settings] Error fetching onboarding data:', error);
    throw error;
  }
};

export default function SettingsScreen() {
  const { signOut, userId } = useAuth();
  const { user } = useUser();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showSignOutDialog, setShowSignOutDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const { onboardingData, loading, isInitialized, refetch, forceRefresh } = useOnboardingDataContext();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const userEmail = user?.emailAddresses?.[0]?.emailAddress;
        if (userEmail) {
          await fetchOnboardingData(userEmail);
        }
      } catch (error) {
        console.error('[Settings] Error fetching onboarding data on mount:', error);
      }
    };

    fetchData();
  }, [user]);

  // Additional effect to refetch data when context is initialized but data is still loading
  useEffect(() => {
    if (isInitialized && !loading && !onboardingData && user?.emailAddresses?.[0]?.emailAddress) {
      console.log('[Settings] Context initialized but no data, attempting to refetch...');
      forceRefresh();
    }
  }, [isInitialized, loading, onboardingData, user?.emailAddresses?.[0]?.emailAddress, forceRefresh]);

  // Focus effect to refresh data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      console.log('[Settings] Screen focused, checking if data needs refresh...');
      
      // If we don't have data and onboarding is completed, try to fetch
      if (!onboardingData && !loading && user?.emailAddresses?.[0]?.emailAddress) {
        console.log('[Settings] No data available on focus, attempting to fetch...');
        forceRefresh();
      }
    }, [onboardingData, loading, user?.emailAddresses?.[0]?.emailAddress, forceRefresh])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } catch (error) {
      console.error('[Settings] Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      // Clear onboarding status first
      if (userId) {
        await clearOnboardingStatus(userId);
      }
      // Sign out from Clerk
      await signOut();
      // Wait for dialog exit animation before navigating
      setTimeout(() => {
        router.replace('/(auth)/welcome');
      }, 200);
    } catch (error) {
      console.error('[Settings] Error signing out:', error);
      Alert.alert('Error', 'Failed to sign out. Please try again.');
    } finally {
      setIsSigningOut(false);
      setShowSignOutDialog(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    try {
      console.log('[Settings] Starting account deletion process...');
      
      // Get user email for backend deletion
      const userEmail = user?.emailAddresses?.[0]?.emailAddress;
      if (!userEmail) {
        throw new Error('User email not found');
      }

      // First, delete data from backend
      console.log('[Settings] Deleting data from backend...');
      const deleteResult = await deleteAccountService.deleteAccount(userEmail);
      
      // Check if backend deletion was successful
      if (!deleteAccountService.isDeletionSuccessful(deleteResult)) {
        const errorMessage = deleteAccountService.getErrorMessage(deleteResult);
        console.warn('[Settings] Backend deletion had issues:', errorMessage);
        // Show warning but continue with Clerk deletion
        Alert.alert(
          'Warning', 
          'Some data could not be deleted from our servers, but your account will still be deleted. Please contact support if you need assistance.',
          [{ text: 'Continue', style: 'default' }]
        );
      } else {
        console.log('[Settings] Backend deletion successful:', deleteResult.deletedTables);
      }

      // Then delete from Clerk
      console.log('[Settings] Deleting account from Clerk...');
      await user?.delete();
      
      console.log('[Settings] Account deletion completed successfully');
      
      // Wait for dialog exit animation before navigating
      setTimeout(() => {
        router.replace('/(auth)/welcome');
      }, 200);
    } catch (error) {
      console.error('[Settings] Error deleting account:', error);
      Alert.alert(
        'Error', 
        `Failed to delete account: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`
      );
    } finally {
      setIsDeletingAccount(false);
      setShowDeleteDialog(false);
    }
  };

  // Helper function to get display name
  const getDisplayName = () => {
    if (loading) {
      return <ActivityIndicator size="small" color="#2A9D8F" />;
    }
    
    if (onboardingData?.screen1?.FirstName || onboardingData?.screen1?.LastName) {
      return `${onboardingData.screen1.FirstName || ''} ${onboardingData.screen1.LastName || ''}`.trim();
    }
    
    if (user?.fullName) {
      return user.fullName;
    }
    
    return 'Not Found';
  };

  // Debug: Log onboarding data
  useEffect(() => {
    if (onboardingData) {
      console.log('[Settings] Onboarding data received:', onboardingData);
      console.log('[Settings] Phone number from DB:', onboardingData.screen1?.PhoneNumber);
      console.log('[Settings] Full screen1 data:', onboardingData.screen1);
    }
  }, [onboardingData]);

  // Helper function to get nutrition goal
  const getNutritionGoal = () => {
    if (loading) {
      return <ActivityIndicator size="small" color="#2A9D8F" />;
    }
    
    if (onboardingData?.screen6?.custom_goal?.toLowerCase() === 'yes' && onboardingData?.screen6?.custom_note) {
      return onboardingData.screen6.custom_note;
    }
    
    if (onboardingData?.screen6?.nutrition_goal) {
      return onboardingData.screen6.nutrition_goal;
    }
    
    return 'N/A';
  };

  // Helper function to get height
  const getHeight = () => {
    if (loading) {
      return <ActivityIndicator size="small" color="#2A9D8F" />;
    }
    
    if (onboardingData?.screen4 && onboardingData.screen4.height_ft && onboardingData.screen4.height_inches) {
      return `${onboardingData.screen4.height_ft}ft ${onboardingData.screen4.height_inches}in`;
    }
    
    if (onboardingData?.screen4 && onboardingData.screen4.height_cm) {
      return `${onboardingData.screen4.height_cm} cm`;
    }
    
    return 'N/A';
  };

  // Helper function to get weight
  const getWeight = () => {
    if (loading) {
      return <ActivityIndicator size="small" color="#2A9D8F" />;
    }
    
    if (onboardingData?.screen4 && onboardingData.screen4.weight_kg) {
      return `${onboardingData.screen4.weight_kg} Kg`;
    }
    
    if (onboardingData?.screen4 && onboardingData.screen4.weight_lb) {
      return `${onboardingData.screen4.weight_lb} lb`;
    }
    
    return 'N/A';
  };

  // Helper function to get age
  const getAge = () => {
    if (loading) {
      return <ActivityIndicator size="small" color="#2A9D8F" />;
    }
    
    if (onboardingData?.screen3?.age) {
      return `${onboardingData.screen3.age} Years`;
    }
    
    return 'N/A';
  };

  // Helper function to get phone number
  const getPhoneNumber = () => {
    console.log('[Settings] getPhoneNumber called');
    console.log('[Settings] loading:', loading);
    console.log('[Settings] onboardingData:', onboardingData);
    console.log('[Settings] onboardingData?.screen1:', onboardingData?.screen1);
    console.log('[Settings] onboardingData?.screen1?.PhoneNumber:', onboardingData?.screen1?.PhoneNumber);
    
    if (loading) {
      console.log('[Settings] Returning loading indicator');
      return <ActivityIndicator size="small" color="#2A9D8F" />;
    }
    
    if (onboardingData?.screen1?.PhoneNumber) {
      console.log('[Settings] Returning DB phone:', onboardingData.screen1.PhoneNumber);
      return onboardingData.screen1.PhoneNumber;
    }
    
    if (user?.phoneNumbers?.[0]?.phoneNumber) {
      console.log('[Settings] Returning Clerk phone:', user.phoneNumbers[0].phoneNumber);
      return user.phoneNumbers[0].phoneNumber;
    }
    
    console.log('[Settings] Returning empty string');
    return '';
  };

  return (
    <View style={styles.container}>
      <SettingsHeader />
      
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: Platform.OS === 'ios' ? 110 : 90 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#2A9D8F']}
            tintColor="#2A9D8F"
          />
        }
      >
        {/* Loading indicator */}
        {loading && !refreshing && (
          <View style={styles.loadingIndicator}>
            <ActivityIndicator size="small" color="#2A9D8F" />
            <Text style={styles.loadingText}>Loading your profile data...</Text>
          </View>
        )}

        {/* Profile Card (scrolls with content) */}
        <View style={styles.profileCard}>
          <View style={styles.profileRow}>
            <TouchableOpacity 
              style={styles.profileImageContainer}
              onPress={() => setShowProfileEdit(true)}
              activeOpacity={0.7}
            >
              <Image
                source={{ uri: user?.imageUrl }}
                style={styles.profileAvatar}
              />
            </TouchableOpacity>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>
                {getDisplayName()}
              </Text>
              <Text style={styles.profilePhone}>
                {getPhoneNumber()}
              </Text>
             
            </View>
            <TouchableOpacity 
              style={styles.profileEditBtn}
              onPress={() => setShowProfileEdit(true)}
              activeOpacity={0.7}
            >
              <MaterialIcons name="edit" size={22} color="#2A9D8F" />
            </TouchableOpacity>
          </View>
          <View style={styles.goalCard}>
            <Ionicons name="medal-outline" size={22} color="#2A9D8F" style={{ marginRight: 8 }} />
            <View>
              <Text style={styles.goalTitle}>
                {getNutritionGoal()}
              </Text>
              <Text style={styles.goalSubtitle}>Nutrition Goal</Text>
            </View>
          </View>
          <View style={styles.chipRow}>
            <View style={styles.chip}>
              <Ionicons name="resize-outline" size={16} color="#2A9D8F" />
              <Text style={styles.chipText}>
                {getHeight()}
              </Text>
            </View>
            <View style={styles.chip}>
              <Ionicons name="barbell-outline" size={16} color="#2A9D8F" />
              <Text style={styles.chipText}>
                {getWeight()}
              </Text>
            </View>
            <View style={styles.chip}>
              <Ionicons name="calendar-outline" size={16} color="#2A9D8F" />
              <Text style={styles.chipText}>
                {getAge()}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <TouchableOpacity 
            style={styles.settingItem} 
            onPress={() => setShowSignOutDialog(true)}
            disabled={isSigningOut}
          >
            <View style={styles.settingContent}>
              <Ionicons name="log-out-outline" size={24} color="#2A9D8F" />
              <View style={styles.settingText}>
                <Text style={styles.settingLabel}>Sign Out</Text>
                <Text style={styles.settingDescription}>
                  Sign out and clear all data
                </Text>
              </View>
            </View>
            <Ionicons 
              name="chevron-forward" 
              size={20} 
              color="#999" 
            />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.settingItem} 
            onPress={() => setShowDeleteDialog(true)}
            disabled={isDeletingAccount}
          >
            <View style={styles.settingContent}>
              <Ionicons name="trash-outline" size={24} color="#FF4B2B" />
              <View style={styles.settingText}>
                <Text style={[styles.settingLabel, { color: '#FF4B2B' }]}>
                  {isDeletingAccount ? 'Deleting Account...' : 'Delete Account'}
                </Text>
                <Text style={styles.settingDescription}>
                  {isDeletingAccount ? 'Please wait while we delete your data' : 'Permanently delete your account'}
                </Text>
              </View>
            </View>
            {isDeletingAccount ? (
              <ActivityIndicator size="small" color="#FF4B2B" />
            ) : (
              <Ionicons 
                name="chevron-forward" 
                size={20} 
                color="#999" 
              />
            )}
          </TouchableOpacity>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App</Text>
          <TouchableOpacity style={styles.settingItem}>
            <View style={styles.settingContent}>
              <Ionicons name="information-circle-outline" size={24} color="#2A9D8F" />
              <View style={styles.settingText}>
                <Text style={styles.settingLabel}>About</Text>
                <Text style={styles.settingDescription}>
                  App version and information
                </Text>
              </View>
            </View>
            <Ionicons 
              name="chevron-forward" 
              size={20} 
              color="#999" 
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingItem}>
            <View style={styles.settingContent}>
              <Ionicons name="shield-checkmark-outline" size={24} color="#2A9D8F" />
              <View style={styles.settingText}>
                <Text style={styles.settingLabel}>Privacy Policy</Text>
                <Text style={styles.settingDescription}>
                  How we protect your data
                </Text>
              </View>
            </View>
            <Ionicons 
              name="chevron-forward" 
              size={20} 
              color="#999" 
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingItem}>
            <View style={styles.settingContent}>
              <Ionicons name="document-text-outline" size={24} color="#2A9D8F" />
              <View style={styles.settingText}>
                <Text style={styles.settingLabel}>Terms of Service</Text>
                <Text style={styles.settingDescription}>
                  App usage terms and conditions
                </Text>
              </View>
            </View>
            <Ionicons 
              name="chevron-forward" 
              size={20} 
              color="#999" 
            />
          </TouchableOpacity>

        </View>
      </ScrollView>

      <ConfirmationDialog
        visible={showSignOutDialog}
        title="Sign Out"
        message="Are you sure you want to sign out? This will clear all your data and you'll need to go through onboarding again."
        confirmText="Sign Out"
        cancelText="Cancel"
        onConfirm={handleSignOut}
        onCancel={() => setShowSignOutDialog(false)}
        confirmType="danger"
      />

      <ConfirmationDialog
        visible={showDeleteDialog}
        title="Delete Account"
        message="Are you sure you want to delete your account? This will permanently remove all your data from our servers and cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDeleteAccount}
        onCancel={() => setShowDeleteDialog(false)}
        confirmType="danger"
        isLoading={isDeletingAccount}
      />

      {/* Profile Edit Screen */}
      {showProfileEdit && (
        <View style={styles.fullScreenModal}>
          <ProfileEditScreen onClose={() => setShowProfileEdit(false)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  profileCard: {
    backgroundColor: '#FFFEFD',
    borderRadius: 15,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F2F2F2',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  profileImageContainer: {
    marginRight: 15,
  },
  profileAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  profilePhone: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  profileEditBtn: {
    padding: 5,
  },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F4F1',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 15,
    marginBottom: 15,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  goalSubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  chipRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 15,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F4F1',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 15,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginLeft: 8,
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F2F2F2',
    backgroundColor: '#FFFEFD',
  },
  settingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    
  },
  settingText: {
    marginLeft: 12,
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  settingDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  loadingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    backgroundColor: '#F0F0F0',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 12,
  },
  loadingText: {
    marginLeft: 10,
    fontSize: 16,
    color: '#666',
  },
  fullScreenModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#F0F0F0',
    zIndex: 1000,
  },
}); 