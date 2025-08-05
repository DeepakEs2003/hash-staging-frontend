import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '@clerk/clerk-expo';

interface FamilyMember {
  id: string;
  name: string;
  relationship: string;
  age?: string;
}

interface FamilyMemberSelectorProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (member: FamilyMember | null) => void;
}

const FamilyMemberSelector: React.FC<FamilyMemberSelectorProps> = ({
  visible,
  onClose,
  onSelect,
}) => {
  const { user } = useUser();
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(false);

  console.log('🎯 FamilyMemberSelector rendered with visible:', visible);

  // Fetch family members from backend
  const fetchFamilyMembers = async () => {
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
  };

  useEffect(() => {
    if (visible) {
      fetchFamilyMembers();
    }
  }, [visible]);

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
      case 'spouse': return '#FF6B9D';
      case 'daughter': return '#FF9F43';
      case 'son': return '#54A0FF';
      case 'father': return '#5F27CD';
      case 'mother': return '#FF6B6B';
      case 'sister': return '#FF9F43';
      case 'brother': return '#54A0FF';
      case 'partner': return '#FF6B9D';
      case 'friend': return '#10AC84';
      case 'custom': return '#FF5A1F';
      default: return '#FF5A1F';
    }
  };

  const handleSelectMember = (member: FamilyMember | null) => {
    onSelect(member);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Family Member</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#7D7562" />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.modalSubtitle}>
            Choose who this meal is for to get personalized nutrition insights
          </Text>

          <ScrollView style={styles.membersList} showsVerticalScrollIndicator={false}>
            {/* "Me" option - always first */}
            <TouchableOpacity
              style={styles.memberCard}
              onPress={() => handleSelectMember(null)}
            >
              <View style={styles.memberContent}>
                <View style={[styles.avatar, { backgroundColor: '#FF5A1F' }]}>
                  <Ionicons name="person" size={20} color="#FFFFFF" />
                </View>
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>Me</Text>
                  <Text style={styles.memberRelationship}>Primary User</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#7D7562" />
            </TouchableOpacity>

            {/* Family members */}
            {familyMembers.map((member) => (
              <TouchableOpacity
                key={member.id}
                style={styles.memberCard}
                onPress={() => handleSelectMember(member)}
              >
                <View style={styles.memberContent}>
                  <View style={[styles.avatar, { backgroundColor: getRelationshipColor(member.relationship) }]}>
                    <Ionicons 
                      name={getRelationshipIcon(member.relationship)} 
                      size={20} 
                      color="#FFFFFF" 
                    />
                  </View>
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>{member.name}</Text>
                    <Text style={[styles.memberRelationship, { color: getRelationshipColor(member.relationship) }]}>
                      {member.relationship}
                    </Text>
                    {member.age && (
                      <Text style={styles.memberAge}>{member.age} years old</Text>
                    )}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#7D7562" />
              </TouchableOpacity>
            ))}

            {familyMembers.length === 0 && !loading && (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color="#7D7562" />
                <Text style={styles.emptyStateTitle}>No Family Members</Text>
                <Text style={styles.emptyStateSubtitle}>
                  You can add family members in the onboarding process to get personalized insights for everyone.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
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
  modalSubtitle: {
    fontSize: 14,
    color: '#7D7562',
    paddingHorizontal: 20,
    paddingBottom: 16,
    lineHeight: 20,
  },
  membersList: {
    paddingHorizontal: 20,
  },
  memberCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  memberContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#524500',
    marginBottom: 2,
  },
  memberRelationship: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  memberAge: {
    fontSize: 12,
    color: '#7D7562',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#524500',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: '#7D7562',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default FamilyMemberSelector; 