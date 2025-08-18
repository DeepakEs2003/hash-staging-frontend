import { Ionicons } from '@expo/vector-icons';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Switch, Text, View, TouchableOpacity } from 'react-native';
import OnboardingLayout from './components/OnboardingLayout';
import { useOnboarding } from './components/OnboardingContext';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import AddMedicationModal from '@/components/medications-tab/AddMedicationModal';
import MedicationsHeader from '@/components/medications-tab/MedicationsHeader';
import { medicationService } from '../../services/medication-service';
import { Medication } from '../../types/analysis';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';

export default function OnboardingScreen7() {
  const { user } = useUser();
  const { MedicationTracking, setMedicationTracking } = useOnboarding();
  // Medication list state (copied from Medicine.tsx)
  const [medications, setMedications] = useState<Medication[]>([]);
  // Loading state for initial fetch (for Next button)
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [expanded, setExpanded] = useState<{ [id: string]: boolean }>({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMedication, setEditingMedication] = useState<Medication | null>(null);

  // Fetch medications from backend on component mount
  useEffect(() => {
    if (user?.id) {
      fetchMedications();
    }
  }, [user?.id]);

  const fetchMedications = async () => {
    try {
      setLoading(true);
      if (!user?.primaryEmailAddress?.emailAddress) {
        Alert.alert('Error', 'User not authenticated');
        setLoading(false);
        return;
      }
      const data = await medicationService.getMedications(user.primaryEmailAddress.emailAddress);
      setMedications(data);
    } catch (error) {
      Alert.alert('Error', 'Failed to load medications');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id: string) => {
    setDeleteId(id);
    setShowDialog(true);
  };

  const confirmDelete = async () => {
    try {
      if (!user?.primaryEmailAddress?.emailAddress) {
        Alert.alert('Error', 'User not authenticated');
        return;
      }
      await medicationService.deleteMedication(user.primaryEmailAddress.emailAddress, deleteId!);
      setMedications(medications.filter((m) => m.id !== deleteId));
      setShowDialog(false);
      setDeleteId(null);
    } catch (error) {
      Alert.alert('Error', 'Failed to delete medication');
    }
  };

  const cancelDelete = () => {
    setShowDialog(false);
    setDeleteId(null);
  };

  const handleEdit = (id: string) => {
    const med = medications.find((m) => m.id === id);
    if (med) {
      setEditingMedication(med);
      setShowAddModal(true);
    }
  };

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddMedication = async (medicationData: {
    id?: string;
    name: string;
    dosage: string;
    frequency: string;
    timeOfDay: string[];
    notes: string;
  }) => {
    try {
      if (!user?.primaryEmailAddress?.emailAddress) {
        Alert.alert('Error', 'User not authenticated');
        return;
      }
      let newMedication: Medication;
      if (editingMedication) {
        // Update
        newMedication = await medicationService.updateMedication(user.primaryEmailAddress.emailAddress, {
          id: editingMedication.id,
          ...medicationData,
        });
        setMedications((prev) => prev.map((m) => (m.id === newMedication.id ? newMedication : m)));
      } else {
        // Add
        newMedication = await medicationService.addMedication(user.primaryEmailAddress.emailAddress, medicationData);
        setMedications((prev) => [newMedication, ...prev]);
      }
      setShowAddModal(false);
      setEditingMedication(null);
    } catch (error) {
      Alert.alert('Error', 'Failed to save medication');
    }
  };

  const renderMedication = ({ item }: { item: Medication }) => {
    const isLong = item.name.length > 28;
    const isExpanded = expanded[item.id];
    const displayName = isLong && !isExpanded
      ? item.name.slice(0, 28) + '...'
      : item.name;
    return (
      <View style={styles.cardWrapper}>
        <View style={{ flex: 1 }}>
          {/* Title and icons row */}
          <View style={styles.titleRow}>
            <View style={styles.nameOnly}>
              <Text
                style={styles.medicationName}
                numberOfLines={isExpanded ? 3 : 1}
                ellipsizeMode="tail"
              >
                {displayName}
              </Text>
            </View>
            <View style={styles.iconRow}>
              {isLong && (
                <TouchableOpacity onPress={() => toggleExpand(item.id)} style={styles.caretBtn}>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#2A9D8F"
                  />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => handleEdit(item.id)} style={styles.iconBtn}>
                <MaterialIcons name="edit" size={22} color="#2A9D8F" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.iconBtn}>
                <Ionicons name="trash-outline" size={22} color="#FF4B2B" />
              </TouchableOpacity>
            </View>
          </View>
          {/* Stack dose, frequency, time, and notes vertically */}
          <Text style={styles.medicationDose} numberOfLines={2}>
            {item.dosage && !item.dosage.trim().toLowerCase().endsWith('mg') ? `${item.dosage} mg` : item.dosage}
          </Text>
          <Text style={styles.medicationFrequency}>{item.frequency}</Text>
          {item.timeOfDay && (
            <View style={styles.timeRow}>
              <Ionicons name="time-outline" size={16} color="#888" style={{ marginRight: 4 }} />
              <Text style={styles.timeText} numberOfLines={1} ellipsizeMode="tail">
                {Array.isArray(item.timeOfDay) ? item.timeOfDay.join(', ') : item.timeOfDay}
              </Text>
            </View>
          )}
          {item.notes ? (
            <Text style={styles.medicationNotes}>{item.notes}</Text>
          ) : null}
        </View>
      </View>
    );
  };

  // Empty state component
  const EmptyState = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <MaterialCommunityIcons 
          name="pill" 
          size={60} 
          color="#2A9D8F" 
        />
      </View>
      <Text style={styles.emptyTitle}>No Medications Yet</Text>
      <Text style={styles.emptyDescription}>
        Start tracking your medications to get personalized insights and reminders.
      </Text>
      <TouchableOpacity 
        style={styles.emptyAddButton}
        onPress={() => setShowAddModal(true)}
      >
        <MaterialCommunityIcons 
          name="plus" 
          size={24} 
          color="#fff" 
        />
        <Text style={styles.emptyAddButtonText}>Add Your First Medication</Text>
      </TouchableOpacity>
    </View>
  );

  const handleNext = useCallback(async () => {
    // Always POST, do not skip if no change
    const userEmail = user?.primaryEmailAddress?.emailAddress;
    if (!userEmail) {
      alert('User email not found');
      return;
    }
    // Save to context
    setMedicationTracking('true'); // Always set to 'true' by default
    // Save to backend
    try {
      console.log('Making POST request to /api/screen7 with:', {
        MedicationTracking: 'true', // Always send 'true'
        user_id: userEmail,
      });
      const response = await fetch('https://hash-backend-eight.vercel.app/api/screen7', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          medicationtracking: 'true', // Always send 'true' (lowercase, matches backend)
          user_id: userEmail,
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to save data');
      }
      console.log('POST request successful, navigating to next screen.');
      router.push('/(onboarding)/screen8'); // Go to screen8 for medication management
    } catch (error: any) {
      alert('Error saving data: ' + error.message);
      console.log('POST request failed:', error);
    }
  }, [user, MedicationTracking, setMedicationTracking]);

  const handleBack = useCallback(() => {
    router.push('/(onboarding)/screen6');
  }, []);

  const handleMedicationToggle = useCallback((value: boolean) => {
    setMedicationTracking(value ? 'true' : 'false');
  }, [setMedicationTracking]);

  return (
    <OnboardingLayout
      title="Medication Tracking"
      subtitle="We'll use this to personalize your experience"
      screenNumber={7}
      buttonText="Next"
      isButtonActive={!loading}
      onButtonPress={handleNext}
      onBackPress={handleBack}
      loading={loading}
    >
      <MedicationsHeader onAdd={() => setShowAddModal(true)} />
      <View style={{ flex: 1 }}>
        {medications.length === 0 ? (
          <EmptyState />
        ) : (
          <FlatList
            data={medications}
            keyExtractor={(item) => item.id}
            renderItem={renderMedication}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={true}
            refreshing={loading}
            onRefresh={fetchMedications}
          />
        )}
      </View>
      <ConfirmationDialog
        visible={showDialog}
        title="Delete Medication"
        message="Are you sure you want to delete this medication?"
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
        confirmType="danger"
      />
      <AddMedicationModal
        visible={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingMedication(null);
        }}
        onSave={handleAddMedication}
        medication={editingMedication}
      />
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    width: '100%',
    gap: 20,
  },
  card: {
    backgroundColor: '#F5F5DC',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#524500',
    flex: 1,
    marginRight: 16,
  },
  cardDescription: {
    fontSize: 14,
    color: '#7D7562',
    lineHeight: 20,
  },
  benefitsList: {
    marginTop: 8,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  benefitText: {
    fontSize: 14,
    color: '#7D7562',
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
  },
  // New styles for medication list
  listContent: {
    padding: 16,
    gap: 12,
  },
  cardWrapper: {
    backgroundColor: '#F5F5DC',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  nameOnly: {
    flex: 1,
  },
  medicationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#002B20',
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  caretBtn: {
    padding: 4,
  },
  iconBtn: {
    padding: 4,
  },
  medicationDose: {
    fontSize: 14,
    color: '#002B20',
    marginBottom: 4,
  },
  medicationFrequency: {
    fontSize: 14,
    color: '#002B20',
    marginBottom: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  timeText: {
    fontSize: 14,
    color: '#002B20',
  },
  medicationNotes: {
    fontSize: 14,
    color: '#002B20',
    marginTop: 4,
  },
  // New styles for empty state
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F5F5F5',
  },
  emptyIconContainer: {
    backgroundColor: '#E0F0E0',
    borderRadius: 30,
    padding: 15,
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 25,
    lineHeight: 22,
  },
  emptyAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A9D8F',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 25,
    elevation: 3,
  },
  emptyAddButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
}); 