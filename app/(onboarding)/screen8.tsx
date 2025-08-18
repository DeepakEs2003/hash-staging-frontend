import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useCallback, useState, useEffect } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, ScrollView, Alert, Modal } from 'react-native';
import OnboardingLayout from './components/OnboardingLayout';
import { useUser } from '@clerk/clerk-expo';

interface FamilyMember {
  id: string;
  name: string;
  relationship: string;
  age?: string;
}

export default function OnboardingScreen8() {
  const { user } = useUser();
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);

  const [newMember, setNewMember] = useState({
    name: '',
    relationship: '',
    age: ''
  });

  const [showAddForm, setShowAddForm] = useState(false);

  // Fetch family members from backend
  const fetchFamilyMembers = useCallback(async () => {
    if (!user?.primaryEmailAddress?.emailAddress) return;
    
    try {
      setLoading(true);
      const response = await fetch(
        `https://hash-backend-eight.vercel.app/api/screen8?user_id=${encodeURIComponent(user.primaryEmailAddress.emailAddress)}`
      );
      
      if (response.ok) {
        const data = await response.json();
        setFamilyMembers(data.map((member: any) => ({
          id: member.id.toString(),
          name: member.name,
          relationship: member.relationship,
          age: member.age ? member.age.toString() : undefined
        })));
      } else {
        console.error('Failed to fetch family members');
      }
    } catch (error) {
      console.error('Error fetching family members:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.primaryEmailAddress?.emailAddress]);

  // Load family members on component mount
  useEffect(() => {
    fetchFamilyMembers();
  }, [fetchFamilyMembers]);

  const handleDone = useCallback(async () => {
    // Save family members to backend before navigating
    try {
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      if (!userEmail) {
        Alert.alert('Error', 'User email not found');
        return;
      }

      // If there are family members, save them
      if (familyMembers.length > 0) {
        console.log('Saving family members to backend...');
        // Family members are already saved individually, so we can just navigate
      }
      
      router.push('/(onboarding)/screen9');
    } catch (error) {
      console.error('Error saving family members:', error);
      Alert.alert('Error', 'Failed to save family members');
    }
  }, [familyMembers, user?.primaryEmailAddress?.emailAddress]);

  const handleBack = useCallback(() => {
    router.push('/(onboarding)/screen7');
  }, []);

  const handleRemoveMember = useCallback(async (id: string) => {
    Alert.alert(
      'Remove Family Member',
      'Are you sure you want to remove this family member?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            try {
              const userEmail = user?.primaryEmailAddress?.emailAddress;
              if (!userEmail) {
                Alert.alert('Error', 'User email not found');
                return;
              }

              const response = await fetch(
                `https://hash-backend-eight.vercel.app/api/screen8?id=${id}&user_id=${encodeURIComponent(userEmail)}`,
                { method: 'DELETE' }
              );

              if (response.ok) {
                setFamilyMembers(prev => prev.filter(member => member.id !== id));
                console.log('Family member removed successfully');
              } else {
                console.error('Failed to remove family member');
                Alert.alert('Error', 'Failed to remove family member');
              }
            } catch (error) {
              console.error('Error removing family member:', error);
              Alert.alert('Error', 'Failed to remove family member');
            }
          }
        }
      ]
    );
  }, [user?.primaryEmailAddress?.emailAddress]);

  const handleAddMember = useCallback(async () => {
    if (newMember.name.trim() && newMember.relationship.trim()) {
      try {
        const userEmail = user?.primaryEmailAddress?.emailAddress;
        if (!userEmail) {
          Alert.alert('Error', 'User email not found');
          return;
        }

        const response = await fetch('https://hash-backend-eight.vercel.app/api/screen8', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            user_id: userEmail,
            name: newMember.name.trim(),
            relationship: newMember.relationship.trim(),
            age: newMember.age ? parseInt(newMember.age) : null
          }),
        });

        if (response.ok) {
          const result = await response.json();
          const newFamilyMember: FamilyMember = {
            id: result.data.id.toString(),
            name: result.data.name,
            relationship: result.data.relationship,
            age: result.data.age ? result.data.age.toString() : undefined
          };
          
          setFamilyMembers(prev => [...prev, newFamilyMember]);
          setNewMember({
            name: '',
            relationship: '',
            age: ''
          });
          setShowAddForm(false);
          console.log('Family member added successfully');
        } else {
          console.error('Failed to add family member');
          Alert.alert('Error', 'Failed to add family member');
        }
      } catch (error) {
        console.error('Error adding family member:', error);
        Alert.alert('Error', 'Failed to add family member');
      }
    } else {
      Alert.alert('Missing Information', 'Please enter at least a name and relationship.');
    }
  }, [newMember, user?.primaryEmailAddress?.emailAddress]);

  const relationshipOptions = [
    'Spouse', 'Daughter', 'Son', 'Father', 'Mother', 
    'Sister', 'Brother', 'Partner', 'Friend', 'Custom'
  ];

  const [showRelationshipPicker, setShowRelationshipPicker] = useState(false);
  const [showCustomRelationship, setShowCustomRelationship] = useState(false);

  const getRelationshipIcon = (relationship: string) => {
    switch (relationship.toLowerCase()) {
      case 'spouse': return 'heart';
      case 'daughter': return 'female';
      case 'son': return 'male';
      case 'father': return 'male';
      case 'mother': return 'female';
      case 'sister': return 'female';
      case 'brother': return 'male';
      case 'partner': return 'heart';
      case 'friend': return 'people';
      case 'custom': return 'create';
      default: return 'person';
    }
  };

  const getRelationshipColor = (relationship: string) => {
    switch (relationship.toLowerCase()) {
      case 'spouse': return '#2A9D8F';
      case 'daughter': return '#2A9D8F';
      case 'son': return '#2A9D8F';
      case 'father': return '#2A9D8F';
      case 'mother': return '#2A9D8F';
      case 'sister': return '#2A9D8F';
      case 'brother': return '#2A9D8F';
      case 'partner': return '#2A9D8F';
      case 'friend': return '#2A9D8F';
      case 'custom': return '#2A9D8F';
      default: return '#2A9D8F';
    }
  };

  return (
    <OnboardingLayout
      title="Your Family Circle"
      subtitle="Add family members to get personalized nutrition insights for everyone"
      screenNumber={8}
      buttonText="Done"
      isButtonActive={!loading}
      onButtonPress={handleDone}
      onBackPress={handleBack}
      loading={loading}
    >
      <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.heroIcon}>
            <Ionicons name="people-circle" size={40} color="#2A9D8F" />
          </View>
          <Text style={styles.heroTitle}>Family Nutrition</Text>
          <Text style={styles.heroSubtitle}>
            Track nutrition for your entire family. Get personalized insights based on age, dietary needs, and preferences.
          </Text>
        </View>

        {/* Family Members Grid */}
        {familyMembers.length > 0 && (
          <View style={styles.membersSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Family Members</Text>
              <Text style={styles.memberCount}>{familyMembers.length} members</Text>
            </View>
            
            <View style={styles.membersGrid}>
              {familyMembers.map((member) => (
                <View key={member.id} style={styles.memberCard}>
                  <View style={styles.memberHeader}>
                    <View style={[styles.avatar, { backgroundColor: getRelationshipColor(member.relationship) }]}>
                      <Ionicons 
                        name={getRelationshipIcon(member.relationship)} 
                        size={20} 
                        color="#FFFFFF" 
                      />
                    </View>
                    <TouchableOpacity
                      onPress={() => handleRemoveMember(member.id)}
                      style={styles.removeButton}
                    >
                      <Ionicons name="close-circle" size={18} color="#2A9D8F" />
                    </TouchableOpacity>
                  </View>
                  
                  <Text style={styles.memberName}>{member.name}</Text>
                  <Text style={[styles.memberRelationship, { color: getRelationshipColor(member.relationship) }]}>
                    {member.relationship}
                  </Text>
                  
                  {member.age && (
                    <View style={styles.memberDetail}>
                      <Ionicons name="calendar" size={14} color="#002B20" />
                      <Text style={styles.memberDetailText}>{member.age} years</Text>
                    </View>
                  )}
                  
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Add Member Section */}
        <View style={styles.addMemberSection}>
          {!showAddForm ? (
            <TouchableOpacity
              style={styles.addCard}
              onPress={() => setShowAddForm(true)}
              activeOpacity={0.8}
            >
              <View style={styles.addCardContent}>
                <View style={styles.addIcon}>
                  <Ionicons name="add" size={24} color="#FFFFFF" />
                </View>
                <Text style={styles.addCardTitle}>Add Family Member</Text>
                <Text style={styles.addCardSubtitle}>Include everyone in your nutrition journey</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.formCard}>
              <View style={styles.formHeader}>
                <Text style={styles.formTitle}>New Family Member</Text>
                <TouchableOpacity
                  onPress={() => {
                    setShowAddForm(false);
                    setNewMember({
                      name: '',
                      relationship: '',
                      age: ''
                    });
                  }}
                >
                  <Ionicons name="close" size={24} color="#002B20" />
                </TouchableOpacity>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter name"
                  placeholderTextColor="#002B20"
                  value={newMember.name}
                  onChangeText={(text) => setNewMember(prev => ({ ...prev, name: text }))}
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Relationship</Text>
                <TouchableOpacity
                  style={styles.relationshipButton}
                  onPress={() => setShowRelationshipPicker(true)}
                >
                  <Text style={[styles.relationshipText, !newMember.relationship && styles.placeholderText]}>
                    {newMember.relationship || 'Select relationship'}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color="#002B20" />
                </TouchableOpacity>
              </View>
              
              <View style={styles.inputRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Age (optional)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Age"
                    placeholderTextColor="#002B20"
                    value={newMember.age}
                    onChangeText={(text) => setNewMember(prev => ({ ...prev, age: text }))}
                    keyboardType="numeric"
                  />
                </View>
              </View>
              
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleAddMember}
              >
                <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                <Text style={styles.saveButtonText}>Add Member</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Relationship Picker Modal */}
        <Modal
          visible={showRelationshipPicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowRelationshipPicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Relationship</Text>
                <TouchableOpacity
                  onPress={() => setShowRelationshipPicker(false)}
                  style={styles.closeButton}
                >
                  <Ionicons name="close" size={24} color="#002B20" />
                </TouchableOpacity>
              </View>
              
              <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                {relationshipOptions.map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={styles.modalOptionItem}
                    onPress={() => {
                      if (option === 'Custom') {
                        setShowCustomRelationship(true);
                        setShowRelationshipPicker(false);
                      } else {
                        setNewMember(prev => ({ ...prev, relationship: option }));
                        setShowRelationshipPicker(false);
                      }
                    }}
                  >
                    <View style={styles.modalOptionContent}>
                      <View style={[styles.modalOptionIcon, { backgroundColor: getRelationshipColor(option) }]}>
                        <Ionicons 
                          name={getRelationshipIcon(option)} 
                          size={20} 
                          color="#FFFFFF" 
                        />
                      </View>
                      <Text style={styles.modalOptionText}>{option}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#002B20" />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Custom Relationship Modal */}
        <Modal
          visible={showCustomRelationship}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowCustomRelationship(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Custom Relationship</Text>
                <TouchableOpacity
                  onPress={() => {
                    setShowCustomRelationship(false);
                    setNewMember(prev => ({ ...prev, relationship: '' }));
                  }}
                  style={styles.closeButton}
                >
                  <Ionicons name="close" size={24} color="#002B20" />
                </TouchableOpacity>
              </View>
              
              <View style={styles.customModalContent}>
                <Text style={styles.customModalLabel}>Enter your custom relationship:</Text>
                <TextInput
                  style={styles.customModalInput}
                  placeholder="e.g., Best friend, Co-worker, Mentor"
                  placeholderTextColor="#002B20"
                  value={newMember.relationship}
                  onChangeText={(text) => setNewMember(prev => ({ ...prev, relationship: text }))}
                  autoFocus={true}
                />
                
                <View style={styles.customModalButtons}>
                  <TouchableOpacity
                    style={styles.customModalCancelButton}
                    onPress={() => {
                      setShowCustomRelationship(false);
                      setNewMember(prev => ({ ...prev, relationship: '' }));
                    }}
                  >
                    <Text style={styles.customModalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.customModalConfirmButton}
                    onPress={() => {
                      if (newMember.relationship.trim()) {
                        setShowCustomRelationship(false);
                      }
                    }}
                  >
                    <Text style={styles.customModalConfirmText}>Confirm</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    width: '100%',
    gap: 24,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    paddingHorizontal: 24,
  },
  heroIcon: {
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#524500',
    marginBottom: 8,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 16,
    color: '#7D7562',
    textAlign: 'center',
    lineHeight: 22,
  },
  membersSection: {
    width: '100%',
    marginTop: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#524500',
  },
  memberCount: {
    fontSize: 14,
    color: '#7D7562',
    fontWeight: '500',
  },
  membersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    width: '48%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  memberHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButton: {
    padding: 2,
  },
  memberName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#524500',
    marginBottom: 4,
  },
  memberRelationship: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  memberDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  memberDetailText: {
    fontSize: 12,
    color: '#7D7562',
  },
  restrictionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  restrictionText: {
    fontSize: 10,
    color: '#2A9D8F',
    fontWeight: '500',
  },
  addCard: {
    backgroundColor: '#F0F0F0',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#2A9D8F',
    borderStyle: 'dashed',
    padding: 24,
  },
  addCardContent: {
    alignItems: 'center',
    gap: 12,
  },
  addIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2A9D8F',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#524500',
  },
  addCardSubtitle: {
    fontSize: 14,
    color: '#7D7562',
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#524500',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#524500',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#524500',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  relationshipButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  relationshipText: {
    fontSize: 16,
    color: '#524500',
  },
  placeholderText: {
    color: '#7D7562',
  },
  relationshipOptions: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    maxHeight: 200,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  optionsScroll: {
    paddingVertical: 8,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  optionText: {
    fontSize: 16,
    color: '#524500',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF5A1F',
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
    marginTop: 8,
  },
  saveButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  customRelationshipContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  customButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  cancelCustomButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F5F5DC',
    alignItems: 'center',
  },
  cancelCustomButtonText: {
    fontSize: 16,
    color: '#7D7562',
    fontWeight: '500',
  },
  confirmCustomButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#FF5A1F',
    alignItems: 'center',
  },
  confirmCustomButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#524500',
  },
  closeButton: {
    padding: 4,
  },
  modalScroll: {
    paddingHorizontal: 20,
  },
  modalOptionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  modalOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOptionText: {
    fontSize: 16,
    color: '#524500',
    fontWeight: '500',
  },
  // Custom Modal Styles
  customModalContent: {
    padding: 20,
  },
  customModalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#524500',
    marginBottom: 12,
  },
  customModalInput: {
    backgroundColor: '#F0F0F0',
    borderWidth: 1,
    borderColor: '#F0F0F0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#002B20',
    marginBottom: 20,
  },
  customModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  customModalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F5F5DC',
    alignItems: 'center',
  },
  customModalCancelText: {
    fontSize: 16,
    color: '#7D7562',
    fontWeight: '500',
  },
  customModalConfirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#FF5A1F',
    alignItems: 'center',
  },
  customModalConfirmText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  addMemberSection: {
    marginTop: 24,
  },
}); 