import ConfirmationDialog from '@/components/ConfirmationDialog';
import AddMedicationModal from '@/components/medications-tab/AddMedicationModal';
import MedicationsHeader from '@/components/medications-tab/MedicationsHeader';
import { useUser } from '@clerk/clerk-expo';
import { Ionicons, MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { medicationService } from '../../services/medication-service';
import { Medication } from '../../types/analysis';
import {
  Alert,
  FlatList,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator
} from 'react-native';


const NAME_CHAR_LIMIT = 28;

export default function MedicineScreen() {
  const { user } = useUser();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [expanded, setExpanded] = useState<{ [id: string]: boolean }>({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMedication, setEditingMedication] = useState<Medication | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchMedications = async () => {
    if (!user?.primaryEmailAddress?.emailAddress) return;
    setLoading(true);
    try {
      const data = await medicationService.getMedications(user.primaryEmailAddress.emailAddress);
      setMedications(data);
    } catch (error) {
      setMedications([]);
      Alert.alert('Error', 'Failed to fetch medications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.primaryEmailAddress?.emailAddress) {
      fetchMedications();
    } else {
      setMedications([]);
      setLoading(false);
    }
  }, [user?.primaryEmailAddress?.emailAddress]);

  useEffect(() => {
    console.log('Medications data:', medications);
  }, [medications]);

  const handleDelete = (id: string) => {
    setDeleteId(id);
    setShowDialog(true);
  };

  const confirmDelete = async () => {
    try {
      setIsDeleting(true);
      await medicationService.deleteMedication(user!.primaryEmailAddress!.emailAddress, deleteId!);
      await fetchMedications();
      setShowDialog(false);
      setDeleteId(null);
    } catch (error) {
      console.error('Error deleting medication:', error);
      Alert.alert('Error', 'Failed to delete medication');
    } finally {
      setIsDeleting(false);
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
      let newMedication: Medication;
      if (editingMedication) {
        console.log('Updating medication with ID:', editingMedication.id);
        // Update
        newMedication = await medicationService.updateMedication(user!.primaryEmailAddress!.emailAddress, {
          id: editingMedication.id, // Use the ID for updating
          ...medicationData,
        });
      } else {
        // Add
        newMedication = await medicationService.addMedication(user!.primaryEmailAddress!.emailAddress, medicationData);
      }
      await fetchMedications();
      setShowAddModal(false);
      setEditingMedication(null);
    } catch (error) {
      console.error('Error saving medication:', error);
      Alert.alert('Error', 'Failed to save medication');
    }
  };

  const renderMedication = ({ item }: { item: Medication }) => {
    const isLong = item.name.length > NAME_CHAR_LIMIT;
    const isExpanded = expanded[item.id];
    const displayName = isLong && !isExpanded
      ? item.name.slice(0, NAME_CHAR_LIMIT) + '...'
      : item.name;
    return (
      <View style={styles.cardWrapper}>
        {/* Header section with medication name and action buttons */}
        <View style={styles.cardHeader}>
          <View style={styles.nameContainer}>
            <View style={styles.medicationIcon}>
              <MaterialCommunityIcons 
                name="pill" 
                size={20} 
                color="#2A9D8F" 
              />
            </View>
            <View style={styles.nameContent}>
              <Text
                style={styles.medicationName}
                numberOfLines={isExpanded ? 3 : 1}
                ellipsizeMode="tail"
              >
                {displayName}
              </Text>
              {isLong && (
                <TouchableOpacity onPress={() => toggleExpand(item.id)} style={styles.expandButton}>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#2A9D8F"
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity onPress={() => handleEdit(item.id)} style={styles.actionButton}>
              <MaterialIcons name="edit" size={20} color="#2A9D8F" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.actionButton}>
              <Ionicons name="trash-outline" size={20} color="#FF4B2B" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Medication details section */}
        <View style={styles.detailsContainer}>
          {/* Dosage and frequency row */}
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Ionicons name="flask-outline" size={16} color="#666" />
              <Text style={styles.detailLabel}>Dosage</Text>
              <Text style={styles.detailValue}>
                {item.dosage && !item.dosage.trim().toLowerCase().endsWith('mg') ? `${item.dosage} mg` : item.dosage}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="repeat-outline" size={16} color="#666" />
              <Text style={styles.detailLabel}>Frequency</Text>
              <Text style={styles.detailValue}>{item.frequency}</Text>
            </View>
          </View>

          {/* Time of day */}
          {item.timeOfDay && (
            <View style={styles.timeContainer}>
              <Ionicons name="time-outline" size={16} color="#666" />
              <Text style={styles.timeLabel}>Time</Text>
              <Text style={styles.timeValue} numberOfLines={1} ellipsizeMode="tail">
                {Array.isArray(item.timeOfDay) ? item.timeOfDay.join(', ') : item.timeOfDay}
              </Text>
            </View>
          )}

          {/* Notes section */}
          {item.notes && (
            <View style={styles.notesContainer}>
              <Ionicons name="document-text-outline" size={16} color="#666" />
              <Text style={styles.notesLabel}>Notes</Text>
              <Text style={styles.notesValue} numberOfLines={isExpanded ? 3 : 1}>
                {item.notes}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <MedicationsHeader onAdd={() => setShowAddModal(true)} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2A9D8F" />
          <Text style={styles.loadingText}>Loading medications...</Text>
        </View>
      </SafeAreaView>
    );
  }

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

  return (
    <SafeAreaView style={styles.safeArea}>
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
        isLoading={isDeleting}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 20,
    marginBottom: 8,
    marginTop: 2,
    color: '#222',
  },
  listContent: {
    paddingBottom: 120,
    paddingHorizontal: 8,
  },
  cardWrapper: {
    backgroundColor: '#fff',
    borderRadius: 20,
    marginHorizontal: 8,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#F0F0F0',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  medicationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E8F4F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  nameContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  medicationName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#222',
    flex: 1,
  },
  expandButton: {
    padding: 4,
    marginLeft: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  detailsContainer: {
    padding: 20,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  detailItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    marginLeft: 6,
    marginRight: 8,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: '#222',
    fontWeight: '600',
    flex: 1,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  timeLabel: {
    fontSize: 12,
    color: '#666',
    marginLeft: 6,
    marginRight: 8,
    fontWeight: '500',
  },
  timeValue: {
    fontSize: 14,
    color: '#222',
    fontWeight: '600',
    flex: 1,
  },
  notesContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  notesLabel: {
    fontSize: 12,
    color: '#666',
    marginLeft: 6,
    marginRight: 8,
    fontWeight: '500',
    marginTop: 2,
  },
  notesValue: {
    fontSize: 14,
    color: '#666',
    flex: 1,
    lineHeight: 20,
  },
  addButton: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: Platform.OS === 'ios' ? 40 : 24,
    backgroundColor: '#FF5A1F',
    borderRadius: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 100,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 20,
    letterSpacing: 0.5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F0F0F0',
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E8F4F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  emptyAddButton: {
    backgroundColor: '#2A9D8F',
    borderRadius: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 8,
  },
  emptyAddButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    marginLeft: 10,
  },
}); 