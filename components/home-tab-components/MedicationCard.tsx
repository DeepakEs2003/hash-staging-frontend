import Container from '@/components/Container';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Medication } from '@/types/analysis';

interface MedicationCardProps {
  medication: Medication;
  iconColor?: string;
}

const MedicationCard: React.FC<MedicationCardProps> = ({ medication, iconColor }) => {
  return (
    <Container style={styles.medicationCard}>
      <View style={styles.medicationRow}>
        <MaterialCommunityIcons 
          name="pill" 
          size={28} 
          color={"#2A9D8F"} 
          style={{ marginRight: 12 }} 
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.medicationName}>{medication.name}</Text>
          <Text style={styles.medicationDose}>{medication.dosage && !medication.dosage.trim().toLowerCase().endsWith('mg') ? `${medication.dosage} mg` : medication.dosage}</Text>
        </View>
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  medicationCard: { 
    marginHorizontal: 16, 
    paddingVertical: 10, 
    paddingHorizontal: 12,
    backgroundColor: '#FFFEFD',
    borderColor: "#F2F2F2",
    borderWidth: 1,
    borderRadius: 16,
  },
  medicationRow: { 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  medicationName: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: '#222' 
  },
  medicationDose: { 
    fontSize: 13, 
    color: '#888', 
    marginTop: 2 
  },
  medicationFrequency: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  timeText: {
    fontSize: 13,
    color: '#888',
  },
  medicationNotes: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
    fontStyle: 'italic',
  },
});

export default MedicationCard; 